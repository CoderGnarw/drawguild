"use client";

import { useRef, useState, type PointerEvent } from "react";
import { pathOf, place, project, projectBox, vanishingPoint, type Camera } from "@/lib/geometry/scene";
import type { Vec2, Vec3 } from "@/lib/geometry/vec";
import { BoxD, CylinderD, Sausage } from "@/components/diagrams/shapes";
import { DrillFrame, Slider, Verdict } from "./board";

const W = 760, H = 400;

/** One, two or three vanishing points: move the horizon and see what changes. */
export function PerspectiveLab({ points = 2 }: { points?: 1 | 2 | 3 }) {
  const [eye, setEye] = useState(points === 1 ? 0.4 : 1.2);
  const [turn, setTurn] = useState(38);
  const [tilt, setTilt] = useState(24);
  const [guides, setGuides] = useState(true);
  const drag = useRef<number | null>(null);

  const pitch = points === 3 ? tilt : 0;
  const yaw = points === 1 ? 0 : turn;
  const cam: Camera = { cx: W / 2, cy: points === 3 ? 170 : 170 + eye * 40, f: points === 3 ? 330 : 300, eye: points === 3 ? [0, tilt > 0 ? 2.4 : -0.4, 0] : [0, eye, 0], pitch };
  const boxes: { size: Vec3; at: Vec3 }[] =
    points === 1
      ? [{ size: [1.2, 1.2, 1.6], at: [-2.1, 0, 5] }, { size: [1.2, 1.2, 1.6], at: [0, 0, 6.4] }, { size: [1.2, 1.9, 1.6], at: [2.1, 0.35, 5] }]
      : points === 2
        ? [{ size: [1.5, 1.5, 1.5], at: [0, 0, 4.6] }]
        : [{ size: [1.3, 2.2, 1.3], at: [0, tilt > 0 ? 0 : 1, 4.6] }];

  const dirs: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const vps = dirs.map((d) => vanishingPoint(place(d, { at: [0, 0, 0], yaw }), cam));
  const horizon = cam.cy - Math.tan((pitch * Math.PI) / 180) * cam.f;
  const cls = ["guide", "red", "guide"];

  const say =
    points === 1
      ? eye > 1.1 ? "Your eye is above the boxes: you look down on their tops." : eye < -0.55 ? "Your eye is below them: you see the undersides." : "The horizon cuts through the boxes: their tops and undersides disappear."
      : points === 2
        ? turn < 12 || turn > 78 ? "Almost face on. One point moves far away, off the paper. That is normal." : "Two points on one horizon. The uprights stay perfectly vertical."
        : Math.abs(tilt) < 6 ? "You look straight ahead, so the uprights are parallel. That is two-point perspective again." : tilt > 0 ? "You look down. The uprights now run together too, far below." : "You look up. The uprights meet high above, as with a tall building.";

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const r = e.currentTarget.getBoundingClientRect();
    const dy = ((e.clientY - drag.current) / r.height) * H;
    drag.current = e.clientY;
    if (points !== 3) setEye((v) => Math.round(Math.max(-1.5, Math.min(2.6, v - dy / 90)) * 100) / 100);
  };

  return (
    <DrillFrame
      title={["", "One vanishing point", "Two vanishing points", "Three vanishing points"][points]}
      instruction={points === 3 ? "Tilt your head up and down with the slider and watch what the uprights do." : "Drag the picture up and down to raise or lower your eye. The horizon goes with it."}
      footer={
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {points === 3 ? <Slider label="Look up or down" value={tilt} min={-28} max={34} unit="°" onChange={setTilt} /> : <Slider label="Eye height" value={eye} min={-1.5} max={2.6} step={0.05} onChange={setEye} />}
            {points > 1 && <Slider label="Turn the box" value={turn} min={5} max={85} unit="°" onChange={setTurn} />}
          </div>
          <label className="flex w-fit items-center gap-2"><input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} />Show lines to the vanishing points</label>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className={`dia ${points === 3 ? "" : "cursor-ns-resize touch-none"}`} role="img" aria-label={`${say} Horizon and vanishing points are drawn in.`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = e.clientY; }} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
        <path d={`M0 ${horizon}H${W}`} className="guide" style={{ strokeWidth: 2.5 }} />
        {horizon > 16 && horizon < H && <text x={10} y={horizon - 8} className="note" style={{ fontSize: 14 }}>horizon</text>}
        {guides && boxes.map((o, bi) => projectBox(o.size, { at: o.at, yaw }, cam).edges.filter((e) => e.visible).map((e, i) => { const v = vps[e.axis]; return v && Math.abs(v[1]) < 4000 && <path key={`${bi}-${i}`} d={pathOf([e.a, v])} className={cls[e.axis]} style={{ strokeWidth: 1.2 }} />; }))}
        {boxes.map((o, i) => <BoxD key={i} size={o.size} place={{ at: o.at, yaw }} cam={cam} />)}
        {guides && vps.map((v, i) => v && Math.abs(v[0] - W / 2) < W && Math.abs(v[1]) < 900 && <circle key={i} cx={v[0]} cy={v[1]} r={7} className="dot-red" />)}
      </svg>
      <div className="px-2 sm:px-0"><Verdict tone="none">{say}</Verdict></div>
    </DrillFrame>
  );
}

/** A cylinder, its center line, and the ellipses that have to agree with it. */
export function CylinderLab() {
  const [turn, setTurn] = useState(48);
  const [tip, setTip] = useState(18);
  const [box, setBox] = useState(false);
  const o = { at: [0, 0, 6] as Vec3, yaw: turn, pitch: tip };
  const cam: Camera = { cx: W / 2, cy: H / 2 - 20, f: 560 };
  const a = place([-1.1, 0, 0], o), b = place([1.1, 0, 0], o);
  const open = Math.abs(turn);
  return (
    <DrillFrame
      title="Turn the cylinder"
      instruction="The red line is the center line. Whatever you do, the narrow direction of both ellipses stays on it."
      footer={
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-x-8 gap-y-3"><Slider label="Turn" value={turn} min={-85} max={85} unit="°" onChange={setTurn} /><Slider label="Tip" value={tip} min={-60} max={60} unit="°" onChange={setTip} /></div>
          <label className="flex w-fit items-center gap-2"><input type="checkbox" checked={box} onChange={(e) => setBox(e.target.checked)} />Show the box it fits in</label>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} 360`} className="dia" role="img" aria-label={`A cylinder turned ${turn} degrees with its center line.`}>
        {box && <BoxD size={[2.2, 1.4, 1.4]} place={o} cam={cam} hidden line="guide" />}
        <CylinderD from={a} to={b} r={0.7} cam={cam} hidden axis />
      </svg>
      <div className="px-2 sm:px-0"><Verdict tone="none">{open < 15 ? "From the side the ellipses are thin slivers." : open > 65 ? "It points at you: the ellipses are almost circles, and the body is short. That is foreshortening." : "The far ellipse is always a little rounder than the near one. Look closely and compare the two."}</Verdict></div>
    </DrillFrame>
  );
}

/** Contour lines on a bent form: change how the ends face you. */
export function ContourLab() {
  const [start, setStart] = useState(60);
  const [end, setEnd] = useState(-40);
  const [bend, setBend] = useState(14);
  const [full, setFull] = useState(false);
  return (
    <DrillFrame
      title="Wrap the form"
      instruction="Move the sliders to turn each end toward you or away from you. The outline hardly changes. The contour lines do all the talking."
      footer={
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-x-8 gap-y-3"><Slider label="Left end" value={start} min={-90} max={90} onChange={setStart} /><Slider label="Right end" value={end} min={-90} max={90} onChange={setEnd} /><Slider label="Bend" value={bend} min={-40} max={40} onChange={setBend} /></div>
          <label className="flex w-fit items-center gap-2"><input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} />Draw all the way around</label>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} 280`} className="dia" role="img" aria-label="A bent sausage form with contour lines."><Sausage a={[170, 140]} b={[590, 140]} bend={bend / 100} r={58} bands={8} turn={[start / 100, end / 100]} full={full} /></svg>
      <div className="px-2 sm:px-0"><Verdict tone="none">{start * end < 0 ? "The curve flips in the middle: the form turns away from you and comes back." : Math.abs(start) < 12 && Math.abs(end) < 12 ? "Nearly straight lines: seen exactly from the side, the form goes flat." : "All curves face the same way: the form points steadily in one direction."}</Verdict></div>
    </DrillFrame>
  );
}

/** A ball pushed into a box. The seam is the circle both surfaces share. */
export function IntersectionLab() {
  const [x, setX] = useState(35);
  const [y, setY] = useState(20);
  const [depth, setDepth] = useState(45);
  const [seam, setSeam] = useState(false);
  const o = { at: [0, -0.2, 6] as Vec3, yaw: 36, pitch: 24 }, rot = { ...o, at: [0, 0, 0] as Vec3 };
  const cam: Camera = { cx: W / 2, cy: H / 2, f: 560 };
  const size: Vec3 = [2.6, 1.5, 2.2], R = 0.75;
  // Ball center in the box’s own space, moving over the front and top sides.
  const c: Vec3 = [(x / 100) * 2.2 - 1.1, (y / 100) * 1.5 - 0.1, -1.1 - R + (depth / 100) * 1.5];
  const world = place(c, o), p = project(world, cam), r = (R * cam.f) / world[2];

  const inside = (q: Vec3) => q.every((v, i) => Math.abs(v) <= size[i] / 2 + 1e-6);
  // For each visible side: the circle where its plane cuts the ball, clipped to the side.
  const sides: { axis: 0 | 1 | 2; at: number }[] = [{ axis: 2, at: -size[2] / 2 }, { axis: 1, at: size[1] / 2 }, { axis: 0, at: turnedToViewer(rot) * (size[0] / 2) }];
  const seams = sides.flatMap(({ axis, at }) => {
    const d = at - c[axis];
    if (Math.abs(d) >= R) return [];
    const k = Math.sqrt(R * R - d * d), u = (axis + 1) % 3, v = (axis + 2) % 3;
    const runs: Vec2[][] = [];
    let run: Vec2[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = (i / 160) * Math.PI * 2;
      const q = [...c] as [number, number, number];
      q[axis] = at; q[u] += k * Math.cos(t); q[v] += k * Math.sin(t);
      if (inside(q)) run.push(project(place(q, o), cam));
      else if (run.length) { runs.push(run); run = []; }
    }
    if (run.length) runs.push(run);
    return runs;
  });
  return (
    <DrillFrame
      title="Where do they meet?"
      instruction="Push the ball into the box. Before you show the seam, picture it: where does the ball leave the surface?"
      footer={
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-x-8 gap-y-3"><Slider label="Left and right" value={x} min={0} max={100} onChange={setX} /><Slider label="Up and down" value={y} min={0} max={100} onChange={setY} /><Slider label="How deep" value={depth} min={0} max={100} onChange={setDepth} /></div>
          <label className="flex w-fit items-center gap-2"><input type="checkbox" checked={seam} onChange={(e) => setSeam(e.target.checked)} />Show the seam</label>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="dia" role="img" aria-label="A ball partly inside a box.">
        <BoxD size={size} place={o} cam={cam} />
        <circle cx={p[0]} cy={p[1]} r={r} className="wash" style={{ fillOpacity: 0.75 }} /><circle cx={p[0]} cy={p[1]} r={r} className="guide" />
        {seam && seams.map((s, i) => <path key={i} d={pathOf(s)} className="red" style={{ strokeWidth: 4 }} />)}
      </svg>
      <div className="px-2 sm:px-0"><Verdict tone={seam && !seams.length ? "bad" : "none"}>{!seam ? "Picture it first. Then show the seam and compare." : !seams.length ? "They do not touch a visible side here. Push the ball deeper." : seams.length === 1 ? "One flat side cuts the ball, so the seam is one circle, seen as an ellipse." : "The seam breaks at the corner of the box. Every flat side cuts its own piece of circle."}</Verdict></div>
    </DrillFrame>
  );
}
const turnedToViewer = (rot: { yaw: number }) => (rot.yaw > 0 ? 1 : -1);

