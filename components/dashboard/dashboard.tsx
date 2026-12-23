"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LevelTag, minutesText, ProgressBar } from "@/components/ui/bits";
import { Icon } from "@/components/ui/icon";
import { levelLabel } from "@/lib/config/curriculum";
import type { LessonSummary } from "@/lib/content/read";
import { buildPath, nextLesson, pathCompletion, recommendedGuides } from "@/lib/path/build-path";
import { daysSincePractice, earnedMilestones, lastSevenDays, overallLevel, points, skills, streak } from "@/lib/progress/derive";
import { useProgress } from "@/lib/progress/store";
import type { ProgressState, Stage } from "@/lib/progress/types";
import { Badge } from "./badge";
import { Settings } from "./settings";

export interface GuideLink { slug: string; title: string; description: string }

const STAGES: { id: Stage; label: string }[] = [
  { id: "concept", label: "The idea" }, { id: "demo", label: "Follow" }, { id: "think", label: "Think" }, { id: "practice", label: "Practice" }, { id: "homework", label: "Homework" },
];

function greeting(s: ProgressState): { title: string; text: string } {
  const away = daysSincePractice(s);
  const n = streak(s);
  if (away === null) return { title: "Let’s begin", text: "The first drawing will be bad. That’s what it’s for." };
  if (away === 0) return { title: "You’ve already practiced today", text: n > 2 ? `${n} days in a row. You may stop now, or do one more.` : "Good. You may stop now, or do one more." };
  if (away === 1) return { title: "Back again. Good.", text: "Ten minutes count too. Warm up first." };
  if (away < 8) return { title: "There you are", text: `${away} days off. No harm done. Start with a page of lines.` };
  return { title: "Welcome back", text: "It’s been a while. Your hand will be rusty for about twenty minutes, then it remembers. Warm up first." };
}

export function Dashboard({ lessons, guides }: { lessons: LessonSummary[]; guides: GuideLink[] }) {
  const { progress: s, ready } = useProgress();
  // The dashboard is built in the browser, so links like #settings need a push.
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [ready]);
  if (!ready) return <div className="min-h-dvh" />;

  const path = buildPath(lessons, s.profile);
  const next = nextLesson(path, s);
  const { done, total, percent } = pathCompletion(path, s);
  const hello = greeting(s);
  const week = lastSevenDays(s);
  const goal = (s.profile?.hoursPerWeek ?? 0) * 60;
  const sum = Math.round(week.reduce((n, d) => n + d.minutes, 0));
  const peak = Math.max(30, ...week.map((d) => d.minutes));
  const days = streak(s);
  const mine = skills(s, lessons);
  const badges = earnedMilestones(s, lessons);
  const stages = next ? (s.lessons[next.slug]?.stages ?? []) : [];
  const tips = recommendedGuides(s.profile).map((g) => guides.find((x) => x.slug === g)).filter((g) => g !== undefined);

  return (
    <div className="shell">
      <div className="pt-10 pb-8 md:pt-14">
        <h1 className="text-4xl md:text-5xl">{hello.title}</h1>
        <p className="mt-2 max-w-[56ch] text-lg text-soft">{hello.text}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <section className="sheet flex flex-col p-5 sm:p-8" aria-labelledby="next-title">
          {next ? (
            <>
              <p className="text-soft">{stages.length ? "You’re in the middle of" : "Your next lesson"}</p>
              <h2 id="next-title" className="mt-1 text-4xl md:text-5xl">{next.title}</h2>
              <p className="mt-3 max-w-[54ch] text-lg">{next.description}</p>
              <p className="mt-3 flex flex-wrap gap-x-5 text-soft"><LevelTag level={next.level} /><span>{minutesText(next.duration)} here, {minutesText(next.homeworkMinutes)} homework</span></p>
              <ol className="mt-6 flex flex-wrap gap-x-5 gap-y-2" aria-label="Steps of this lesson">
                {STAGES.map((x) => {
                  const ok = stages.includes(x.id);
                  return <li key={x.id} className={`flex items-center gap-1.5 ${ok ? "" : "text-soft"}`}><span className={`grid size-5 place-items-center rounded-full border-[1.5px] ${ok ? "border-ink bg-ink text-paper" : "border-guide"}`}>{ok && <Icon name="check" className="size-3" />}</span>{x.label}<span className="sr-only">{ok ? ": done" : ": open"}</span></li>;
                })}
              </ol>
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-8">
                <Link href={`/learn/${next.slug}`} className="btn text-lg">{stages.length ? "Go on" : "Start"}<Icon name="arrow" /></Link>
                <Link href="/practice#warm-up" className="link">Warm up first</Link>
              </div>
            </>
          ) : (
            <>
              <h2 id="next-title" className="text-4xl">You&rsquo;ve done everything there is</h2>
              <p className="mt-3 max-w-[54ch] text-lg">Every lesson on your path is finished. New ones are being written. Until then: draw what you like, or help us write one.</p>
              <div className="mt-6 flex flex-wrap gap-3"><Link className="btn" href="/practice">Draw something</Link><Link className="btn btn-quiet" href="/contribute">Write a lesson</Link></div>
            </>
          )}
        </section>

        <section className="grid content-start gap-7 lg:border-l lg:pl-8" aria-label="Your progress">
          <div>
            <div className="flex items-baseline justify-between gap-4"><h2 className="text-2xl">Your path</h2><p className="tabular-nums">{percent}%</p></div>
            <ProgressBar value={done} max={total} label="Lessons finished" className="mt-2" />
            <p className="mt-2 text-soft">{done} of {total} lessons. Level: {levelLabel[overallLevel(s, lessons)]}.</p>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-4"><h2 className="text-2xl">Last seven days</h2><p>{minutesText(sum)}</p></div>
            <div className="mt-3 grid h-24 grid-cols-7 items-end gap-2" role="img" aria-label={`Minutes per day: ${week.map((d) => `${d.date.toLocaleDateString("en", { weekday: "long" })} ${Math.round(d.minutes)}`).join(", ")}`}>
              {week.map((d) => <span key={d.date.toISOString()} className={`rounded-sm ${d.minutes ? "bg-guide-ink" : "bg-rule"}`} style={{ height: d.minutes ? `${Math.max(8, (d.minutes / peak) * 100)}%` : 3 }} />)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-2 text-center text-sm text-soft" aria-hidden="true">{week.map((d) => <span key={d.date.toISOString()}>{d.date.toLocaleDateString("en", { weekday: "narrow" })}</span>)}</div>
            <p className="mt-2 text-soft">
              {days > 1 ? `${days} days in a row. ` : ""}
              {goal > 0 && (sum >= goal ? "You’ve reached the time you planned for." : `You planned about ${minutesText(goal)} a week. It’s a plan, not a debt.`)}
            </p>
          </div>
        </section>
      </div>

      <div className="mt-16 grid gap-x-14 gap-y-14 lg:grid-cols-2">
        <section aria-labelledby="skills-title">
          <h2 id="skills-title" className="text-3xl">What you&rsquo;ve practiced</h2>
          <ul className="mt-4 border-t">
            {mine.map((k) => (
              <li key={k.id} className="grid grid-cols-[minmax(0,1fr)_6rem_7rem] items-center gap-4 border-b py-2.5 max-sm:grid-cols-[minmax(0,1fr)_4rem_6.500rem]">
                <span className={k.done ? "" : "text-soft"}>{k.label}</span>
                <ProgressBar value={k.done} max={k.total} label={`${k.label}: ${k.done} of ${k.total} lessons`} />
                <span className="text-right text-[0.95rem] text-soft">{k.level ? levelLabel[k.level] : "Not yet"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-[56ch] text-[0.95rem] text-soft">The level shows how many of our lessons on it you&rsquo;ve finished. How good you are is something only your drawings can show.</p>
        </section>
        <section aria-labelledby="badges-title">
          <div className="flex items-baseline justify-between gap-4"><h2 id="badges-title" className="text-3xl">Milestones</h2><p className="text-soft">{points(s)} points for work done</p></div>
          <ul className="mt-4 border-t">
            {badges.map((b) => (
              <li key={b.milestone.id} className="flex items-center gap-4 border-b py-3">
                <Badge earned={b.earned} share={b.total ? b.done / b.total : 0} />
                <div className="min-w-0"><p className={`font-semibold ${b.earned ? "" : "text-soft"}`}>{b.milestone.title}</p><p className="text-[0.95rem] text-soft">{b.earned ? b.milestone.description : `${b.done} of ${b.total} lessons`}</p></div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-16" aria-labelledby="gear-title">
        <h2 id="gear-title" className="text-3xl">For your setup</h2>
        <ul className="mt-4 grid gap-x-10 border-t md:grid-cols-3">
          {tips.map((g) => <li key={g.slug} className="border-b py-4 md:border-0"><Link className="link text-lg font-semibold" href={`/equipment/${g.slug}`}>{g.title}</Link><p className="mt-1 text-soft">{g.description}</p></li>)}
        </ul>
      </section>

      <Settings />
    </div>
  );
}
