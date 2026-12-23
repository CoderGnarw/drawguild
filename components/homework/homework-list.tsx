"use client";

import Link from "next/link";
import { StoredImage } from "@/components/lesson/stored-image";
import { minutesText } from "@/components/ui/bits";
import type { LessonSummary } from "@/lib/content/read";
import { buildPath, nextLesson } from "@/lib/path/build-path";
import { useProgress } from "@/lib/progress/store";

export interface HomeworkLesson extends LessonSummary { group: string; checks: Record<string, string> }

export function HomeworkList({ lessons }: { lessons: HomeworkLesson[] }) {
  const { progress, ready } = useProgress();
  if (!ready) return <div className="min-h-96" />;
  const next = nextLesson(buildPath(lessons, progress.profile), progress);
  const entry = (l: LessonSummary) => progress.lessons[l.slug]?.homework;
  const handedIn = lessons.filter((l) => entry(l)?.submittedAt).sort((a, b) => entry(b)!.submittedAt!.localeCompare(entry(a)!.submittedAt!));
  const open = lessons.filter((l) => !entry(l)?.submittedAt && (progress.lessons[l.slug]?.stages.length || l.slug === next?.slug));
  const rest = lessons.filter((l) => !open.includes(l) && !handedIn.includes(l));
  const groups = [...new Set(rest.map((l) => l.group))];

  return (
    <div className="grid gap-14">
      <section aria-labelledby="open-title">
        <h2 id="open-title" className="text-3xl">To do</h2>
        {open.length === 0 ? <p className="mt-3 text-soft">Nothing open. Suspiciously good.</p> : (
          <ul className="mt-4 grid gap-4">
            {open.map((l) => (
              <li key={l.slug} className="sheet flex flex-wrap items-center justify-between gap-5 p-5">
                <div><h3 className="text-2xl">{l.homeworkTitle}</h3><p className="mt-1 text-soft">From <Link className="link" href={`/learn/${l.slug}`}>{l.title}</Link>, about {minutesText(l.homeworkMinutes)}</p></div>
                <Link href={`/homework/${l.slug}`} className="btn">{entry(l) ? "Finish it" : "Open"}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="done-title">
        <h2 id="done-title" className="text-3xl">Handed in</h2>
        {handedIn.length === 0 ? <p className="mt-3 max-w-[60ch] text-soft">Once you hand something in, it stays here with your photos and your own verdict. In six months you&rsquo;ll be glad.</p> : (
          <ul className="mt-4 border-t">
            {handedIn.map((l) => {
              const e = entry(l)!;
              const weak = Object.entries(e.ratings).filter(([, r]) => r !== "yes").map(([id]) => l.checks[id]).filter(Boolean);
              return (
                <li key={l.slug} className="grid gap-x-8 gap-y-3 border-b py-5 md:grid-cols-[minmax(0,1fr)_auto]">
                  <div>
                    <h3 className="text-2xl"><Link className="hover:text-guide-ink" href={`/homework/${l.slug}`}>{l.homeworkTitle}</Link></h3>
                    <p className="text-soft">{l.title}, {new Date(e.submittedAt!).toLocaleDateString()}</p>
                    <p className="mt-2 max-w-[62ch]">{weak.length ? <>Still to work on: {weak.map((w) => w.replace(/\.$/, "")).join("; ")}.</> : <span className="text-green">Every point on the list was a yes.</span>}</p>
                  </div>
                  {e.images.length > 0 && <div className="flex gap-2">{e.images.slice(0, 3).map((id, i) => <StoredImage key={id} id={id} alt={`${l.homeworkTitle}, picture ${i + 1}`} className="size-24 rounded-sm border object-cover" />)}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="rest-title">
        <h2 id="rest-title" className="text-3xl">Everything else</h2>
        <div className="mt-4 border-t">
          {groups.map((g) => (
            <details key={g} className="border-b">
              <summary className="py-3 text-lg font-semibold">{g} <span className="font-normal text-soft">({rest.filter((l) => l.group === g).length})</span></summary>
              <ul className="grid gap-2 pb-5 pl-5">{rest.filter((l) => l.group === g).map((l) => <li key={l.slug}><Link className="link" href={`/homework/${l.slug}`}>{l.homeworkTitle}</Link> <span className="text-soft">{l.title}, {minutesText(l.homeworkMinutes)}</span></li>)}</ul>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
