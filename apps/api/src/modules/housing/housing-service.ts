import type {
  EvaluateHousingRequest,
  EvaluateHousingResponse,
  HousingOptionDto,
  HousingOptionListResponse,
  SaveHousingOptionRequest,
  UpdateHousingOptionRequest,
} from "@slj/contracts";
import { type Clock, evaluateHousing, type HousingEvaluation, type IdGenerator } from "@slj/domain";
import {
  ConflictError,
  NotFoundError,
  OnboardingRequiredError,
  ValidationError,
} from "../../shared/errors.js";
import { changesOf, type UnitOfWork } from "../../shared/unit-of-work.js";
import type { SessionUser } from "../identity/ports.js";
import type { RelocationProfile } from "../relocation/ports.js";
import {
  type HousingContext,
  MAX_ACTIVE_OPTIONS,
  type HousingOptionRecord,
  type HousingOptionRepository,
} from "./ports.js";

export interface HousingServiceDeps {
  options: HousingOptionRepository;
  uow: () => UnitOfWork;
  clock: Clock;
  ids: IdGenerator;
}

function requireOnboarded(context: HousingContext): RelocationProfile {
  if (context.relocation?.onboardingCompletedAt == null) throw new OnboardingRequiredError();
  return context.relocation;
}

function currencyMismatch(expected: string): ValidationError {
  return new ValidationError("Request is invalid", {
    issues: [{ path: "inputs.currency", message: `Amounts must be in ${expected}, your currency` }],
  });
}

/** Housing: "can I afford this place?" and the places a mover keeps to compare. Numbers come from `@slj/domain`. */
export class HousingService {
  constructor(private readonly deps: HousingServiceDeps) {}

  private evaluateRecord(
    record: Pick<HousingOptionRecord, "inputs" | "riskKeys">,
    relocation: RelocationProfile,
  ): HousingEvaluation {
    return evaluateHousing({
      inputs: record.inputs,
      housingBudgetMinor: relocation.housingBudgetMinor,
      monthlyBudgetMinor: relocation.monthlyBudgetMinor,
      riskKeys: record.riskKeys,
    });
  }

  private toDto(record: HousingOptionRecord, relocation: RelocationProfile): HousingOptionDto {
    return {
      id: record.id,
      label: record.label,
      inputs: record.inputs,
      riskKeys: record.riskKeys,
      inputSource: record.inputSource,
      evaluation: this.evaluateRecord(record, relocation),
      createdAt: new Date(record.createdAt).toISOString(),
      updatedAt: new Date(record.updatedAt).toISOString(),
    };
  }

  /** Stateless: evaluates the typed numbers against the profile's budgets; writes nothing. */
  async evaluate(
    user: SessionUser,
    body: EvaluateHousingRequest,
  ): Promise<EvaluateHousingResponse> {
    const context = await this.deps.options.loadContext(user.id, "none");
    const relocation = requireOnboarded(context);
    if (body.inputs.currency !== context.preferences.currency) {
      throw currencyMismatch(context.preferences.currency);
    }
    const evaluation = this.evaluateRecord(
      { inputs: body.inputs, riskKeys: body.riskKeys },
      relocation,
    );
    return { evaluation, explanation: null };
  }

  /** Active options, newest first, evaluated against today's budgets. */
  async list(userId: string): Promise<HousingOptionListResponse> {
    const context = await this.deps.options.loadContext(userId, "active");
    const relocation = requireOnboarded(context);
    return {
      options: context.options.map((o) => this.toDto(o, relocation)),
      housingBudgetMinor: relocation.housingBudgetMinor,
    };
  }

  /** Two database calls: one read batch and one conditional insert. */
  async create(userId: string, body: SaveHousingOptionRequest): Promise<HousingOptionDto> {
    const context = await this.deps.options.loadContext(userId, "none");
    const relocation = requireOnboarded(context);
    if (body.inputs.currency !== context.preferences.currency) {
      throw currencyMismatch(context.preferences.currency);
    }
    const now = this.deps.clock.now();
    const evaluation = this.evaluateRecord(body, relocation);
    const record: HousingOptionRecord = {
      id: this.deps.ids.next(),
      userId,
      label: body.label,
      inputs: body.inputs,
      riskKeys: evaluation.riskKeys,
      inputSource: body.inputSource,
      monthlyTotalMinor: evaluation.monthly.totalMinor,
      moveInTotalMinor: evaluation.moveIn.totalMinor,
      verdict: evaluation.verdict,
      createdAt: now,
      updatedAt: now,
    };
    const uow = this.deps.uow();
    this.deps.options.stageInsertWithinLimit(uow, record);
    if (changesOf(await uow.commit(), 0) === 0) {
      throw new ConflictError(
        `You can keep up to ${MAX_ACTIVE_OPTIONS} options. Remove one first.`,
      );
    }
    return this.toDto(record, relocation);
  }

  async update(
    userId: string,
    id: string,
    patch: UpdateHousingOptionRequest,
  ): Promise<HousingOptionDto> {
    const context = await this.deps.options.loadContext(userId, { id });
    const relocation = requireOnboarded(context);
    const current = context.options[0];
    if (current === undefined) throw new NotFoundError("Housing option");
    const inputs = patch.inputs ?? current.inputs;
    if (inputs.currency !== context.preferences.currency) {
      throw currencyMismatch(context.preferences.currency);
    }
    const evaluation = this.evaluateRecord(
      { inputs, riskKeys: patch.riskKeys ?? current.riskKeys },
      relocation,
    );
    const next: HousingOptionRecord = {
      ...current,
      label: patch.label ?? current.label,
      inputs,
      riskKeys: evaluation.riskKeys,
      inputSource: patch.inputSource ?? current.inputSource,
      monthlyTotalMinor: evaluation.monthly.totalMinor,
      moveInTotalMinor: evaluation.moveIn.totalMinor,
      verdict: evaluation.verdict,
      updatedAt: this.deps.clock.now(),
    };
    const uow = this.deps.uow();
    this.deps.options.stageUpdate(uow, next);
    if (changesOf(await uow.commit(), 0) === 0) throw new NotFoundError("Housing option");
    return this.toDto(next, relocation);
  }

  /** The row is kept with `archived_at` set; it never appears in the list again. */
  async archive(userId: string, id: string): Promise<void> {
    const uow = this.deps.uow();
    this.deps.options.stageArchive(uow, userId, id, this.deps.clock.now());
    if (changesOf(await uow.commit(), 0) === 0) throw new NotFoundError("Housing option");
  }
}
