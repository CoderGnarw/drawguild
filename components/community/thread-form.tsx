"use client";

import Image from "next/image";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { createThread, type FormState } from "@/app/community/actions";
import { shrinkImage } from "@/components/lesson/stored-image";
import { useProgress } from "@/lib/progress/store";
import { indexedBlobs } from "@/lib/storage/browser";
import type { Kind } from "@/lib/community/types";

export interface TopicGroup { title: string; topics: { id: string; title: string }[] }

const words = {
  talk: { title: "Your question in one line", titleHint: "My ellipses always come out lopsided", body: "What have you tried, and what happened?", send: "Post it" },
  artwork: { title: "Title", titleHint: "Boxes, day four", body: "What were you practicing? What would you like to hear about?", send: "Share it" },
  lesson: { title: "Title of the lesson", titleHint: "Drawing cats that sleep", body: "What will people be able to do afterward? What do they draw? Why are you the right one to explain it?", send: "Send it in" },
} as const;

export function ThreadForm({ kind, topics, topic, slug }: { kind: Kind; topics: TopicGroup[]; topic: string; slug?: string }) {
  const [state, action, busy] = useActionState<FormState, FormData>(createThread, {});
  const { progress } = useProgress();
  const mine = slug ? (progress.lessons[slug]?.homework?.images ?? []) : [];
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null);
  const [problem, setProblem] = useState("");
  const w = words[kind];

  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);
  const take = async (file: Blob | undefined) => {
    if (!file) return;
    try {
      const blob = await shrinkImage(file);
      setPicture({ blob, url: URL.createObjectURL(blob) });
      setProblem("");
    } catch { setProblem("That file could not be opened as an image. Try a JPG or PNG."); }
  };
  // Sent by hand and not by the browser, so that an error never empties the form.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (picture) form.set("image", new File([picture.blob], "drawing.jpg", { type: "image/jpeg" }));
    startTransition(() => action(form));
  };

  return (
    <form onSubmit={submit} className="mt-8 grid max-w-2xl gap-6">
      <input type="hidden" name="kind" value={kind} />
      {kind === "artwork" && (
        <div>
          <p className="font-semibold">Your picture</p>
          {picture && <Image src={picture.url} alt="The picture you are about to share" width={640} height={480} unoptimized className="sheet mt-2 max-h-96 w-full bg-white object-contain" />}
          <div className="mt-2 flex flex-wrap gap-3">
            <label className="btn btn-quiet btn-small has-focus-visible:outline-3 has-focus-visible:outline-guide"><input type="file" accept="image/*" className="sr-only" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />{picture ? "Choose another one" : "Choose a photo or scan"}</label>
            {mine.map((id, i) => <button key={id} type="button" className="btn btn-quiet btn-small" onClick={async () => take(await indexedBlobs.get<Blob>(id))}>Use picture {i + 1} from my homework</button>)}
          </div>
          {problem && <p role="alert" className="mt-2 text-red">{problem}</p>}
        </div>
      )}
      <label className="grid gap-1.5"><span className="font-semibold">{w.title}</span><input name="title" className="field" required minLength={4} maxLength={120} placeholder={w.titleHint} /></label>
      <label className="grid gap-1.5"><span className="font-semibold">Belongs to</span>
        <select name="topic" className="field" defaultValue={topic}>{topics.map((g) => <optgroup key={g.title} label={g.title}>{g.topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>)}</select></label>
      <label className="grid gap-1.5"><span className="font-semibold">{w.body}</span><textarea name="body" className="field" rows={kind === "lesson" ? 9 : 5} required minLength={10} maxLength={6000} /></label>
      {kind === "artwork" && <label className="flex items-start gap-3"><input type="checkbox" name="own" className="mt-1 size-5 shrink-0" /><span>I made this myself, and it may be shown here publicly. It stays mine.</span></label>}
      {state.error && <p role="alert" className="font-medium text-red">{state.error}</p>}
      <p><button className="btn" disabled={busy}>{busy ? "Sending" : w.send}</button></p>
    </form>
  );
}
