"use client";

import Link from "next/link";
import { useState } from "react";
import { DrawingCanvas } from "@/components/canvas/drawing-canvas";
import { Icon } from "@/components/ui/icon";
import { minutesText } from "@/components/ui/bits";
import { tutor as tutorConfig } from "@/lib/config/site";
import { emptyHomework, saveHomework, submitHomework } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";
import type { HomeworkEntry, Rating } from "@/lib/progress/types";
import { indexedBlobs } from "@/lib/storage/browser";
import { getTutor, type HomeworkReview } from "@/lib/tutor";
import { shrinkImage, StoredImage } from "./stored-image";
import type { TutorData } from "./tutor";
import { TutorFace } from "./tutor-face";

const RATINGS: { id: Rating; label: string }[] = [
  { id: "yes", label: "Yes" },
  { id: "partly", label: "Partly" },
  { id: "no", label: "Not yet" },
];

export function HomeworkBox({ slug, data }: { slug: string; data: TutorData }) {
  const hw = data.homework;
  const { progress, ready } = useProgress();
  const entry = progress.lessons[slug]?.homework ?? emptyHomework(hw.minutes);
  const [review, setReview] = useState<HomeworkReview | null>(null);
  const [draw, setDraw] = useState(false);
  const [error, setError] = useState("");

  const change = (patch: Partial<HomeworkEntry>) => updateProgress((s) => saveHomework(s, slug, { ...(s.lessons[slug]?.homework ?? emptyHomework(hw.minutes)), ...patch }));
  const addImage = async (file: Blob) => {
    try {
      const id = `homework:${slug}:${Date.now()}`;
      await indexedBlobs.set(id, await shrinkImage(file));
      change({ images: [...entry.images, id] });
      setError(""); setDraw(false);
    } catch {
      setError("That file could not be opened as an image. Try a JPG or PNG.");
    }
  };
  const removeImage = async (id: string) => { await indexedBlobs.remove(id); change({ images: entry.images.filter((x) => x !== id) }); };

  const rated = hw.rubric.every((r) => entry.ratings[r.id]);
  const submit = async () => {
    const lesson = progress.lessons[slug];
    updateProgress((s) => submitHomework(s, slug, entry));
    setReview(await getTutor().reviewHomework(
      { ratings: entry.ratings, description: entry.description, reflection: entry.reflection, hasImage: entry.images.length > 0 },
      { ...data, progress: { completed: true, quizMisses: lesson?.quiz ? lesson.quiz.total - lesson.quiz.correct : 0 } },
    ));
  };

  return (
    <div>
      <p className="text-lg"><strong>{hw.title}.</strong> <span className="text-soft">About {minutesText(hw.minutes)}. Split it over two days if you like.</span></p>
      <ol className="mt-5 grid gap-6">
        {hw.tasks.map((t) => (
          <li key={t.title} className="max-w-[66ch]">
            <h3 className="text-2xl">{t.title}</h3>
            <p className="text-[0.95rem] text-soft">{t.kind === "drill" ? "Drill: many times, quickly" : "Your own work: once, with care"}</p>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5">{t.steps.map((s) => <li key={s}>{s}</li>)}</ul>
          </li>
        ))}
      </ol>

      <div className="sheet mt-9 p-5 sm:p-7">
        <h3 className="text-2xl">1. Look at your work</h3>
        <p className="mt-1 max-w-[62ch] text-soft">Put it on the floor or across the room and look again. Judge the drawing, not yourself. Pick your weakest attempt, not your best.</p>
        <div className="mt-5 grid gap-1">
          {hw.rubric.map((r) => (
            <fieldset key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-3 last:border-0">
              <legend className="sr-only">{r.check}</legend>
              <span className="max-w-[48ch]" aria-hidden="true">{r.check}</span>
              <span className="flex">
                {RATINGS.map((x) => (
                  <label key={x.id} className="grid min-h-10 cursor-pointer place-items-center border-y border-r px-3.5 first:rounded-l-sm first:border-l last:rounded-r-sm has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-guide">
                    <input type="radio" name={`${slug}-${r.id}`} className="sr-only" checked={entry.ratings[r.id] === x.id} onChange={() => change({ ratings: { ...entry.ratings, [r.id]: x.id } })} />{x.label}
                  </label>
                ))}
              </span>
            </fieldset>
          ))}
        </div>

        <h3 className="mt-9 text-2xl">2. Say what happened</h3>
        <div className="mt-3 grid max-w-[66ch] gap-4">
          {hw.reflect.map((q, i) => (
            <label key={q} className="grid gap-1.5"><span className="font-semibold">{q}</span>
              <textarea className="field" rows={2} value={entry.reflection[i] ?? ""} onChange={(e) => { const next = hw.reflect.map((_, n) => entry.reflection[n] ?? ""); next[i] = e.target.value; change({ reflection: next }); }} /></label>
          ))}
        </div>

        <h3 className="mt-9 text-2xl">3. Keep a record <span className="font-sans text-base font-normal text-soft">(optional)</span></h3>
        <p className="mt-1 max-w-[62ch] text-soft">A dated photo is the best teacher you will have in six months. It stays on this device. Drew on paper and don&rsquo;t want a photo? Skip this.</p>
        {entry.images.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {entry.images.map((id, i) => (
              <li key={id} className="relative"><StoredImage id={id} alt={`Your homework, picture ${i + 1}`} className="aspect-square w-full rounded-sm border object-cover" />
                <button type="button" onClick={() => removeImage(id)} aria-label={`Remove picture ${i + 1}`} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-paper"><Icon name="close" className="size-4" /></button></li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="btn btn-quiet btn-small has-focus-visible:outline-3 has-focus-visible:outline-guide"><input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void addImage(f); e.target.value = ""; }} />Add a photo or scan</label>
          <button type="button" className="btn btn-quiet btn-small" aria-expanded={draw} onClick={() => setDraw(!draw)}>{draw ? "Close the canvas" : "Draw it here"}</button>
        </div>
        {error && <p role="alert" className="mt-2 text-red">{error}</p>}
        {draw && <div className="mt-4"><DrawingCanvas compact onUse={addImage} useLabel="Add to homework" /></div>}
        <label className="mt-4 grid max-w-[66ch] gap-1.5"><span>Or a link to your work</span><input className="field" type="url" inputMode="url" placeholder="https://" value={entry.link} onChange={(e) => change({ link: e.target.value })} /></label>

        <div className="mt-8 flex flex-wrap items-center gap-4 border-t pt-5">
          <button type="button" className="btn" disabled={!ready || !rated} onClick={submit}>{entry.submittedAt ? "Hand in again" : "Hand in"}</button>
          <p className="text-soft">{!rated ? "Answer every point of the check first." : entry.submittedAt ? `Handed in on ${new Date(entry.submittedAt).toLocaleDateString()}. You can change it any time.` : "This completes the lesson."}</p>
        </div>
      </div>

      {review && <ReviewCard review={review} slug={slug} />}
    </div>
  );
}

function ReviewCard({ review, slug }: { review: HomeworkReview; slug: string }) {
  return (
    <section className={`mt-6 rounded-md p-5 sm:p-7 ${review.mood === "stern" ? "bg-red-wash" : review.mood === "proud" ? "bg-green-wash" : "bg-guide-wash"}`} role="status">
      <div className="flex items-start gap-4"><TutorFace mood={review.mood} className="size-14" /><div><h3 className="text-2xl">{tutorConfig.name} says</h3><p className="mt-1 max-w-[62ch]">{review.opening}</p></div></div>
      {review.work.length > 0 && (
        <ol className="mt-5 grid max-w-[66ch] list-decimal gap-3 pl-5">
          {review.work.map((w) => <li key={w.check}><strong>{w.check}</strong><br />{w.fix}</li>)}
        </ol>
      )}
      {review.noticed.length > 0 && <div className="mt-5 grid max-w-[66ch] gap-2"><p className="font-semibold">From what you wrote:</p>{review.noticed.map((n) => <p key={n.sign}>{n.sign} {n.fix}</p>)}</div>}
      <p className="mt-5 max-w-[62ch] font-semibold">{review.question}</p>
      <p className="mt-2 max-w-[62ch]">{review.closing}</p>
      <p className="mt-5"><Link className="link" href={`/community/share?lesson=${slug}`}>Want other eyes on it? Share it for feedback</Link></p>
    </section>
  );
}
