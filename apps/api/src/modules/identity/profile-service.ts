import type { UpdateMeRequest } from "@slj/contracts";
import type { Clock } from "@slj/domain";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { AuditService } from "./audit-service.js";
import type { Profile, ProfileRepository } from "./ports.js";

export class ProfileService {
  constructor(
    private readonly deps: {
      repo: ProfileRepository;
      uow: () => UnitOfWork;
      clock: Clock;
      audit: AuditService;
    },
  ) {}

  getWithOnboarded(userId: string): Promise<{ profile: Profile; onboarded: boolean }> {
    return this.deps.repo.getWithOnboarded(userId);
  }

  /** Merges the patch into the stored (or default) profile and upserts it. */
  async update(
    userId: string,
    patch: UpdateMeRequest,
  ): Promise<{ profile: Profile; onboarded: boolean }> {
    const { profile: current, onboarded } = await this.deps.repo.getWithOnboarded(userId);
    const next: Profile = {
      ...current,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.contactEmail !== undefined ? { contactEmail: patch.contactEmail } : {}),
      ...(patch.locale !== undefined ? { locale: patch.locale } : {}),
      ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
      ...(patch.units !== undefined ? { units: patch.units } : {}),
      ...(patch.analyticsConsent !== undefined ? { analyticsConsent: patch.analyticsConsent } : {}),
    };
    const uow = this.deps.uow();
    this.deps.repo.stageUpsert(uow, userId, next, this.deps.clock.now());
    if (next.analyticsConsent !== current.analyticsConsent) {
      await this.deps.audit.stage(uow, {
        userId,
        action: "consent_changed",
        meta: { analyticsConsent: next.analyticsConsent },
      });
    }
    await uow.commit();
    return { profile: next, onboarded };
  }
}
