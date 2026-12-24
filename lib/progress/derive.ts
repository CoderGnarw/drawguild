import { milestones, SKILLS, type Level, type Milestone, type SkillId } from "@/lib/config/curriculum";
import type { LessonSummary } from "@/lib/content/read";
import { dayKey } from "./actions";
import type { ProgressState } from "./types";

export const isComplete = (s: ProgressState, slug: string) => Boolean(s.lessons[slug]?.completedAt);

export type LessonStatus = "done" | "started" | "ready" | "early";

/** Lessons are never locked. "early" only means: we suggest something else first. */
export function lessonStatus(s: ProgressState, lesson: LessonSummary): LessonStatus {
  if (isComplete(s, lesson.slug)) return "done";
  if (s.lessons[lesson.slug]?.stages.length) return "started";
  return lesson.prerequisites.every((p) => isComplete(s, p)) ? "ready" : "early";
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Days in a row with some practice. Today not counting yet does not break it. */
export function streak(s: ProgressState, now = new Date()): number {
  const active = (d: Date) => (s.days[dayKey(d)] ?? 0) > 0;
  let cursor = active(now) ? now : addDays(now, -1);
  let n = 0;
  while (active(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function lastSevenDays(s: ProgressState, now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(now, i - 6);
    return { date, minutes: s.days[dayKey(date)] ?? 0 };
  });
}

export function daysSincePractice(s: ProgressState, now = new Date()): number | null {
  const days = Object.keys(s.days).filter((k) => s.days[k] > 0).sort();
  const last = days.at(-1);
  if (!last) return null;
  const [y, m, d] = last.split("-").map(Number);
  return Math.round((addDays(now, 0).getTime() - new Date(y, m - 1, d).getTime()) / 86_400_000);
}

export interface SkillProgress {
  id: SkillId;
  label: string;
  done: number;
  total: number;
  level: Level | null;
}

export function skillLevel(done: number, total: number): Level | null {
  if (!done || !total) return null;
  const share = done / total;
  // Nobody becomes a pro by finishing lessons, so that word is never used here.
  if (share >= 0.8) return "advanced";
  if (share >= 0.4) return "intermediate";
  return "beginner";
}

export function skills(s: ProgressState, lessons: LessonSummary[]): SkillProgress[] {
  return (Object.keys(SKILLS) as SkillId[])
    .map((id) => {
      const relevant = lessons.filter((l) => l.skills.includes(id));
      const done = relevant.filter((l) => isComplete(s, l.slug)).length;
      return { id, label: SKILLS[id], done, total: relevant.length, level: skillLevel(done, relevant.length) };
    })
    .filter((x) => x.total > 0);
}

/** The level of the learner is the level of the hardest part they finished. */
export function overallLevel(s: ProgressState, lessons: LessonSummary[]): Level {
  const partDone = (part: string) => {
    const inPart = lessons.filter((l) => l.part === part);
    return inPart.length > 0 && inPart.every((l) => isComplete(s, l.slug));
  };
  if (partDone("part-three-form-light") && partDone("part-two-construction")) return "advanced";
  if (partDone("part-one-basics")) return "intermediate";
  return "beginner";
}

export function earnedMilestones(s: ProgressState, lessons: LessonSummary[]): { milestone: Milestone; done: number; total: number; earned: boolean }[] {
  return milestones.map((m) => {
    const need = m.part ? lessons.filter((l) => l.part === m.part && l.medium === "both").map((l) => l.slug) : (m.lessons ?? []);
    const done = need.filter((slug) => isComplete(s, slug)).length;
    return { milestone: m, done, total: need.length, earned: need.length > 0 && done === need.length };
  });
}

/** Points measure work done, not talent. They never rank anyone. */
export function points(s: ProgressState): number {
  let total = 0;
  for (const l of Object.values(s.lessons)) {
    total += l.stages.length * 5 + (l.quiz?.correct ?? 0) * 2 + (l.homework?.submittedAt ? 30 : 0);
  }
  for (const d of Object.values(s.drills)) total += Math.min(d.attempts, 50);
  return total;
}
