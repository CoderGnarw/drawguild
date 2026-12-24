"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { LessonSummary } from "@/lib/content/read";
import { buildPath, nextLesson } from "@/lib/path/build-path";
import { useProgress } from "@/lib/progress/store";

/** One line under the three doors: where to go without choosing anything. */
export function NextUp({ lessons }: { lessons: LessonSummary[] }) {
  const { progress, ready } = useProgress();
  const next = ready ? nextLesson(buildPath(lessons, progress.profile), progress) : undefined;
  const begun = Object.keys(progress.lessons).length > 0;
  return (
    <div className="mt-10 flex min-h-20 flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t pt-8">
      {next && (
        <>
          <p className="text-lg"><span className="text-soft">{begun ? "Or go on where you are:" : "Not sure? Start here:"}</span> <strong>{next.title}</strong></p>
          <Link href={`/learn/${next.slug}`} className="btn">{begun ? "Go on" : "Start"}<Icon name="arrow" /></Link>
        </>
      )}
    </div>
  );
}
