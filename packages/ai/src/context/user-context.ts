import {
  HousingStatusSchema,
  JourneyPhaseSchema,
  PlanPhaseSchema,
  PrioritySchema,
  TaskCategorySchema,
  TransportPrefSchema,
  VerdictSchema,
  type HousingStatus,
  type JourneyPhase,
  type PlanPhase,
  type Priority,
  type TaskCategory,
  type TransportPref,
  type Verdict,
} from "@slj/domain";
import { z } from "zod";

export interface TaskSummary {
  id: string;
  title: string;
  reason: string | null;
  priority: Priority;
  phase: PlanPhase;
  category: TaskCategory;
}

export interface HousingOptionSummary {
  label: string;
  monthlyTotalMinor: number;
  moveInTotalMinor: number;
  verdict: Verdict;
  riskCount: number;
}

/** The typed snapshot of one mover that agents read (05 §3). Only a minimised digest of it reaches a vendor. */
export interface UserContext {
  userId: string;
  locale: string;
  currency: string;
  relocation: {
    origin: string;
    destination: string;
    destinationCountryCode: string | null;
    destinationTimeZone: string | null;
    arrivalDate: string;
    arrivalTime: string | null;
    monthlyBudgetMinor: number | null;
    transportPrefs: TransportPref[];
  };
  housing: { status: HousingStatus; budgetMinor: number | null; options: HousingOptionSummary[] };
  journey: { phase: JourneyPhase; daysUntilArrival: number; lateArrival: boolean };
  tasks: { top: TaskSummary[]; open: TaskSummary[]; doneCount: number };
}

export const TaskSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  reason: z.string().nullable(),
  priority: PrioritySchema,
  phase: PlanPhaseSchema,
  category: TaskCategorySchema,
});

export const HousingOptionSummarySchema = z.object({
  label: z.string(),
  monthlyTotalMinor: z.number().int(),
  moveInTotalMinor: z.number().int(),
  verdict: VerdictSchema,
  riskCount: z.number().int(),
});

export const UserContextSchema: z.ZodType<UserContext> = z.object({
  userId: z.string(),
  locale: z.string(),
  currency: z.string(),
  relocation: z.object({
    origin: z.string(),
    destination: z.string(),
    destinationCountryCode: z.string().nullable(),
    destinationTimeZone: z.string().nullable(),
    arrivalDate: z.string(),
    arrivalTime: z.string().nullable(),
    monthlyBudgetMinor: z.number().int().nullable(),
    transportPrefs: z.array(TransportPrefSchema),
  }),
  housing: z.object({
    status: HousingStatusSchema,
    budgetMinor: z.number().int().nullable(),
    options: z.array(HousingOptionSummarySchema),
  }),
  journey: z.object({
    phase: JourneyPhaseSchema,
    daysUntilArrival: z.number().int(),
    lateArrival: z.boolean(),
  }),
  tasks: z.object({
    top: z.array(TaskSummarySchema),
    open: z.array(TaskSummarySchema),
    doneCount: z.number().int(),
  }),
});
