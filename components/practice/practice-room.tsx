"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { DrawingCanvas, type CanvasHandle } from "@/components/canvas/drawing-canvas";
import { Icon } from "@/components/ui/icon";
import { deleteDrawing, listDrawings } from "@/lib/canvas/drawings";
import type { SavedDrawing } from "@/lib/canvas/engine";

function Preview({ blob, alt }: { blob: Blob; alt: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URLs can only be made in the browser
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url ? <Image src={url} alt={alt} width={400} height={300} unoptimized className="aspect-4/3 w-full bg-white object-contain" /> : <span className="block aspect-4/3 bg-rule" />;
}

export function PracticeRoom({ drills }: { drills: { id: string; label: string; node: ReactNode }[] }) {
  const [open, setOpen] = useState<{ id?: string; key: number }>({ key: 0 });
  const [saved, setSaved] = useState<SavedDrawing[] | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [drill, setDrill] = useState(drills[0].id);
  const top = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => { listDrawings().then(setSaved, () => setSaved([])); }, []);
  useEffect(refresh, [refresh]);
  const sheet = useRef<CanvasHandle>(null);
  const load = async (id?: string) => {
    if (sheet.current && !(await sheet.current.putAway())) return;
    setOpen((o) => ({ id, key: o.key + 1 })); top.current?.scrollIntoView();
  };

  return (
    <>
      <div ref={top} className="scroll-mt-20"><DrawingCanvas key={open.key} drawingId={open.id} onSaved={refresh} keepDraft ref={sheet} /></div>

      <section className="mt-12" aria-labelledby="saved-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="saved-title" className="text-3xl">Saved drawings</h2>
          <button type="button" className="btn btn-quiet btn-small" onClick={() => load()}><Icon name="plus" className="size-4" />New sheet</button>
        </div>
        {saved?.length === 0 && <p className="mt-3 text-soft">Nothing yet. Press Save above, and your sheet will show up here. It stays on this device.</p>}
        {saved && saved.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-4">
            {saved.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => load(d.id)} className="sheet block w-full overflow-hidden hover:border-guide-ink" aria-label={`Open ${d.name}`}><Preview blob={d.preview} alt="" /></button>
                <div className="mt-1.5 flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate"><span className="font-semibold">{d.name}</span><br /><span className="text-sm text-soft">{new Date(d.updatedAt).toLocaleDateString()}</span></p>
                  {asking === d.id ? (
                    <span className="flex shrink-0 gap-2 text-sm"><button type="button" className="text-red underline" onClick={async () => { await deleteDrawing(d.id); setAsking(null); refresh(); }}>Delete</button><button type="button" className="underline" onClick={() => setAsking(null)}>Keep</button></span>
                  ) : (
                    <button type="button" className="grid size-9 shrink-0 place-items-center rounded-sm hover:bg-guide-wash" aria-label={`Delete ${d.name}`} onClick={() => setAsking(d.id)}><Icon name="trash" className="size-4" /></button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="drills" className="mt-16 border-t pt-10" aria-labelledby="drills-title">
        <h2 id="drills-title" className="text-3xl md:text-4xl">Drills</h2>
        <p className="mt-2 max-w-[60ch] text-lg text-soft">All the exercises from the lessons, whenever you need them. Ten minutes a day beat two hours on Sunday.</p>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choose a drill">
          {drills.map((d) => <button key={d.id} type="button" aria-pressed={drill === d.id} onClick={() => setDrill(d.id)} className="btn btn-quiet btn-small aria-pressed:!border-ink aria-pressed:!bg-ink aria-pressed:!text-paper">{d.label}</button>)}
        </div>
        <div className="max-w-4xl" key={drill}>{drills.find((d) => d.id === drill)?.node}</div>
      </section>
    </>
  );
}
