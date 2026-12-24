import { methodTracks } from "@/lib/config/curriculum";
import type { LessonSummary } from "@/lib/content/read";
import { isComplete } from "@/lib/progress/derive";
import type { Profile, ProgressState } from "@/lib/progress/types";

export interface LearningPath {
  /** The Fundamentals Core. Everybody gets this, in this order. Lessons for tools they don't use are left out. */
  core: LessonSummary[];
  /** Lessons for the tools the learner has: classic, digital, or both. */
  method: LessonSummary[];
  /** The style the learner chose, if any. */
  track: LessonSummary[];
  trackId: Profile["goal"];
}

export function buildPath(lessons: LessonSummary[], profile: Profile | null): LearningPath {
  const trackId = profile?.goal ?? "fundamentals";
  const medium = profile?.medium;
  const other = medium === "classic" ? "digital" : medium === "digital" ? "classic" : null;
  const uses = methodTracks.filter((t) => medium === "both" || t.medium === medium).map((t) => t.id);
  return {
    core: lessons.filter((l) => l.track === "fundamentals" && l.medium !== other),
    method: lessons.filter((l) => uses.includes(l.track)),
    track: trackId === "fundamentals" ? [] : lessons.filter((l) => l.track === trackId),
    trackId,
  };
}

/**
 * Where to begin. Experienced people may skip the setup lessons, but nobody is
 * told to skip lines and boxes: that is where most self-taught gaps are.
 */
export function startingSlug(path: LearningPath, profile: Profile | null): string | undefined {
  const skipSetup = profile?.experience === "self-taught" || profile?.experience === "experienced";
  const first = skipSetup ? path.core.find((l) => l.part !== "part-zero-getting-started") : undefined;
  return (first ?? path.core[0])?.slug;
}

/** The single next thing to do: finish what is open, else the next ready lesson. */
export function nextLesson(path: LearningPath, s: ProgressState): LessonSummary | undefined {
  const all = [...path.core, ...path.method, ...path.track];
  const open = all
    .filter((l) => s.lessons[l.slug]?.stages.length && !isComplete(s, l.slug))
    .sort((a, b) => s.lessons[b.slug].startedAt.localeCompare(s.lessons[a.slug].startedAt));
  if (open.length) return open[0];

  const start = all.findIndex((l) => l.slug === startingSlug(path, s.profile));
  const ordered = [...all.slice(Math.max(start, 0)), ...all.slice(0, Math.max(start, 0))];
  return ordered.find((l) => !isComplete(s, l.slug));
}

export function pathCompletion(path: LearningPath, s: ProgressState) {
  const all = [...path.core, ...path.method, ...path.track];
  const done = all.filter((l) => isComplete(s, l.slug)).length;
  return { done, total: all.length, percent: all.length ? Math.round((done / all.length) * 100) : 0 };
}

/** Guides that fit what the learner told us in onboarding. */
export function recommendedGuides(profile: Profile | null): string[] {
  const medium = profile?.medium ?? "undecided";
  if (medium === "digital") return ["digital-essentials", "drawing-tablets", "drawing-software"];
  if (medium === "classic") {
    const extra = profile?.goal === "color-painting" ? "paint-and-brushes" : profile?.goal === "manga" || profile?.goal === "comic" ? "ink-and-pens" : "pencils-and-erasers";
    return ["classic-essentials", extra, "paper"];
  }
  if (medium === "both") return ["classic-essentials", "digital-essentials", "paper"];
  return ["classic-essentials", "what-not-to-buy"];
}
