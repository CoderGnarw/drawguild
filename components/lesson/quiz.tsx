"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { optionOrder, shuffle } from "@/lib/content/shuffle";
import type { Question } from "@/lib/content/schema";
import { recordQuiz } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";

type Answer = number | boolean | number[] | null;

const initial = (q: Question, seed: number): Answer =>
  q.type === "order" ? shuffle(q.items.length, seed) : q.type === "match" ? q.pairs.map(() => -1) : null;

function isRight(q: Question, a: Answer): boolean {
  if (q.type === "choice" || q.type === "truefalse") return a === q.answer;
  return (a as number[]).every((v, i) => v === i);
}
const ready = (q: Question, a: Answer) => (q.type === "match" ? (a as number[]).every((v) => v >= 0) : a !== null);

export function Quiz({ slug, questions, diagrams }: { slug: string; questions: Question[]; diagrams: Record<string, ReactNode> }) {
  const { progress } = useProgress();
  const best = progress.lessons[slug]?.quiz;
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Answer>(() => initial(questions[0], 1));
  const [checked, setChecked] = useState(false);
  const [right, setRight] = useState(0);
  const finished = i >= questions.length;

  const next = () => {
    const n = i + 1;
    if (n >= questions.length) updateProgress((s) => recordQuiz(s, slug, right, questions.length));
    else setAnswer(initial(questions[n], n + 1));
    setI(n);
    setChecked(false);
  };
  const again = () => { setI(0); setRight(0); setChecked(false); setAnswer(initial(questions[0], 1)); };

  if (finished) {
    return (
      <div className="sheet p-5 sm:p-7" role="status">
        <p className="font-display text-3xl">{right} of {questions.length}</p>
        <p className="mt-2 max-w-[58ch]">
          {right === questions.length ? "All of it. Now your hand has to learn what your head already knows."
            : right >= questions.length / 2 ? "Most of it. The ones you missed will come back in your homework, so read those explanations again."
            : "That did not stick yet. Read “The idea” at the top once more before you start the homework. It takes five minutes and saves you an hour."}
        </p>
        <button type="button" className="btn btn-quiet btn-small mt-4" onClick={again}>Try again</button>
      </div>
    );
  }

  const q = questions[i];
  const ok = checked && isRight(q, answer);
  return (
    <div className="sheet p-5 sm:p-7">
      <p className="text-[0.95rem] text-soft">Question {i + 1} of {questions.length}{best && `. Best so far: ${best.correct}`}</p>
      <p className="mt-1 max-w-[58ch] text-xl font-semibold">{q.question}</p>
      {q.type === "choice" && q.diagram && <div className="my-4 max-w-2xl">{diagrams[q.diagram]}</div>}
      <div className="mt-4">
        <QuestionBody q={q} seed={i + 1} answer={answer} setAnswer={setAnswer} checked={checked} />
      </div>
      <div className="mt-5" role="status">
        {checked && <p className="max-w-[62ch]"><strong className={ok ? "text-green" : "text-red"}>{ok ? "Right." : "No."}</strong> {q.why}</p>}
      </div>
      <div className="mt-4">
        {checked
          ? <button type="button" className="btn" onClick={next}>{i + 1 === questions.length ? "See the result" : "Next question"}</button>
          : <button type="button" className="btn" disabled={!ready(q, answer)} onClick={() => { setChecked(true); if (isRight(q, answer)) setRight((n) => n + 1); }}>Check</button>}
      </div>
    </div>
  );
}

function QuestionBody({ q, seed, answer, setAnswer, checked }: { q: Question; seed: number; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean }) {
  if (q.type === "choice" || q.type === "truefalse") {
    const options: { label: string; value: number | boolean }[] = q.type === "choice" ? optionOrder(q.question, q.options.length).map((value) => ({ label: q.options[value], value })) : [{ label: "True", value: true }, { label: "False", value: false }];
    return (
      <div className="grid max-w-[62ch] gap-2" role="radiogroup" aria-label="Answers">
        {options.map((o) => {
          const picked = answer === o.value, correct = o.value === q.answer;
          return (
            <button key={o.label} type="button" role="radio" aria-checked={picked} disabled={checked} onClick={() => setAnswer(o.value)}
              className={`flex min-h-12 items-center gap-3 rounded-sm border-[1.5px] px-4 py-2 text-left ${checked && correct ? "border-green bg-green-wash" : checked && picked ? "border-red bg-red-wash" : picked ? "border-ink bg-guide-wash" : "hover:border-guide-ink"}`}>
              <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${picked ? "border-ink" : "border-soft"}`}>{picked && <span className="size-2.5 rounded-full bg-ink" />}</span>
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }
  if (q.type === "order") {
    const order = answer as number[];
    const move = (i: number, by: number) => { const n = [...order]; [n[i], n[i + by]] = [n[i + by], n[i]]; setAnswer(n); };
    return (
      <ol className="grid max-w-[62ch] gap-2">
        {order.map((item, i) => (
          <li key={item} className={`flex min-h-12 items-center gap-2 rounded-sm border-[1.5px] py-1 pr-1 pl-4 ${checked ? (item === i ? "border-green bg-green-wash" : "border-red bg-red-wash") : ""}`}>
            <span className="w-6 font-semibold tabular-nums">{i + 1}</span><span className="grow">{q.items[item]}</span>
            {!checked && <>
              <button type="button" className="grid size-10 place-items-center rounded-sm hover:bg-guide-wash disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move "${q.items[item]}" up`}><Icon name="up" /></button>
              <button type="button" className="grid size-10 place-items-center rounded-sm hover:bg-guide-wash disabled:opacity-30" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move "${q.items[item]}" down`}><Icon name="down" /></button>
            </>}
          </li>
        ))}
      </ol>
    );
  }
  const picks = answer as number[];
  const shown = shuffle(q.pairs.length, seed);
  return (
    <div className="grid max-w-[70ch] gap-2">
      {q.pairs.map((p, i) => (
        <label key={p.left} className={`grid items-center gap-x-4 gap-y-1 rounded-sm border-[1.5px] p-3 sm:grid-cols-2 ${checked ? (picks[i] === i ? "border-green bg-green-wash" : "border-red bg-red-wash") : ""}`}>
          <span className="font-semibold">{p.left}</span>
          <span>
            <select className="field" disabled={checked} value={picks[i]} onChange={(e) => { const n = [...picks]; n[i] = +e.target.value; setAnswer(n); }}>
              <option value={-1}>Choose</option>
              {shown.map((s) => <option key={s} value={s}>{q.pairs[s].right}</option>)}
            </select>
            {checked && picks[i] !== i && <span className="mt-1 block text-[0.95rem]">Correct: {p.right}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}
