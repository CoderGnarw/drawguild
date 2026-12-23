"use client";

import { useState, type PointerEvent, type RefObject } from "react";
import { useRef } from "react";
import { pathOf, projectBox, vanishingPoint, place } from "@/lib/geometry/scene";
import { intersect, type Vec2, type Vec3 } from "@/lib/geometry/vec";
import { DrillFrame, Slider, Verdict } from "./board";

const W = 760, H = 380;

/** Drag anywhere to turn the box. The lines show where each set of edges goes. */
export function BoxLab() {
  const [yaw, setYaw] = useState(35);
  const [pitch, setPitch] = useState(22);
  const [near, setNear] = useState(40);
  const [lines, setLines] = useState(true);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const z = 9 - near * 0.065;
  const cam = { cx: W / 2, cy: H / 2, f: 150 + (z - 2.5) * 58 };
  const at = { at: [0, 0, z] as Vec3, yaw, pitch };
  const b = projectBox([1.7, 1.7, 1.7], at, cam);
  const axes: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const vps = axes.map((a) => vanishingPoint(place(a, { ...at, at: [0, 0, 0] }), cam));
  const cls = ["guide", "red", "thin"];
  const faces = b.faces.filter((f) => f.visible).length;

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const k = W / e.currentTarget.getBoundingClientRect().width;
    setYaw(Math.round(clampAngle(drag.current.yaw - (e.clientX - drag.current.x) * 0.35 * k)));
    setPitch(Math.round(Math.max(-80, Math.min(80, drag.current.pitch + (e.clientY - drag.current.y) * 0.3 * k))));
  };

  return (
    <DrillFrame
      title="Turn the box"
      instruction="Drag the box, or use the sliders. Watch the three sets of edges: each set always runs toward its own point."
      footer={
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <Slider label="Turn" value={yaw} min={-90} max={90} unit="°" onChange={setYaw} />
            <Slider label="Tip" value={pitch} min={-80} max={80} unit="°" onChange={setPitch} />
            <Slider label="How close you stand" value={near} min={0} max={100} onChange={setNear} />
          </div>
          <label className="flex w-fit items-center gap-2"><input type="checkbox" checked={lines} onChange={(e) => setLines(e.target.checked)} />Show where the edges go</label>
        </div>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`} className="dia cursor-grab touch-none active:cursor-grabbing" role="img"
        aria-label={`A box turned ${yaw} degrees and tipped ${pitch} degrees. ${faces} sides are visible.`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, yaw, pitch }; }}
        onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}
      >
        {lines && b.edges.map((e, i) => { const v = vps[e.axis]; return v && <path key={i} d={pathOf([e.a, v])} className={cls[e.axis]} style={{ strokeWidth: 1.2, opacity: 0.75 }} />; })}
        {b.faces.filter((f) => f.visible).map((f) => <path key={f.id} d={pathOf(f.points, true)} className="face" style={{ fillOpacity: 0.9 }} />)}
        {b.edges.filter((e) => !e.visible).map((e, i) => <path key={i} d={pathOf([e.a, e.b])} className="hidden-line" />)}
        {b.edges.filter((e) => e.visible).map((e, i) => <path key={i} d={pathOf([e.a, e.b])} className="ink" style={{ strokeWidth: 3 }} />)}
      </svg>
      <div className="px-2 sm:px-0">
        <Verdict tone="none">
          {faces === 1 ? "One side only: this could be a square on paper. Nothing tells you it is a box."
            : faces === 2 ? "Two sides. Readable, but flat. Turn it until a third side shows."
            : near > 75 ? "You are very close now. The edges rush together, and it starts to look distorted."
            : near < 12 ? "Far away, the edges are nearly parallel. They still come together, just very slowly."
            : "Three sides, a clear Y in the nearest corner. This is the view you want to practice."}
        </Verdict>
      </div>
    </DrillFrame>
  );
}
const clampAngle = (a: number) => Math.max(-90, Math.min(90, a));

/* ---------- Fix the drawing ---------- */

/** Pull one wrong corner to where it belongs. The answer is computed, not guessed. */
const PUZZLES: { yaw: number; pitch: number; z: number; start: Vec2 }[] = [
  { yaw: 40, pitch: 26, z: 5, start: [60, -46] },
  { yaw: -28, pitch: 30, z: 4.4, start: [-52, -38] },
  { yaw: 52, pitch: 20, z: 4.8, start: [-36, 44] },
];

export function FixTheBox() {
  const [n, setN] = useState(0);
  const [offset, setOffset] = useState<Vec2>(PUZZLES[0].start);
  const [checked, setChecked] = useState(false);
  const svg: RefObject<SVGSVGElement | null> = useRef(null);
  const held = useRef(false);

  const p = PUZZLES[n % PUZZLES.length];
  const cam = { cx: 380, cy: 190, f: 470 };
  const b = projectBox([1.9, 1.5, 1.9], { at: [0, 0, p.z], yaw: p.yaw, pitch: p.pitch }, cam);
  // The far corner of the top side: the one most people get wrong.
  const top = b.faces.find((f) => f.id === "top")!.points;
  const far = [2, 6, 7, 3].reduce((m, i) => (b.corners[i][2] > b.corners[m][2] ? i : m), 2);
  const right = b.points[far];
  const mine: Vec2 = [right[0] + offset[0], right[1] + offset[1]];
  const miss = Math.hypot(...offset);
  const solved = checked && miss < 16;

  const drawn = b.edges.filter((e) => e.visible).map((e) => ({ ...e, a: e.a === right ? mine : e.a, b: e.b === right ? mine : e.b }));
  const moveTo = (e: PointerEvent) => {
    if (!held.current || !svg.current) return;
    const r = svg.current.getBoundingClientRect();
    setOffset([((e.clientX - r.left) / r.width) * 760 - right[0], ((e.clientY - r.top) / r.height) * 380 - right[1]]);
    setChecked(false);
  };
  const order = [2, 6, 7, 3].indexOf(far);
  const beforeC = top[(order + 3) % 4], afterC = top[(order + 1) % 4], opposite = top[(order + 2) % 4];
  const vpA = intersect(beforeC, opposite, b.points[[2, 6, 7, 3][(order + 1) % 4]], right);

  return (
    <DrillFrame
      title="Fix the drawing"
      instruction="One corner of this box is wrong. Drag the blue corner until both far edges come together with the edges in front of them. Then check."
      footer={
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-small" onClick={() => setChecked(true)}>Check my corner</button>
          <button type="button" className="btn btn-quiet btn-small" onClick={() => { const m = n + 1; setN(m); setOffset(PUZZLES[m % PUZZLES.length].start); setChecked(false); }}>Another box</button>
        </div>
      }
    >
      <svg ref={svg} viewBox="0 0 760 380" className="dia touch-none" role="img" aria-label="A box with one misplaced corner that can be moved." onPointerMove={moveTo} onPointerUp={() => (held.current = false)} onPointerCancel={() => (held.current = false)}>
        {checked && vpA && [[beforeC, opposite], [afterC, opposite]].map(([u, v], i) => <path key={i} d={pathOf([v, u])} className="guide" />)}
        {checked && <><path d={pathOf([beforeC, right, afterC])} className="hidden-line" /></>}
        {drawn.map((e, i) => <path key={i} d={pathOf([e.a, e.b])} className={solved ? "ink" : e.a === mine || e.b === mine ? "red" : "ink"} style={{ strokeWidth: 3 }} />)}
        <circle
          cx={mine[0]} cy={mine[1]} r={15} className="wash" style={{ stroke: "var(--color-guide-ink)", strokeWidth: 3, cursor: "grab" }}
          tabIndex={0} role="slider" aria-label="Corner position. Use the arrow keys." aria-valuetext={`${Math.round(offset[0])}, ${Math.round(offset[1])}`} aria-valuenow={Math.round(miss)}
          onPointerDown={(e) => { held.current = true; svg.current?.setPointerCapture(e.pointerId); }}
          onKeyDown={(e) => {
            const d = ({ ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] } as Record<string, Vec2>)[e.key];
            if (!d) return;
            e.preventDefault();
            setOffset((o) => [o[0] + d[0], o[1] + d[1]]);
            setChecked(false);
          }}
        />
      </svg>
      <div className="px-2 sm:px-0">
        <Verdict tone={!checked ? "none" : solved ? "good" : "bad"}>
          {!checked ? "Look at pairs. The far edge and the near edge of the top should slowly close in on each other."
            : solved ? "That holds. Far edges converge with the near ones, and the top lies flat."
            : miss < 45 ? "Close. The dashed lines show where the edges should run. Move the corner onto their crossing."
            : "Not yet. Compare the dashed lines with yours: your far edges open up instead of closing in."}
        </Verdict>
      </div>
    </DrillFrame>
  );
}
