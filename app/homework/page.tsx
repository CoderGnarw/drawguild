import type { Metadata } from "next";
import { HomeworkList } from "@/components/homework/homework-list";
import { PageHead } from "@/components/ui/bits";
import { parts, trackById } from "@/lib/config/curriculum";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";

export const metadata: Metadata = { title: "Homework", description: "Drills and small projects from every lesson, each with a list to check your own work." };

export default function HomeworkPage() {
  const lessons = getLibrary().lessons.map((l) => {
    const part = parts.find((p) => p.id === l.meta.part);
    return { ...summarize(l), group: part ? `Part ${part.number}: ${part.title}` : (trackById.get(l.meta.track)?.title ?? "Community"), checks: Object.fromEntries(l.homework.rubric.map((r) => [r.id, r.check])) };
  });
  return (
    <div className="shell">
      <PageHead title="Homework">You check your own work first. Then the tutor has a word, and if you like, other people too.</PageHead>
      <HomeworkList lessons={lessons} />
    </div>
  );
}
