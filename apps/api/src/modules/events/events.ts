import type { TaskStatus } from "@slj/domain";

/** Domain events written to the outbox in the same batch as the change that caused them (ADR-0017). */
export type DomainEvent =
  | { type: "OnboardingCompleted"; userId: string }
  | { type: "PlanEnhancementRequested"; userId: string; planVersion: number; contextHash: string }
  | {
      type: "RelocationChanged";
      userId: string;
      changed: ("arrivalDate" | "housingStatus" | "other")[];
    }
  | { type: "TaskStatusChanged"; userId: string; taskId: string; status: TaskStatus };

export type EventType = DomainEvent["type"];

const TYPES: Record<EventType, true> = {
  OnboardingCompleted: true,
  PlanEnhancementRequested: true,
  RelocationChanged: true,
  TaskStatusChanged: true,
};

export function isEventType(type: string): type is EventType {
  return Object.hasOwn(TYPES, type);
}
