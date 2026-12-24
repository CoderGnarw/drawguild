"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LevelTag, minutesText } from "@/components/ui/bits";
import { Icon } from "@/components/ui/icon";
import { trackById } from "@/lib/config/curriculum";
import type { LessonSummary } from "@/lib/content/read";
import type { GuideFrontmatter } from "@/lib/content/schema";
import { buildPath, recommendedGuides, startingSlug } from "@/lib/path/build-path";
import { setProfile } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";
import type { Profile } from "@/lib/progress/types";

export type GuideInfo = Pick<GuideFrontmatter, "slug" | "title" | "description" | "tiers">;
type Option<T> = { value: T; label: string; hint?: string };
type Draft = Partial<Omit<Profile, "hoursPerWeek">> & { hours?: number | "own" };

const goals: Option<Profile["goal"]>[] = [
  { value: "fundamentals", label: "I just want to learn to draw", hint: "Not sure yet? Take this one." },
  { value: "manga", label: "Manga and anime" },
  { value: "comic", label: "Comics" },
  { value: "illustration", label: "Illustration" },
  { value: "concept-art", label: "Concept art", hint: "Characters and worlds for games and films" },
  { value: "realism", label: "Realistic drawing" },
  { value: "color-painting", label: "Color and painting" },
];
const media: Option<Profile["medium"]>[] = [
  { value: "classic", label: "On paper" },
  { value: "digital", label: "On a tablet or computer" },
  { value: "both", label: "Both" },
  { value: "undecided", label: "I don’t know yet", hint: "Then start on paper. It costs next to nothing." },
];
const experiences: Option<Profile["experience"]>[] = [
  { value: "never", label: "Not since school" },
  { value: "doodling", label: "I doodle now and then" },
  { value: "self-taught", label: "I’ve been drawing for a while, without lessons", hint: "You’ll start with lines and boxes. That’s where the gaps usually are." },
  { value: "experienced", label: "I’ve had lessons and want to fill gaps" },
];
const hours: Option<number | "own">[] = [
  { value: 2, label: "1 to 3 hours" },
  { value: 4.5, label: "3 to 6 hours" },
  { value: 8, label: "6 to 10 hours or more" },
  { value: "own", label: "Something else" },
];
const budgets: Option<Profile["budget"]>[] = [
  { value: "zero", label: "Nothing", hint: "That really does work." },
  { value: "budget", label: "A little, up to about €60" },
  { value: "mid", label: "Up to about €200" },
  { value: "pro", label: "More, if it’s worth it", hint: "It usually isn’t. We’ll tell you when it is." },
];

const STEPS = 5;
const fallback: Profile = { goal: "fundamentals", medium: "undecided", experience: "never", hoursPerWeek: 2, budget: "zero" };

export function Questions({ lessons, guides }: { lessons: LessonSummary[]; guides: GuideInfo[] }) {
  const router = useRouter();
  const { progress } = useProgress();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({});
  const [own, setOwn] = useState("5");
  const top = useRef<HTMLDivElement>(null);

  const ownHours = Number(own.replace(",", "."));
  const ownValid = ownHours >= 0.5 && ownHours <= 60;
  const answered = [draft.goal, draft.medium, draft.experience, draft.hours === "own" ? ownValid : draft.hours, draft.budget][step];

  const profile: Profile = {
    goal: draft.goal ?? progress.profile?.goal ?? fallback.goal,
    medium: draft.medium ?? progress.profile?.medium ?? fallback.medium,
    experience: draft.experience ?? progress.profile?.experience ?? fallback.experience,
    hoursPerWeek: draft.hours === "own" ? (ownValid ? ownHours : fallback.hoursPerWeek) : (draft.hours ?? progress.profile?.hoursPerWeek ?? fallback.hoursPerWeek),
    budget: draft.budget ?? progress.profile?.budget ?? fallback.budget,
  };
  const go = (n: number) => {
    if (n === STEPS) updateProgress((s) => setProfile(s, profile));
    setStep(n);
    requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); });
  };
  const skip = () => { updateProgress((s) => setProfile(s, profile)); router.push("/dashboard"); };

  if (step === STEPS) return <Result profile={profile} lessons={lessons} guides={guides} back={() => go(0)} focus={top} />;

  return (
    <div ref={top} tabIndex={-1} className="mx-auto max-w-2xl pt-10 outline-none md:pt-16">
      <div className="flex items-center justify-between gap-4 text-soft">
        <p>Question {step + 1} of {STEPS}</p>
        <button type="button" className="link" onClick={skip}>Skip all this</button>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-guide-ink" : "bg-rule"}`} />)}</div>
      <form onSubmit={(e) => { e.preventDefault(); if (answered) go(step + 1); }}>
        {step === 0 && <Ask name="goal" title="What do you want to draw?" note="Everybody begins with the same fundamentals. Your answer decides what comes afterward." options={goals} value={draft.goal} set={(goal) => setDraft({ ...draft, goal })} />}
        {step === 1 && <Ask name="medium" title="What will you draw on?" options={media} value={draft.medium} set={(medium) => setDraft({ ...draft, medium })} />}
        {step === 2 && <Ask name="experience" title="How much have you drawn so far?" note="Be honest. Nobody sees this but you." options={experiences} value={draft.experience} set={(experience) => setDraft({ ...draft, experience })} />}
        {step === 3 && (
          <Ask name="hours" title="How much time do you have in a week?" note="Take what you can manage in a bad week, not in a perfect one. We only use it for an estimate and never nag." options={hours} value={draft.hours} set={(h) => setDraft({ ...draft, hours: h })}>
            {draft.hours === "own" && (
              <label className="mt-4 flex flex-wrap items-center gap-3"><span>Hours per week</span><input className="field !w-28" inputMode="decimal" value={own} onChange={(e) => setOwn(e.target.value)} aria-invalid={!ownValid} autoFocus />{!ownValid && <span className="text-red">Between 0.5 and 60, please.</span>}</label>
            )}
          </Ask>
        )}
        {step === 4 && <Ask name="budget" title="What would you like to spend on tools?" note="You’ll never have to pay us anything. This is about pens and tablets." options={budgets} value={draft.budget} set={(budget) => setDraft({ ...draft, budget })} />}
        <div className="mt-8 flex items-center justify-between gap-4">
          {step > 0 ? <button type="button" className="btn btn-quiet" onClick={() => go(step - 1)}><Icon name="back" />Back</button> : <span />}
          <div className="flex items-center gap-4">
            {step === 4 && !answered && <button type="button" className="link" onClick={() => go(STEPS)}>I&rsquo;d rather not say</button>}
            <button type="submit" className="btn" disabled={!answered}>{step === STEPS - 1 ? "Show my path" : "Next"}<Icon name="arrow" /></button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Ask<T extends string | number>({ name, title, note, options, value, set, children }: { name: string; title: string; note?: string; options: Option<T>[]; value: T | undefined; set: (v: T) => void; children?: React.ReactNode }) {
  return (
    <fieldset className="mt-9">
      <legend><h1 className="text-4xl md:text-5xl">{title}</h1></legend>
      {note && <p className="mt-3 max-w-[56ch] text-lg text-soft">{note}</p>}
      <div className="mt-6 grid gap-2">
        {options.map((o) => (
          <label key={o.value} className="sheet flex min-h-14 items-center gap-4 px-4 py-2.5 text-lg hover:border-guide has-checked:border-guide-ink has-checked:bg-guide-wash has-focus-visible:outline-3 has-focus-visible:outline-guide">
            <input type="radio" name={name} className="size-5 shrink-0" checked={value === o.value} onChange={() => set(o.value)} />
            <span><span className="block">{o.label}</span>{o.hint && <span className="block text-base text-soft">{o.hint}</span>}</span>
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}

function Result({ profile, lessons, guides, back, focus }: { profile: Profile; lessons: LessonSummary[]; guides: GuideInfo[]; back: () => void; focus: React.RefObject<HTMLDivElement | null> }) {
  const path = buildPath(lessons, profile);
  const first = lessons.find((l) => l.slug === startingSlug(path, profile))!;
  const minutes = [...path.core, ...path.method, ...path.track].reduce((n, l) => n + l.duration + l.homeworkMinutes, 0);
  const weeks = Math.max(1, Math.round(minutes / 60 / profile.hoursPerWeek));
  const time = weeks < 10 ? `${weeks} weeks` : `${Math.round(weeks / 4.35)} months`;
  const picks = recommendedGuides(profile).map((s) => guides.find((g) => g.slug === s)).filter((g) => g !== undefined);
  const setup = picks.find((g) => g.tiers.length)!;
  const tier = setup.tiers.find((t) => t.tier === profile.budget)!;
  const track = profile.goal === "fundamentals" ? null : trackById.get(profile.goal);
  return (
    <div ref={focus} tabIndex={-1} className="mx-auto max-w-3xl pt-10 outline-none md:pt-16">
      <h1 className="text-4xl md:text-6xl">Good. Here&rsquo;s your path.</h1>
      <p className="mt-4 max-w-[60ch] text-lg text-soft">At {profile.hoursPerWeek} {profile.hoursPerWeek === 1 ? "hour" : "hours"} a week, the whole path takes about {time}, homework included. Slower is fine. Stopping for a while is fine too.</p>

      <div className="mt-9 border-l-4 border-guide pl-5">
        <p className="text-soft">You start with</p>
        <h2 className="mt-1 text-3xl md:text-4xl">{first.title}</h2>
        <p className="mt-2 max-w-[56ch] text-lg">{first.description}</p>
        <p className="mt-2 flex flex-wrap gap-x-5 text-soft"><LevelTag level={first.level} /><span>{minutesText(first.duration)}</span></p>
        <Link href={`/learn/${first.slug}`} className="btn mt-5">Start the first lesson<Icon name="arrow" /></Link>
      </div>

      <div className="mt-12 grid gap-x-12 gap-y-10 border-t pt-8 md:grid-cols-2">
        <section>
          <h2 className="text-2xl">After that</h2>
          <p className="mt-2">First the fundamentals: {path.core.length} lessons, in a sensible order. {path.method.length > 0 && <>Next come {path.method.length} lessons about your {profile.medium === "classic" ? "pencils, ink and paint" : profile.medium === "digital" ? "tablet and your drawing program" : "materials, on paper and on a screen"}. </>}{track ? <>Then <strong>{track.title}</strong>. You can already have a look at it whenever you like, but the basics make it a lot easier.</> : "When you find a style you like, you can add it at any time."}</p>
          <p className="mt-3"><Link className="link" href="/path">See all the lessons</Link></p>
        </section>
        <section>
          <h2 className="text-2xl">What you need for it</h2>
          <p className="mt-2"><strong>{tier.pick}.</strong> {tier.why} <span className="whitespace-nowrap">{tier.cost}.</span></p>
          <ul className="mt-3 grid gap-1">{picks.map((g) => <li key={g.slug}><Link className="link" href={`/equipment/${g.slug}`}>{g.title}</Link></li>)}</ul>
        </section>
      </div>
      <p className="mt-10 text-soft"><button type="button" className="link" onClick={back}>Change my answers</button> or go to your <Link className="link" href="/dashboard">dashboard</Link>. Your answers stay on this device.</p>
    </div>
  );
}
