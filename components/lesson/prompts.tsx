"use client";

import { optionOrder } from "@/lib/content/shuffle";
import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

/** "Why does this work?" Think first, then open. */
export function Why({ q = "Why does this work?", children }: { q?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="not-prose my-6 max-w-[66ch] border-y py-4">
      <p className="text-lg font-semibold">{q}</p>
      {!open && <p className="mt-1 text-soft">Answer it out loud first. Then check.</p>}
      {open ? <div id={id} className="mt-2 grid gap-3">{children}</div> : (
        <button type="button" className="btn btn-quiet btn-small mt-3" aria-expanded={false} onClick={() => setOpen(true)}>Compare with ours</button>
      )}
    </div>
  );
}

/** Commit to a guess, then see what happens. */
export function Predict({ q, options, answer, children }: { q: string; options: string[]; answer: number; children: ReactNode }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="not-prose my-6 max-w-[66ch] border-y py-4">
      <p className="text-lg font-semibold">{q}</p>
      <p className="mt-1 text-soft">Pick one before you know. A wrong guess teaches more than no guess.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {optionOrder(q, options.length).map((i) => (
          <button key={i} type="button" disabled={picked !== null} onClick={() => setPicked(i)}
            className={`btn btn-quiet btn-small text-left disabled:opacity-100 ${picked !== null && i === answer ? "!border-green !bg-green-wash" : picked === i ? "!border-red !bg-red-wash" : ""}`}>
            {picked !== null && i === answer && <Icon name="check" className="size-4" />}{options[i]}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="mt-3 grid gap-3" role="status">
          <p className={`font-semibold ${picked === answer ? "text-green" : "text-red"}`}>{picked === answer ? "Good guess." : "Not that one."}</p>
          {children}
        </div>
      )}
    </div>
  );
}

/** A thinking task with room to write. The model answer opens after an attempt. */
export function Reflect({ q, children }: { q: string; children: ReactNode }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  const enough = text.trim().split(/\s+/).filter(Boolean).length >= 4;
  return (
    <div className="not-prose my-6 max-w-[66ch]">
      <label htmlFor={id} className="block text-lg font-semibold">{q}</label>
      <textarea id={id} rows={3} className="field mt-2" value={text} onChange={(e) => setText(e.target.value)} placeholder="Your answer. One or two sentences are enough." />
      {open ? <div className="mt-3 grid gap-3" role="status"><p className="font-semibold">Compare:</p>{children}</div> : (
        <button type="button" className="btn btn-quiet btn-small mt-2" disabled={!enough} onClick={() => setOpen(true)}>{enough ? "Compare with ours" : "Write a sentence first"}</button>
      )}
    </div>
  );
}

/** A technical word, explained where it is first used. */
export function TermNote({ short, more, children }: { short: string; more?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-help border-b-2 border-dotted border-guide-ink text-left font-semibold hover:bg-guide-wash">{children}</button>
      {open && <span role="note" className="my-2 block rounded-sm bg-guide-wash px-4 py-3 text-[0.97rem]">{short}{more && ` ${more}`}</span>}
    </>
  );
}
