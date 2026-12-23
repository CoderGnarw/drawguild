"use client";

import { useEffect, useState } from "react";
import { DrillFrame } from "./board";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Steps through a timed routine, one instruction at a time. */
export function Timer({ title, steps }: { title: string; steps: { name: string; seconds: number; note?: string }[] }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(steps[0].seconds);
  const [running, setRunning] = useState(false);
  const done = i >= steps.length;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  if (running && left < 0) {
    const n = i + 1;
    setI(n);
    if (n < steps.length) setLeft(steps[n].seconds);
    else setRunning(false);
  }
  const reset = () => { setI(0); setLeft(steps[0].seconds); setRunning(false); };
  const total = steps.reduce((s, x) => s + x.seconds, 0);

  return (
    <DrillFrame
      title={title}
      instruction={`${steps.length} steps, ${Math.round(total / 60)} minutes. Pen in hand before you press start.`}
      footer={
        <div className="flex flex-wrap gap-3">
          {done ? <button type="button" className="btn btn-small" onClick={reset}>Again</button> : (
            <><button type="button" className="btn btn-small" onClick={() => setRunning(!running)}>{running ? "Pause" : i || left < steps[0].seconds ? "Go on" : "Start"}</button>
              <button type="button" className="btn btn-quiet btn-small" onClick={() => { const n = i + 1; setI(n); if (n < steps.length) setLeft(steps[n].seconds); else setRunning(false); }}>Skip step</button>
              {(i > 0 || running) && <button type="button" className="btn btn-quiet btn-small" onClick={reset}>Start over</button>}</>
          )}
        </div>
      }
    >
      <div className="grid gap-5 px-2 sm:grid-cols-[13rem_1fr] sm:px-0">
        <p className="font-display text-7xl leading-none tabular-nums" role="timer" aria-live="off">{done ? "Done" : clock(Math.max(left, 0))}</p>
        <div aria-live="polite">
          {done ? <p className="text-lg">Hand warm, head here. Now draw something.</p> : <><p className="text-xl font-semibold">{steps[i].name}</p><p className="mt-1 text-soft">{steps[i].note}</p></>}
        </div>
      </div>
      <ol className="mt-5 grid gap-1 px-2 sm:px-0">
        {steps.map((s, n) => (
          <li key={s.name} className={`flex justify-between gap-4 border-b py-1 last:border-0 ${n < i ? "text-soft line-through" : n === i ? "font-semibold" : ""}`}><span>{s.name}</span><span className="tabular-nums">{clock(s.seconds)}</span></li>
        ))}
      </ol>
    </DrillFrame>
  );
}
