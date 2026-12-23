"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { tutor as tutorConfig } from "@/lib/config/site";
import { useProgress } from "@/lib/progress/store";
import { freshMemory, getTutor, type TutorContext, type TutorMemory, type TutorReply } from "@/lib/tutor";
import { TutorFace } from "./tutor-face";

export type TutorData = Omit<TutorContext, "progress">;
type Message = { from: "me"; text: string } | ({ from: "tutor" } & TutorReply);

const OPEN = "drawguild:tutor-open";
export const openTutor = (question?: string) => window.dispatchEvent(new CustomEvent(OPEN, { detail: question }));

const sectionName = { concept: "Concept", demo: "Demonstration", think: "Think", practice: "Practice" };

/** Floating button plus panel. Never needed to finish a lesson, always there. */
export function TutorPanel({ slug, data }: { slug: string; data: TutorData }) {
  const { progress, ready } = useProgress();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memory, setMemory] = useState<TutorMemory>(freshMemory);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const lesson = progress.lessons[slug];
  const ctx: TutorContext = { ...data, progress: { completed: Boolean(lesson?.completedAt), quizMisses: lesson?.quiz ? lesson.quiz.total - lesson.quiz.correct : 0 } };
  const shown: Message[] = messages.length ? messages : [{ from: "tutor", ...getTutor().greet(ctx) }];

  const send = async (text: string) => {
    const q = text.trim();
    if (!q) return;
    setDraft("");
    const { reply, memory: m } = await getTutor().ask(q, ctx, memory);
    setMemory(m);
    setMessages([...shown, { from: "me", text: q }, { from: "tutor", ...reply }]);
  };

  // The panel can be opened from anywhere in the lesson, with a question ready.
  const latest = useRef(send);
  useEffect(() => { latest.current = send; });
  useEffect(() => {
    const on = (e: Event) => { setOpen(true); const q = (e as CustomEvent<string | undefined>).detail; if (q) void latest.current(q); };
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [messages, open]);
  useEffect(() => { if (open && window.matchMedia("(min-width: 48rem)").matches) input.current?.focus(); }, [open]);

  if (!ready || !progress.settings.tutor) return null;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="no-print fixed right-4 bottom-4 z-30 flex items-center gap-2 rounded-full border-[1.5px] border-ink bg-sheet py-1.5 pr-2 pl-2 font-semibold sm:pr-5 hover:bg-guide-wash">
        <TutorFace className="size-9" /><span className="max-sm:sr-only">Ask {tutorConfig.name}</span>
      </button>
    );
  }
  return (
    <aside aria-label={tutorConfig.name} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="no-print fixed inset-x-0 bottom-0 z-50 flex h-[72dvh] flex-col border-t-[1.5px] border-ink bg-sheet sm:inset-x-auto sm:right-4 sm:bottom-4 sm:h-[min(38rem,80dvh)] sm:w-[25rem] sm:rounded-md sm:border-[1.5px]">
      <div className="flex items-center gap-3 border-b px-4 py-2">
        <TutorFace className="size-10" />
        <div className="grow leading-tight"><p className="font-display text-xl">{tutorConfig.name}</p><p className="text-sm text-soft">Knows this lesson. Works offline.</p></div>
        <button type="button" className="grid size-10 place-items-center rounded-sm hover:bg-guide-wash" onClick={() => setOpen(false)} aria-label="Close"><Icon name="close" /></button>
      </div>
      <div ref={list} className="grid grow content-start gap-3 overflow-y-auto p-4" aria-live="polite">
        {shown.map((m, i) => m.from === "me"
          ? <p key={i} className="ml-10 justify-self-end rounded-md bg-ink px-3.5 py-2 text-paper">{m.text}</p>
          : (
            <div key={i} className="mr-6">
              <div className={`rounded-md px-3.5 py-2.5 ${m.mood === "stern" ? "bg-red-wash" : m.mood === "proud" ? "bg-green-wash" : "bg-guide-wash"}`}>
                <p>{m.text}</p>
                {m.review && <p className="mt-2"><a className="link" href={`#${m.review}`} onClick={() => window.innerWidth < 640 && setOpen(false)}>Go to {sectionName[m.review]}</a></p>}
              </div>
              {i === shown.length - 1 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.suggestions.map((s) => <button key={s} type="button" onClick={() => send(s)} className="rounded-full border px-3 py-1 text-left text-[0.95rem] hover:border-guide-ink hover:bg-guide-wash">{s}</button>)}
                </div>
              )}
            </div>
          ))}
      </div>
      <form className="flex gap-2 border-t p-3" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(draft); }}>
        <input ref={input} className="field" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Your question" placeholder="My lines wobble. What now?" />
        <button className="btn" type="submit">Ask</button>
      </form>
    </aside>
  );
}

/** The scripted moment at the end of every lesson. */
export function TutorMoment({ welcome, tip, questions }: { welcome: string; tip: string; questions: string[] }) {
  const { progress, ready } = useProgress();
  if (ready && !progress.settings.tutor) return null;
  return (
    <section id="tutor" className="mt-16 flex flex-wrap items-start gap-5 border-t pt-10">
      <TutorFace className="size-20" mood="calm" />
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-3xl">A word from {tutorConfig.name}</h2>
        <p className="mt-2 max-w-[60ch]">{welcome} {tip}</p>
        <div className="no-print mt-4 flex flex-wrap gap-2">
          {[...questions, "Give me a hint"].map((q) => <button key={q} type="button" className="btn btn-quiet btn-small" onClick={() => openTutor(q)}>{q}</button>)}
        </div>
      </div>
    </section>
  );
}
