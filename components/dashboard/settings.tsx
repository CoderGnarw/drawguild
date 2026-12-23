"use client";

import Link from "next/link";
import { useState } from "react";
import { tutor } from "@/lib/config/site";
import { updateSettings } from "@/lib/progress/actions";
import { eraseEverything, exportSnapshot, importSnapshot, updateProgress, useProgress } from "@/lib/progress/store";
import { fileSync } from "@/lib/storage/file-sync";

export function Settings() {
  const { progress } = useProgress();
  const [note, setNote] = useState("");
  const [sure, setSure] = useState(false);

  const restore = async () => {
    const raw = await fileSync.pull();
    if (raw === null) return;
    setNote(importSnapshot(raw) ? "Your progress is back." : "This isn’t a backup file from here. Nothing was changed.");
  };

  return (
    <section id="settings" className="mt-16 border-t pt-8" aria-labelledby="settings-title">
      <h2 id="settings-title" className="text-3xl">Settings and your data</h2>
      <p className="mt-2 max-w-[62ch] text-soft">Everything is stored in this browser and nowhere else. If you clear the browser data, it&rsquo;s gone, so save a backup now and then.</p>
      <label className="mt-5 flex w-fit items-center gap-3">
        <input type="checkbox" className="size-5" checked={progress.settings.tutor} onChange={(e) => updateProgress((s) => updateSettings(s, { tutor: e.target.checked }))} />
        Show {tutor.name} in lessons
      </label>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/onboarding" className="btn btn-quiet btn-small">Change my goals</Link>
        <button type="button" className="btn btn-quiet btn-small" onClick={() => fileSync.push(exportSnapshot())}>Save a backup</button>
        <button type="button" className="btn btn-quiet btn-small" onClick={restore}>Load a backup</button>
        {!sure && <button type="button" className="btn btn-quiet btn-small !text-red" onClick={() => setSure(true)}>Delete everything</button>}
      </div>
      <p className="mt-3 text-[0.95rem] text-soft">The backup holds your progress and answers. Drawings and photos are too big for it, so save those one by one.</p>
      {sure && (
        <div className="mt-5 max-w-[62ch] border-l-4 border-red pl-4" role="alert">
          <p className="font-semibold">Delete all progress, homework, photos and saved drawings on this device?</p>
          <p className="mt-1">Nobody can bring them back, not even us.</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className="btn btn-small" onClick={async () => { await eraseEverything(); setSure(false); setNote("Everything is deleted. A clean sheet."); }}>Yes, delete</button>
            <button type="button" className="btn btn-quiet btn-small" onClick={() => setSure(false)}>Keep it</button>
          </div>
        </div>
      )}
      {note && <p className="mt-4 font-medium" role="status">{note}</p>}
    </section>
  );
}
