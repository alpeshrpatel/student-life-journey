import type { ChatMessage } from "../core/provider";

export interface MemoryView {
  history: ChatMessage[];
  summary: string | null;
  needsSummary: boolean;
  toSummarise: ChatMessage[];
}

const WINDOW_MESSAGES = 12; // the last six turns
const SUMMARY_AFTER_TURNS = 12;

const role = (r: "USER" | "ASSISTANT"): "user" | "assistant" =>
  r === "USER" ? "user" : "assistant";

/** Pure policy: which turns go to the model, and whether a new summary is due. A turn is two messages. */
export function buildMemoryView(state: {
  summary: string | null;
  summarizedTurns: number;
  totalMessages: number;
  recent: { role: "USER" | "ASSISTANT"; content: string }[];
}): MemoryView {
  const all: ChatMessage[] = state.recent.map((m) => ({ role: role(m.role), content: m.content }));
  const history = all.slice(-WINDOW_MESSAGES);
  const older = all.slice(0, Math.max(0, all.length - WINDOW_MESSAGES));
  const unsummarisedTurns = state.totalMessages / 2 - state.summarizedTurns;
  const needsSummary = unsummarisedTurns >= SUMMARY_AFTER_TURNS;
  // Only the messages that have fallen out of the window and are not summarised yet.
  const pending = Math.max(0, state.totalMessages - state.summarizedTurns * 2 - WINDOW_MESSAGES);
  const toSummarise = pending === 0 ? [] : older.slice(-pending);
  return { history, summary: state.summary, needsSummary, toSummarise };
}
