import { RuleBasedTutor } from "./rule-based";
import type { TutorEngine } from "./types";

let engine: TutorEngine | undefined;

/** The one place that decides which engine answers. */
export function getTutor(): TutorEngine {
  return (engine ??= new RuleBasedTutor());
}

export * from "./types";
