"use client";

import { Icon } from "@/components/ui/icon";
import { markStage } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";
import type { Stage } from "@/lib/progress/types";

const done: Record<Stage, string> = {
  concept: "I understand the idea",
  demo: "I followed along",
  think: "I thought it through",
  practice: "I practiced this",
  homework: "Handed in",
};

export function StageButton({ slug, stage, minutes }: { slug: string; stage: Stage; minutes: number }) {
  const { progress } = useProgress();
  const checked = progress.lessons[slug]?.stages.includes(stage) ?? false;
  return (
    <div className="not-prose mt-8">
      <button type="button" disabled={checked} onClick={() => updateProgress((s) => markStage(s, slug, stage, minutes))}
        className={`btn ${checked ? "!border-green !bg-green-wash !text-green !opacity-100" : "btn-quiet !border-ink"}`}>
        {checked && <Icon name="check" />}
        {done[stage]}
      </button>
    </div>
  );
}

export interface RailItem { id: string; label: string; stage?: Stage }

/** The five steps of a lesson. A column on wide screens, a strip on small ones. */
export function LessonRail({ slug, items }: { slug: string; items: RailItem[] }) {
  const { progress } = useProgress();
  const lesson = progress.lessons[slug];
  const isDone = (i: RailItem) => (i.stage ? lesson?.stages.includes(i.stage) : i.id === "quiz" ? Boolean(lesson?.quiz) : false) ?? false;
  return (
    <nav aria-label="In this lesson" className="no-print sticky top-16 z-20 -mx-4 border-b bg-paper px-4 lg:top-24 lg:mx-0 lg:border-0 lg:px-0">
      <ol className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] lg:grid lg:gap-0 lg:border-l-2">
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a href={`#${i.id}`} className="flex min-h-10 items-center gap-2 rounded-sm px-2.5 text-[0.98rem] hover:bg-guide-wash lg:px-4">
              <span className={`grid size-5 place-items-center rounded-full border ${isDone(i) ? "border-green bg-green text-paper" : "border-soft"}`}>{isDone(i) && <Icon name="check" className="size-3.5" label="Done" />}</span>
              {i.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
