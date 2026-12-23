import type { TutorEngine } from "./types";

/**
 * Placeholder for a future model-backed tutor, for example a local Ollama
 * server. It is deliberately not wired up in v1. If you build it, keep the
 * promises in docs/tutor.md: opt-in only, a plain-language privacy notice
 * before the first message, no training on learner data, and a fallback to the
 * rule-based engine whenever `available()` is false.
 */
export class LocalModelTutor implements TutorEngine {
  readonly id = "local-model";
  constructor(readonly endpoint: string) {}

  async available() {
    return false;
  }
  greet(): never {
    throw new Error("LocalModelTutor is not implemented yet.");
  }
  async ask(): Promise<never> {
    throw new Error("LocalModelTutor is not implemented yet.");
  }
  async reviewHomework(): Promise<never> {
    throw new Error("LocalModelTutor is not implemented yet.");
  }
}
