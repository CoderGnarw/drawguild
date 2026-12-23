"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { addReply, type FormState } from "@/app/community/actions";

/** Critique has a shape: one thing that works, one thing to try. Both are required. */
export function ReplyForm({ threadId, critique }: { threadId: string; critique: boolean }) {
  const [state, action, busy] = useActionState<FormState, FormData>(addReply.bind(null, threadId), {});
  const [plain, setPlain] = useState(!critique);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) form.current?.reset(); }, [state.ok]);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  return (
    <form ref={form} onSubmit={submit} className="mt-6 grid max-w-2xl gap-4">
      {plain ? (
        <label className="grid gap-1.5"><span className="font-semibold">Your answer</span><textarea name="body" className="field" rows={4} required minLength={3} maxLength={4000} /></label>
      ) : (
        <>
          <label className="grid gap-1.5"><span className="font-semibold">What works</span><span className="text-soft">One specific thing. &ldquo;The ellipse on the left closes cleanly&rdquo; helps. &ldquo;Nice&rdquo; doesn&rsquo;t.</span><textarea name="worked" className="field" rows={2} required maxLength={1800} /></label>
          <label className="grid gap-1.5"><span className="font-semibold">What to try next</span><span className="text-soft">One thing they can do tomorrow. About the drawing, never about the person.</span><textarea name="next" className="field" rows={2} required maxLength={1800} /></label>
        </>
      )}
      {state.error && <p role="alert" className="font-medium text-red">{state.error}</p>}
      {state.ok && !state.error && <p role="status" className="font-medium text-green">Posted. Thank you for taking the time.</p>}
      <div className="flex flex-wrap items-center gap-5">
        <button className="btn" disabled={busy}>{busy ? "Sending" : "Send"}</button>
        {critique && <button type="button" className="link" onClick={() => setPlain(!plain)}>{plain ? "Give structured feedback" : "I only want to write a comment"}</button>}
      </div>
    </form>
  );
}
