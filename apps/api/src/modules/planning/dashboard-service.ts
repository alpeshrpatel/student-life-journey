import type { DashboardResponse } from "@slj/contracts";
import { computeReadiness, type Task } from "@slj/domain";
import type { SessionUser } from "../identity/ports.js";
import type { UserContextService, UserSnapshot } from "./user-context-service.js";

const TOP_PRIORITIES = 4;

function firstWord(name: string | null): string | null {
  const word = name?.trim().split(/\s+/)[0];
  return word === undefined || word === "" ? null : word;
}

type NextScreen = NonNullable<DashboardResponse["nextAction"]>["screen"];

/** Where the dashboard's "Do this next" button goes. */
export function screenFor(task: Task, snapshot: UserSnapshot): NextScreen {
  if (task.category === "HOUSING" && snapshot.relocation.housingStatus === "SEARCHING") {
    return "housing";
  }
  const key = task.templateKey ?? "";
  if (key.startsWith("day0.locate_") || key.startsWith("week.d6.")) return "places";
  return "tasks";
}

/** The home screen: where and when the move is, and the ranked things to do next. */
export class DashboardService {
  constructor(
    private readonly context: UserContextService,
    private readonly flags: { readinessEnabled: boolean },
  ) {}

  async get(user: SessionUser): Promise<DashboardResponse> {
    const snapshot = await this.context.load(user);
    const profile = snapshot.relocation;
    const top = snapshot.ranked.slice(0, TOP_PRIORITIES).map(({ task }) => task);
    const next = top[0];
    return {
      greetingName: firstWord(snapshot.displayName ?? user.name),
      origin: profile.origin,
      destination: profile.destination,
      arrivalDate: profile.arrivalDate,
      arrivalTime: profile.arrivalTime,
      daysUntilArrival: snapshot.daysUntilArrival,
      housingStatus: profile.housingStatus,
      housingBudgetMinor: profile.housingBudgetMinor,
      currency: snapshot.currency,
      topPriorities: top.map((task) => ({
        id: task.id,
        key: task.templateKey ?? task.id,
        title: task.title,
        reason: task.reason ?? "",
        priority: task.priority,
        category: task.category,
        estimateMinutes: task.estimateMinutes,
      })),
      journeyPhase: snapshot.journey.phase,
      lateArrival: snapshot.lateArrival,
      openTaskCount: snapshot.openTasks.length,
      doneTaskCount: snapshot.doneCount,
      readiness:
        this.flags.readinessEnabled && snapshot.taskRows.length > 0
          ? computeReadiness(snapshot.taskRows)
          : null,
      nextAction:
        next === undefined
          ? null
          : {
              taskId: next.id,
              title: next.title,
              reason: next.reason,
              screen: screenFor(next, snapshot),
            },
    };
  }
}
