import type { SectionId, PlainSection } from "@/lib/content/plain-text";
import type { GlossaryEntry, Homework, TutorScript } from "@/lib/content/schema";
import type { Rating } from "@/lib/progress/types";

/** Everything the tutor is allowed to know. All of it is already on the page. */
export interface TutorContext {
  lessonTitle: string;
  script: TutorScript;
  sections: PlainSection[];
  homework: Homework;
  glossary: GlossaryEntry[];
  /** How far the learner is. Changes tone, never content. */
  progress: { completed: boolean; quizMisses: number };
}

export type Mood = "calm" | "stern" | "proud";

export interface TutorReply {
  text: string;
  mood: Mood;
  /** Buttons the learner can press next. */
  suggestions: string[];
  /** A section of the lesson to go back to. */
  review?: SectionId;
}

/** What the tutor remembers between messages: which hint comes next. */
export interface TutorMemory {
  hint: { topic: number; step: number } | null;
  tipsShown: number;
}

export interface HomeworkSubmission {
  ratings: Record<string, Rating>;
  description: string;
  reflection: string[];
  hasImage: boolean;
}

export interface HomeworkReview {
  opening: string;
  mood: Mood;
  /** One entry per rubric point that needs work, most important first. */
  work: { check: string; fix: string; rating: Rating }[];
  /** Extra advice found through what the learner wrote. */
  noticed: { sign: string; fix: string }[];
  question: string;
  closing: string;
}

/**
 * The seam between the app and whatever answers questions. The rule-based
 * engine ships today. A local model can be slotted in later without the
 * interface noticing.
 */
export interface TutorEngine {
  readonly id: string;
  /** False when the engine cannot run right now. The app then shows static help. */
  available(): Promise<boolean>;
  greet(ctx: TutorContext): TutorReply;
  ask(message: string, ctx: TutorContext, memory: TutorMemory): Promise<{ reply: TutorReply; memory: TutorMemory }>;
  reviewHomework(work: HomeworkSubmission, ctx: TutorContext): Promise<HomeworkReview>;
}

export const freshMemory: TutorMemory = { hint: null, tipsShown: 0 };
