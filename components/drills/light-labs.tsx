"use client";

import { useState, type PointerEvent } from "react";
import { CylinderD, SphereD } from "@/components/diagrams/shapes";
import { grey, planeValue, shadowOnGround, spherePoints } from "@/lib/geometry/light";
import { pathOf, project, projectBox, projectCircle, type Camera } from "@/lib/geometry/scene";
import { normalize, type Vec3 } from "@/lib/geometry/vec";
import { recordDrill } from "@/lib/progress/actions";
import { updateProgress } from "@/lib/progress/store";
import { DrillFrame, Slider, Verdict } from "./board";

const W = 760, H = 380;

/** One lamp, one form. Drag the lamp and watch the zones move. */
export function LightLab({ form = "ball" }: { form?: "ball" | "box" | "cylinder" }) {
  const [shape, setShape] = useState(form);
  const [side, setSide] = useState(-55);
  const [height, setHeight] = useState(48);
  const [front, setFront] = useState(35);
  const [two, setTwo] = useState(false);

  const cam: Camera = { cx: W / 2, cy: 190, f: 520, eye: [0, 1.9, 0], pitch: 14 };
  // World light: z points away from the viewer, so light from the front is negative z.
  const L = normalize([side / 60, Math.max(height, 8) / 50, -front / 50]);
  const front3: Vec3 = [L[0], L[1], -L[2]];
  const center: Vec3 = [0, 0.75, 5.6];
  const p = project(center, cam), r = (0.75 * cam.f) / 5.6;
  const v = (n: number) => (two ? (n > 0.42 ? 0.93 : 0.22) : n);
  const box = projectBox([1.3, 1.3, 1.3], { at: [0, 0.65, 5.6], yaw: 34 }, cam);
  const rings = [0, 1.4].flatMap((y) => Array.from({ length: 24 }, (_, i): Vec3 => { const t = (i / 24) * Math.PI * 2; return [0.62 * Math.cos(t), y, 5.6 + 0.62 * Math.sin(t)]; }));
  const cast = shadowOnGround(shape === "box" ? box.corners : shape === "ball" ? spherePoints(center, 0.75, L) : rings, L, cam);
  const lamp = { x: W / 2 + side * 3.4, y: 176 - height * 1.6 };

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (!e.buttons) return;
    const b = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H;
    setSide(Math.round(Math.max(-100, Math.min(100, (x - W / 2) / 3.4))));
    setHeight(Math.round(Math.max(8, Math.min(100, (176 - y) / 1.6))));
  };
  const long = height < 28;
  return (
    <DrillFrame
      title="One lamp"
      instruction="Drag the lamp. Find the highlight, the darkest band and the cast shadow, and watch how they move together."
      footer={
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Form">
            {(["ball", "box", "cylinder"] as const).map((s) => <button key={s} type="button" aria-pressed={shape === s} onClick={() => setShape(s)} className="btn btn-quiet btn-small aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">{s === "ball" ? "Ball" : s === "box" ? "Box" : "Cylinder"}</button>)}
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3"><Slider label="Lamp left and right" value={side} min={-100} max={100} onChange={setSide} /><Slider label="Lamp height" value={height} min={8} max={100} onChange={setHeight} /><Slider label="Lamp behind or in front" value={front} min={-60} max={100} onChange={setFront} /></div>
          <label className="flex w-fit items-center gap-2"><input type="checkbox" checked={two} onChange={(e) => setTwo(e.target.checked)} />Squint: only light and shadow</label>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="dia touch-none rounded-sm" role="img" aria-label={`A ${shape} lit from the ${side < 0 ? "left" : "right"}, with its cast shadow.`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag({ ...e, buttons: 1 } as PointerEvent<SVGSVGElement>); }} onPointerMove={drag}>
        <rect width={W} height={H} style={{ fill: grey(v(0.62)) }} /><rect y={150} width={W} height={H - 150} style={{ fill: grey(v(0.8)) }} />
        <path d={pathOf(cast, true)} style={{ fill: grey(two ? 0.22 : 0.26) }} />
        {shape === "ball" && (two ? <SphereD x={p[0]} y={p[1]} r={r} light={front3} base={0.22} steps={[[0.12, 0.93]]} /> : <SphereD x={p[0]} y={p[1]} r={r} light={front3} />)}
        {shape === "box" && box.faces.filter((f) => f.visible).map((f) => <path key={f.id} d={pathOf(f.points, true)} style={{ fill: grey(v(planeValue(f.normal, L))) }} />)}
        {shape === "cylinder" && !two && <CylinderD from={[0, 0, 5.6]} to={[0, 1.4, 5.6]} r={0.62} cam={cam} shade={L} line="cyl" />}
        {shape === "cylinder" && two && <TwoValueCylinder cam={cam} L={L} />}
        <circle cx={lamp.x} cy={lamp.y} r={17} style={{ fill: "#ffe9a3", stroke: "#1a2033", strokeWidth: 2, cursor: "grab" }} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d={`M${lamp.x + 22 * Math.cos((a * Math.PI) / 180)} ${lamp.y + 22 * Math.sin((a * Math.PI) / 180)}l${7 * Math.cos((a * Math.PI) / 180)} ${7 * Math.sin((a * Math.PI) / 180)}`} style={{ stroke: "#1a2033", strokeWidth: 2 }} />)}
      </svg>
      <div className="px-2 pt-2 sm:px-0"><Verdict tone="none">{two ? "This is the picture underneath every good shading: one light shape, one shadow shape." : front < -15 ? "The lamp is behind the form. You mostly see the shadow side, with a rim of light." : long ? "A low lamp throws a long shadow. Think of evening sun." : height > 85 ? "A high lamp: the shadow hides right under the form." : "The highlight and the cast shadow always sit on opposite sides."}</Verdict></div>
    </DrillFrame>
  );
}

function TwoValueCylinder({ cam, L }: { cam: Camera; L: Vec3 }) {
  const N = 60;
  const quad = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, b = ((i + 1.1) / N) * Math.PI * 2, m = (a + b) / 2;
    if (Math.sin(m) > 0.02) return null; // far side
    const at = (t: number, y: number): Vec3 => [0.62 * Math.cos(t), y, 5.6 + 0.62 * Math.sin(t)];
    const val = planeValue([Math.cos(m), 0, Math.sin(m)], L) > 0.42 ? 0.93 : 0.22;
    return <path key={i} d={pathOf([at(a, 0), at(a, 1.4), at(b, 1.4), at(b, 0)].map((q) => project(q, cam)), true)} style={{ fill: grey(val), stroke: grey(val) }} />;
  });
  return <>{quad}<path d={pathOf(projectCircle([0, 1.4, 5.6], [0.62, 0, 0], [0, 0, 0.62], cam), true)} style={{ fill: grey(planeValue([0, 1, 0], L) > 0.42 ? 0.93 : 0.22) }} /></>;
}

/* ---------- Values ---------- */

const ORDERS = [
  [0.55, 0.12, 0.9, 0.34, 0.74, 0.22, 0.45],
  [0.4, 0.82, 0.28, 0.62, 0.15, 0.92, 0.5],
  [0.66, 0.36, 0.58, 0.44, 0.8, 0.3, 0.51],
];

/** Put shuffled greys in order, light to dark, by swapping two at a time. */
export function ValueSort() {
  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState(ORDERS[0]);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const wrong = tiles.map((v, i) => i > 0 && v > tiles[i - 1]);
  const right = !wrong.includes(true);

  const press = (i: number) => {
    if (picked === null) return setPicked(i);
    const next = [...tiles];
    [next[picked], next[i]] = [next[i], next[picked]];
    setTiles(next); setPicked(null); setChecked(false);
  };
  return (
    <DrillFrame
      title="Light to dark"
      instruction="Tap two tiles to swap them. Lightest on the left, darkest on the right. Squint: it helps."
      footer={
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-small" onClick={() => { setChecked(true); if (right) updateProgress((s) => recordDrill(s, "value-sort", 100)); }}>Check</button>
          <button type="button" className="btn btn-quiet btn-small" onClick={() => { const n = round + 1; setRound(n); setTiles(ORDERS[n % ORDERS.length]); setPicked(null); setChecked(false); }}>New tiles</button>
        </div>
      }
    >
      <div className="grid grid-cols-7">
        {tiles.map((v, i) => (
          <button key={v} type="button" onClick={() => press(i)} aria-pressed={picked === i} aria-label={`Tile ${i + 1} of 7${picked === i ? ", picked up" : ""}`}
            className={`relative h-28 transition-transform sm:h-36 ${picked === i ? "z-10 -translate-y-2 outline-3 outline-guide" : ""}`} style={{ background: grey(v) }}>
            {checked && wrong[i] && <span className="absolute inset-x-0 -bottom-1 h-1.5 bg-red" />}
          </button>
        ))}
      </div>
      <div className="px-2 pt-3 sm:px-0"><Verdict tone={!checked ? "none" : right ? "good" : "bad"}>{!checked ? "Compare neighbors only. Is this one darker than the one before it?" : right ? "Correct. Seven clean steps, and your eye found them." : "Not quite. The red marks sit under tiles that are lighter than their left neighbor."}</Verdict></div>
    </DrillFrame>
  );
}

const TARGETS = [{ bg: 0.95, v: 0.55 }, { bg: 0.08, v: 0.42 }, { bg: 0.95, v: 0.3 }, { bg: 0.08, v: 0.68 }, { bg: 0.5, v: 0.6 }];

/** Match a grey across two different backgrounds: the eye gets fooled here. */
export function ValueMatch() {
  const [n, setN] = useState(0);
  const [guess, setGuess] = useState(50);
  const [checked, setChecked] = useState(false);
  const t = TARGETS[n % TARGETS.length];
  const off = Math.round(guess - t.v * 100);
  const score = Math.max(0, 100 - Math.abs(off) * 4);
  return (
    <DrillFrame
      title="Match the grey"
      instruction="Make the right square the same grey as the left one. The background is trying to fool you."
      footer={
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <Slider label="Your grey" value={guess} min={0} max={100} onChange={(v) => { setGuess(v); setChecked(false); }} />
          <div className="flex gap-3"><button type="button" className="btn btn-small" onClick={() => { setChecked(true); updateProgress((s) => recordDrill(s, "value-match", score)); }}>Check</button><button type="button" className="btn btn-quiet btn-small" onClick={() => { setN((x) => x + 1); setGuess(50); setChecked(false); }}>Next grey</button></div>
        </div>
      }
    >
      <div className="grid h-52 grid-cols-2">
        <div className="grid place-items-center" style={{ background: grey(t.bg) }}><div className="size-24" style={{ background: grey(t.v) }} /></div>
        <div className="grid place-items-center" style={{ background: grey(1 - t.bg) }}><div className="size-24" style={{ background: grey(guess / 100) }} /></div>
      </div>
      <div className="px-2 pt-3 sm:px-0"><Verdict tone={!checked ? "none" : Math.abs(off) <= 5 ? "good" : "bad"} score={checked ? score : undefined}>{!checked ? "Look back and forth quickly. Squint until the edges blur." : Math.abs(off) <= 5 ? "Dead on, despite the background. Painters train for years to see that." : off > 0 ? `Too light by ${off}. A dark surround makes a grey look lighter than it is.` : `Too dark by ${-off}. A light surround makes a grey look darker than it is.`}</Verdict></div>
    </DrillFrame>
  );
}
