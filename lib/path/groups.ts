import { advancedTrack, methodTracks, milestones, parts, styleTracks, type Method, type Milestone } from "@/lib/config/curriculum";
import type { LessonSummary } from "@/lib/content/read";

export interface PathGroup {
  id: string;
  title: string;
  summary: string;
  lessons: LessonSummary[];
  upcoming: string[];
  milestone?: Milestone;
}

/**
 * Which lessons a door on the lessons page opens. "Both" shows everything.
 * Classic and digital show their own lessons, and then the ones that work with any tool.
 */
export function lessonGroups(lessons: LessonSummary[], method: Method): { own: PathGroup[]; core: PathGroup[]; tracks: PathGroup[] } {
  const shared = method === "both" ? lessons : lessons.filter((l) => l.medium === "both");
  const own = methodTracks
    .filter((t) => method === "both" || t.medium === method)
    .map((t) => ({ ...t, lessons: method === "both" ? lessons.filter((l) => l.track === t.id) : lessons.filter((l) => l.medium === method) }));
  const core = parts.map((p) => ({
    id: p.id,
    title: `Part ${p.number}: ${p.title}`,
    summary: p.summary,
    upcoming: p.upcoming ?? [],
    lessons: shared.filter((l) => l.part === p.id),
    milestone: milestones.find((m) => m.part === p.id),
  }));
  const tracks: PathGroup[] = [...styleTracks, advancedTrack].map((t) => ({ ...t, lessons: shared.filter((l) => l.track === t.id) }));
  const community = shared.filter((l) => l.track === "community");
  if (community.length) tracks.push({ id: "community", title: "From the community", summary: "Written by other learners and checked by an editor.", upcoming: [], lessons: community });
  return { own, core, tracks };
}
