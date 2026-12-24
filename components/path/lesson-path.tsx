"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Badge } from "@/components/dashboard/badge";
import { LevelTag, mediumText, minutesText } from "@/components/ui/bits";
import { Icon } from "@/components/ui/icon";
import type { Level, Method } from "@/lib/config/curriculum";
import type { LessonSummary } from "@/lib/content/read";
import { buildPath, nextLesson } from "@/lib/path/build-path";
import type { PathGroup } from "@/lib/path/groups";
import { isComplete, lessonStatus, type LessonStatus } from "@/lib/progress/derive";
import { useProgress } from "@/lib/progress/store";

const statusText: Record<LessonStatus, string> = { done: "Done", started: "Started", ready: "", early: "" };

function Node({ status, next }: { status: LessonStatus; next: boolean }) {
  const base = "relative z-10 mt-1 grid size-7 place-items-center rounded-full border-2";
  if (status === "done") return <span className={`${base} border-ink bg-ink text-paper`}><Icon name="check" className="size-4" /></span>;
  if (status === "started") return <span className={`${base} border-ink bg-paper`}><span className="size-3 rounded-full bg-ink" /></span>;
  return <span className={`${base} ${next ? "border-guide-ink bg-guide" : status === "ready" ? "border-guide-ink bg-paper" : "border-rule bg-paper"}`} />;
}

interface Props {
  method: Method;
  /** Lessons for one kind of tool. They come first when somebody chose that tool. */
  own: PathGroup[];
  core: PathGroup[];
  tracks: PathGroup[];
  /** Every lesson, also those that this page leaves out. */
  all: LessonSummary[];
}

export function LessonPath({ method, own, core, tracks, all }: Props) {
  const { progress, ready } = useProgress();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level | "">("");
  const q = useDeferredValue(query).trim().toLowerCase();
  const listed = [...own, ...core, ...tracks].flatMap((g) => g.lessons);
  const titles = new Map(all.map((l) => [l.slug, l.title]));
  const next = ready ? nextLesson(buildPath(all, progress.profile), progress) : undefined;
  const filtering = Boolean(q || level);
  const match = (l: LessonSummary) =>
    (!level || l.level === level) &&
    q.split(/\s+/).every((w) => `${l.title} ${l.description} ${l.tags.join(" ")}`.toLowerCase().includes(w));
  const hits = filtering ? listed.filter(match).length : listed.length;

  const group = (g: PathGroup) => {
    const shown = filtering ? g.lessons.filter(match) : g.lessons;
    if (filtering && !shown.length) return null;
    const done = g.lessons.filter((l) => isComplete(progress, l.slug)).length;
    const counted = g.lessons.filter((l) => l.medium === "both");
    const share = counted.length ? counted.filter((l) => isComplete(progress, l.slug)).length / counted.length : 0;
    return (
      <section key={g.id} id={g.id} className="grid gap-x-12 gap-y-6 border-t py-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-14" aria-labelledby={`${g.id}-title`}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 id={`${g.id}-title`} className="text-3xl md:text-4xl">{g.title}</h2>
          <p className="mt-2 max-w-[44ch] text-soft">{g.summary}</p>
          {g.lessons.length > 1 && <p className="mt-3">{done} of {g.lessons.length} done</p>}
        </div>
        <div>
          <ol className="relative before:absolute before:top-4 before:bottom-4 before:left-[13px] before:w-0.5 before:bg-guide">
            {shown.map((l) => {
              const status = lessonStatus(progress, l);
              const missing = l.prerequisites.filter((p) => !isComplete(progress, p));
              const isNext = next?.slug === l.slug;
              return (
                <li key={l.slug} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-4 pb-7 last:pb-0">
                  <Node status={status} next={isNext} />
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 sm:gap-6">
                    <div>
                    <h3 className="text-2xl"><Link href={`/learn/${l.slug}`} className="hover:text-guide-ink">{l.title}</Link>
                      {isNext && <span className="ml-3 rounded-sm bg-guide-wash px-2 py-0.5 align-middle font-sans text-sm font-semibold text-guide-ink">Your next step</span>}</h3>
                    <p className="mt-1 max-w-[62ch]">{l.description}</p>
                    <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-0.5 text-[0.95rem] text-soft">
                      <LevelTag level={l.level} /><span>{minutesText(l.duration)}</span>{l.medium !== "both" && <span>{mediumText[l.medium]}</span>}{l.kind === "challenge" && <span>Challenge</span>}
                      {statusText[status] && <span className="font-semibold text-ink">{statusText[status]}</span>}
                    </p>
                    {status === "early" && missing.length > 0 && <p className="mt-1 text-[0.95rem] text-soft">Easier after {missing.map((m, i) => <span key={m}>{i > 0 && (i === missing.length - 1 ? " and " : ", ")}<Link className="link" href={`/learn/${m}`}>{titles.get(m)}</Link></span>)}</p>}
                    </div>
                    {l.picture && <Link href={`/learn/${l.slug}`} tabIndex={-1} aria-hidden="true" className="block border bg-white transition-colors hover:border-guide-ink"><Image unoptimized src={`/art/small/${l.picture}.webp`} width={240} height={180} alt="" className="h-auto w-20 sm:w-32" /></Link>}
                  </div>
                </li>
              );
            })}
            {!filtering && g.milestone && (
              <li className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-4 pt-2">
                <span className="relative z-10 -ml-3 rounded-full bg-paper"><Badge earned={share === 1} share={share} className="size-13" /></span>
                <div className="pl-4"><p className="font-semibold">{g.milestone.title}</p><p className="text-[0.95rem] text-soft">{g.milestone.description}</p></div>
              </li>
            )}
          </ol>
          {!filtering && g.upcoming.length > 0 && (
            <p className="mt-7 max-w-[62ch] border-l-4 border-rule pl-4 text-soft"><strong className="text-ink">Not written yet:</strong> {g.upcoming.join(", ")}. <Link className="link" href="/contribute">Want to write one?</Link></p>
          )}
        </div>
      </section>
    );
  };

  return (
    <>
      <form role="search" className="flex flex-wrap gap-3 pb-6" onSubmit={(e) => e.preventDefault()}>
        <label className="relative min-w-64 flex-1"><span className="sr-only">Search lessons</span><Icon name="search" className="absolute top-3 left-3 size-5 text-soft" /><input type="search" className="field !pl-10" placeholder="Search, for example shadow or box" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <label><span className="sr-only">Level</span><select className="field" value={level} onChange={(e) => setLevel(e.target.value as Level | "")}><option value="">Every level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="pro">Pro</option></select></label>
      </form>
      {filtering && <p className="pb-6" role="status">{hits === 0 ? "Nothing found. Try a simpler word." : `${hits} ${hits === 1 ? "lesson" : "lessons"} found.`} <button type="button" className="link" onClick={() => { setQuery(""); setLevel(""); }}>Show all</button></p>}
      {method !== "both" && own.map(group)}
      {method !== "both" && !filtering && (
        <div id="basics" className="border-t pt-14 pb-10">
          <h2 className="text-4xl md:text-5xl">The basics, for every tool</h2>
          <p className="mt-3 max-w-[62ch] text-lg text-soft">Lines, boxes, perspective and light work the same way {method === "classic" ? "on paper as on a screen" : "on a screen as on paper"}. If you&rsquo;re new to drawing, start here. The lessons above get a lot easier.</p>
        </div>
      )}
      {core.map(group)}
      {method === "both" && own.map(group)}
      {!filtering && (
        <div className="border-t pt-14 pb-10">
          <h2 className="text-4xl md:text-5xl">Choose a direction</h2>
          <p className="mt-3 max-w-[62ch] text-lg text-soft">These use everything from above. You can look in at any time. Each has an opening lesson for now.</p>
        </div>
      )}
      {tracks.map(group)}
    </>
  );
}
