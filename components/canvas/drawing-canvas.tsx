"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { deleteDraft, downloadBlob, getDraft, getDrawing, saveDraft, saveDrawing } from "@/lib/canvas/drawings";
import { DrawingEngine, emptyState, MAX_LAYERS, type Brush, type BrushId } from "@/lib/canvas/engine";
import { GUIDES, guideShapes, type GuideId } from "@/lib/canvas/guides";

const BRUSHES: { id: BrushId; label: string; size: number }[] = [
  { id: "pencil", label: "Pencil", size: 7 },
  { id: "ink", label: "Ink pen", size: 5 },
  { id: "soft", label: "Soft shading", size: 90 },
  { id: "eraser", label: "Eraser", size: 40 },
];
const COLORS = [
  ["#1a2033", "Ink"], ["#5aaed6", "Construction blue"], ["#bd3127", "Correction red"],
  ["#404040", "Dark grey"], ["#808080", "Middle grey"], ["#bfbfbf", "Light grey"], ["#ffffff", "White"],
] as const;

export interface DrawingCanvasProps {
  /** Exercise sheet under the drawing. Never part of the export. */
  guide?: GuideId;
  /** Hides saving and layer controls behind a button. Used inside lessons. */
  compact?: boolean;
  /** Opens a saved drawing. */
  drawingId?: string;
  onSaved?: (id: string) => void;
  /** Adds a button that hands the finished PNG to the page. */
  onUse?: (png: Blob) => void;
  useLabel?: string;
  /** Keeps the unsaved sheet on this device and brings it back on the next visit. */
  keepDraft?: boolean;
  ref?: Ref<CanvasHandle>;
}

export interface CanvasHandle {
  /** Asks before unsaved work is thrown away. False means: stay here. */
  putAway: () => Promise<boolean>;
}

/** The whole canvas in one component. Drop it in anywhere. */
export function DrawingCanvas({ guide: firstGuide = "none", compact = false, drawingId, onSaved, onUse, useLabel, keepDraft = false, ref }: DrawingCanvasProps) {
  const [engine] = useState(() => new DrawingEngine());
  const state = useSyncExternalStore(engine.subscribe, engine.getState, () => emptyState);
  const canvas = useRef<HTMLCanvasElement>(null);
  const penSeen = useRef(false);
  const kept = useRef(0);
  const drawing = useRef<number | null>(null);

  const [tool, setTool] = useState<BrushId>("pencil");
  const [sizes, setSizes] = useState<Record<BrushId, number>>(() => Object.fromEntries(BRUSHES.map((b) => [b.id, b.size])) as Record<BrushId, number>);
  const [opacity, setOpacity] = useState(100);
  const [color, setColor] = useState<string>(COLORS[0][0]);
  const [guide, setGuide] = useState<GuideId>(firstGuide);
  const [layersOpen, setLayersOpen] = useState(!compact);
  const [id, setId] = useState(drawingId);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  const setSize = (v: number) => setSizes((s) => ({ ...s, [tool]: v }));
  const size = sizes[tool];

  useEffect(() => engine.attach(canvas.current!), [engine]);
  useEffect(() => {
    if (!drawingId) {
      if (!keepDraft) return;
      let live = true;
      getDraft().then(async (d) => {
        if (!d || !live || engine.getState().dirty) return;
        await engine.load(d, true);
        kept.current = engine.version;
        setId(d.id || undefined); setName(d.name); setNote("Your unsaved sheet from last time.");
      }, () => {});
      return () => { live = false; };
    }
    let live = true;
    getDrawing(drawingId).then(async (d) => {
      if (!d || !live) return;
      await engine.load(d);
      setName(d.name);
    });
    return () => { live = false; };
  }, [drawingId, engine, keepDraft]);

  // The draft follows a moment after the last stroke, and at once when the page goes away.
  const labels = useRef({ id, name });
  useEffect(() => { labels.current = { id, name }; }, [id, name]);
  const keep = useCallback(() => {
    if (!keepDraft || !engine.getState().dirty || kept.current === engine.version) return;
    const version = engine.version;
    engine.copy(labels.current.id ?? "", labels.current.name)
      .then(async (d) => { if (engine.getState().dirty) { await saveDraft(d); kept.current = version; } })
      .catch((e) => console.error("The draft could not be kept.", e));
  }, [engine, keepDraft]);
  useEffect(() => {
    const timer = setTimeout(keep, 400);
    return () => clearTimeout(timer);
  }, [keep, state]);
  useEffect(() => {
    if (!keepDraft) return;
    const hidden = () => { if (document.visibilityState === "hidden") keep(); };
    // Only asks in the split second in which the draft is not written yet.
    const leaving = (e: BeforeUnloadEvent) => { if (engine.getState().dirty && kept.current !== engine.version) e.preventDefault(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("beforeunload", leaving);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("beforeunload", leaving);
      keep();
    };
  }, [engine, keep, keepDraft]);

  const putAway = async () => {
    if (engine.getState().dirty && !window.confirm("Put this sheet away? What is on it has not been saved.")) return false;
    engine.markSaved();
    if (keepDraft) await deleteDraft().catch(() => {});
    return true;
  };
  useImperativeHandle(ref, () => ({ putAway }));

  const shapes = useMemo(() => guideShapes(guide, state.width, state.height), [guide, state.width, state.height]);

  const sample = (e: { clientX: number; clientY: number; pressure: number; pointerType: string }) => {
    const r = canvas.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * state.width,
      y: ((e.clientY - r.top) / r.height) * state.height,
      pressure: e.pointerType === "pen" ? e.pressure : 0.75,
    };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "pen") penSeen.current = true;
    // Once a pen is in use, a resting palm must not draw.
    if ((e.pointerType === "touch" && penSeen.current) || drawing.current !== null || e.button > 0) return;
    e.preventDefault();
    // preventDefault also stops the browser from moving the focus here, and the shortcuts need it.
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const brush: Brush = { id: tool, size, opacity: opacity / 100, color };
    if (engine.start(sample(e), brush)) { drawing.current = e.pointerId; setNote(""); }
    else setNote("This layer is hidden. Show it, or pick another one.");
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (drawing.current !== e.pointerId) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    (events.length ? events : [e.nativeEvent]).forEach((x) => engine.move(sample(x)));
  };
  const finish = (e: PointerEvent<HTMLCanvasElement>, keep: boolean) => {
    if (drawing.current !== e.pointerId) return;
    drawing.current = null;
    if (keep) engine.end();
    else engine.cancel();
  };

  const save = async () => {
    const key = id ?? `${Date.now()}`;
    setNote("Saving …");
    const title = name.trim() || `Drawing, ${new Date().toLocaleDateString(undefined, { day: "numeric", month: "long" })}`;
    try {
      const version = engine.version;
      await saveDrawing(await engine.copy(key, title));
      engine.markSaved(version);
      if (keepDraft && !engine.getState().dirty) await deleteDraft();
      setId(key); setName(title); setNote("Saved on this device.");
      onSaved?.(key);
    } catch {
      setNote("Saving did not work. Your browser may be out of space. Export a PNG instead.");
    }
  };
  const keys = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement;
    if (el.tagName === "SELECT" || (el.tagName === "INPUT" && (el as HTMLInputElement).type === "text")) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); if (e.shiftKey) engine.redo(); else engine.undo(); }
    else if ((e.ctrlKey || e.metaKey) && k === "y") { e.preventDefault(); engine.redo(); }
    else if (e.ctrlKey || e.metaKey || e.altKey) return;
    else if (k === "e") setTool("eraser");
    else if (k === "p") setTool("pencil");
    else if (k === "i") setTool("ink");
    else if (k === "s") setTool("soft");
    else if (k === "[") setSize(Math.max(1, Math.round(size * 0.85)));
    else if (k === "]") setSize(Math.min(200, Math.ceil(size * 1.18)));
  };
  const newSheet = async (w: number, h: number) => {
    if (!(await putAway())) return;
    engine.reset(w, h);
    setId(undefined); setName(""); setNote("");
  };

  return (
    <div className="not-prose sheet overflow-hidden" onKeyDown={keys}>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-b p-2" role="toolbar" aria-label="Drawing tools">
        {BRUSHES.map((b) => (
          <button key={b.id} type="button" aria-pressed={tool === b.id} onClick={() => setTool(b.id)} className="h-10 rounded-sm px-2 text-[0.95rem] sm:px-3 hover:bg-guide-wash aria-pressed:bg-ink aria-pressed:text-paper">
            {b.label}
          </button>
        ))}
        <Gap />
        <Tool icon="undo" label="Undo" onClick={() => engine.undo()} disabled={!state.canUndo} />
        <Tool icon="redo" label="Redo" onClick={() => engine.redo()} disabled={!state.canRedo} />
        <Tool icon="trash" label="Clear this layer" onClick={() => engine.clearLayer()} />
        <Gap />
        <button type="button" aria-expanded={layersOpen} onClick={() => setLayersOpen(!layersOpen)} className="flex h-10 items-center gap-2 rounded-sm px-3 text-[0.95rem] hover:bg-guide-wash aria-expanded:bg-guide-wash"><Icon name="layers" />Layers</button>
        <div className="ml-auto flex items-center gap-1">
          <Tool icon="download" label="Export as PNG" onClick={async () => downloadBlob(await engine.toPng(), `${name.trim() || "drawing"}.png`)} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-3 py-2 text-[0.95rem]">
        <Range label="Size" value={size} min={1} max={200} onChange={setSize} />
        <Range label="Opacity" value={opacity} min={5} max={100} unit="%" onChange={setOpacity} />
        <div className="flex items-center gap-1" role="group" aria-label="Color">
          {COLORS.map(([c, label]) => (
            <button key={c} type="button" aria-label={label} title={label} aria-pressed={color === c} onClick={() => { setColor(c); if (tool === "eraser") setTool("pencil"); }}
              className="size-7 rounded-full border border-rule aria-pressed:outline-3 aria-pressed:outline-offset-1 aria-pressed:outline-guide-ink" style={{ background: c }} />
          ))}
          <label className="ml-1 flex items-center gap-1.5"><span className="sr-only">Any color</span><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-9 rounded-sm bg-transparent" /></label>
        </div>
        <label className="flex items-center gap-2">
          <span>Sheet</span>
          <select className="field !min-h-9 !w-auto !py-1" value={guide} onChange={(e) => setGuide(e.target.value as GuideId)}>
            {Object.entries(GUIDES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      <div className={layersOpen ? "lg:grid lg:grid-cols-[1fr_16rem]" : ""}>
        <div className="grid place-items-center bg-rule/50 p-2">
          <div className="relative w-full bg-white" style={{ aspectRatio: `${state.width} / ${state.height}`, maxWidth: `calc(78vh * ${state.width / state.height})` }}>
            <canvas
              ref={canvas} width={1600} height={1200} tabIndex={0}
              className="absolute inset-0 size-full cursor-crosshair touch-none select-none"
              aria-label="Drawing canvas. Draw with a mouse, finger or pen."
              onPointerDown={down} onPointerMove={move} onPointerUp={(e) => finish(e, true)} onPointerCancel={(e) => finish(e, false)}
              onContextMenu={(e) => e.preventDefault()}
            />
            <svg viewBox={`0 0 ${state.width} ${state.height}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
              {shapes.map((s, i) => <path key={i} d={s.d} fill={s.dot ? "#5aaed6" : "none"} stroke="#5aaed6" strokeOpacity={0.7} strokeWidth={2.2} strokeDasharray={s.dashed ? "10 10" : undefined} />)}
            </svg>
          </div>
        </div>

        {layersOpen && (
          <div className="border-t p-3 lg:border-t-0 lg:border-l">
            <div className="flex items-center justify-between">
              <h3 className="text-xl">Layers</h3>
              <Tool icon="plus" label="Add a layer" onClick={() => engine.addLayer()} disabled={state.layers.length >= MAX_LAYERS} />
            </div>
            <ul className="mt-2 grid gap-1">
              {state.layers.map((l, i) => {
                const on = l.id === state.active;
                return (
                  <li key={l.id} className={`rounded-sm border ${on ? "border-guide-ink bg-guide-wash" : "border-transparent"}`}>
                    <div className="flex items-center">
                      <Tool icon={l.visible ? "eye" : "eyeOff"} label={l.visible ? `Hide ${l.name}` : `Show ${l.name}`} onClick={() => engine.updateLayer(l.id, { visible: !l.visible })} />
                      <button type="button" aria-pressed={on} className={`min-w-0 grow truncate py-2 text-left ${on ? "font-semibold" : ""} ${l.visible ? "" : "text-soft"}`} onClick={() => engine.select(l.id)}>{l.name}</button>
                    </div>
                    {on && (
                      <div className="flex items-center gap-1 pr-1 pb-1 pl-3">
                        <Range label="Opacity" hide value={Math.round(l.opacity * 100)} min={0} max={100} unit="%" onChange={(v) => engine.updateLayer(l.id, { opacity: v / 100 })} />
                        <Tool icon="up" small label="Move up" onClick={() => engine.moveLayer(l.id, -1)} disabled={i === 0} />
                        <Tool icon="down" small label="Move down" onClick={() => engine.moveLayer(l.id, 1)} disabled={i === state.layers.length - 1} />
                        <Tool icon="trash" small label={`Delete ${l.name}`} onClick={() => engine.removeLayer(l.id)} disabled={state.layers.length < 2} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-sm text-soft">Sketch in blue on the lower layer, set it to 30%, and draw clean lines above it.</p>
            {!compact && (
              <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-4">
                <button type="button" className="btn btn-quiet btn-small" onClick={() => newSheet(1600, 1200)}>New, wide</button>
                <button type="button" className="btn btn-quiet btn-small" onClick={() => newSheet(1200, 1600)}>New, tall</button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t p-3">
        <input type="text" className="field !w-auto min-w-0 grow sm:max-w-72" placeholder="Name this drawing" aria-label="Name of the drawing" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="button" className="btn btn-small btn-quiet" onClick={save}><Icon name="save" />Save</button>
        {onUse && <button type="button" className="btn btn-small" onClick={async () => onUse(await engine.toPng())}>{useLabel ?? "Use this drawing"}</button>}
        <p role="status" className="text-[0.95rem] text-soft">{note || (state.dirty ? "Not saved yet" : "")}</p>
      </div>
    </div>
  );
}

const Gap = () => <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-rule sm:block" />;

function Tool({ icon, label, onClick, disabled, small }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; small?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={`grid shrink-0 place-items-center rounded-sm hover:bg-guide-wash disabled:opacity-35 ${small ? "size-8" : "size-10"}`}>
      <Icon name={icon} className={small ? "size-4" : "size-5"} />
    </button>
  );
}

function Range({ label, value, min, max, unit = "", hide, onChange }: { label: ReactNode; value: number; min: number; max: number; unit?: string; hide?: boolean; onChange: (v: number) => void }) {
  return (
    <label className={`flex items-center gap-2 ${hide ? "min-w-0 grow" : ""}`}>
      <span className={hide ? "sr-only" : ""}>{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className={hide ? "w-full min-w-0" : "w-28"} />
      <span className="w-10 text-soft tabular-nums">{value}{unit}</span>
    </label>
  );
}
