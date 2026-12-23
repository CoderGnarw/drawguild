"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Pt } from "@/lib/canvas/stroke-analysis";

export const pathFrom = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");

/**
 * A sheet that records one stroke at a time with mouse, finger or pen and hands
 * the finished stroke to its owner.
 */
export function StrokeBoard({
  w, h, label, children, onStart, onStroke, className = "",
}: {
  w: number; h: number; label: string; children?: ReactNode; onStart?: () => void; onStroke: (points: Pt[]) => void; className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const points = useRef<Pt[]>([]);
  const [live, setLive] = useState("");

  const at = (e: { clientX: number; clientY: number }): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h };
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    svg.current!.setPointerCapture(e.pointerId);
    points.current = [at(e)];
    setLive(pathFrom(points.current));
    onStart?.();
  };
  const move = (e: PointerEvent) => {
    if (!points.current.length) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    points.current.push(...(events.length ? events : [e.nativeEvent]).map(at));
    setLive(pathFrom(points.current));
  };
  const up = () => {
    if (!points.current.length) return;
    const stroke = points.current;
    points.current = [];
    setLive("");
    onStroke(stroke);
  };

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${w} ${h}`}
      className={`dia cursor-crosshair touch-none select-none ${className}`}
      role="img"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { points.current = []; setLive(""); }}
    >
      {children}
      {live && <path d={live} className="ink" style={{ strokeWidth: 3 }} />}
    </svg>
  );
}

/** The verdict under a drill. Announced to screen readers. */
export function Verdict({ tone, children, score }: { tone: "none" | "bad" | "ok" | "good"; children: ReactNode; score?: number }) {
  const color = { none: "text-soft", bad: "text-red", ok: "text-ink", good: "text-green" }[tone];
  return (
    <div className="flex min-h-14 items-start justify-between gap-4" role="status">
      <p className={`max-w-[58ch] font-medium ${color}`}>{children}</p>
      {score !== undefined && (
        <p className={`shrink-0 font-display text-3xl leading-none ${color}`} aria-label={`${score} out of 100`}>{score}</p>
      )}
    </div>
  );
}

export function DrillFrame({ title, instruction, children, footer }: { title: string; instruction: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="not-prose sheet my-7 overflow-hidden" aria-label={title}>
      <div className="px-4 pt-4 sm:px-6 sm:pt-5">
        <h3 className="text-2xl">{title}</h3>
        <p className="mt-1 max-w-[62ch] text-soft">{instruction}</p>
      </div>
      <div className="my-3 px-2 sm:px-6">{children}</div>
      {footer && <div className="border-t px-4 py-3 sm:px-6">{footer}</div>}
    </section>
  );
}

export function Slider({ label, value, min, max, step = 1, unit = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="grid min-w-40 flex-1 gap-1 text-[0.95rem]">
      <span className="flex justify-between gap-2"><span>{label}</span><span className="text-soft tabular-nums">{value}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}
