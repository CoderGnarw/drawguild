import type { Metadata } from "next";
import { LessonPath, type PathGroup } from "@/components/path/lesson-path";
import { PageHead } from "@/components/ui/bits";
import { advancedTrack, milestones, parts, styleTracks } from "@/lib/config/curriculum";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";

export const metadata: Metadata = { title: "All lessons", description: "The whole path from your first line to light and form, plus six style tracks. Nothing is locked." };

export default function PathPage() {
  const lessons = getLibrary().lessons.map(summarize);
  const core: PathGroup[] = parts.map((p) => ({
    id: p.id, title: `Part ${p.number}: ${p.title}`, summary: p.summary, upcoming: p.upcoming ?? [],
    lessons: lessons.filter((l) => l.part === p.id), milestone: milestones.find((m) => m.part === p.id),
  }));
  const tracks: PathGroup[] = [...styleTracks, advancedTrack].map((t) => ({ ...t, lessons: lessons.filter((l) => l.track === t.id) }));
  const community = lessons.filter((l) => l.track === "community");
  if (community.length) tracks.push({ id: "community", title: "From the community", summary: "Written by other learners and checked by an editor.", upcoming: [], lessons: community });
  return (
    <div className="shell">
      <PageHead title="All lessons">Go from top to bottom if you want to be guided. Jump if you know what you&rsquo;re missing. Nothing is locked.</PageHead>
      <LessonPath core={core} tracks={tracks} />
    </div>
  );
}
