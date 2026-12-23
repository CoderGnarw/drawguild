import type { ReactNode } from "react";
import { grey, planeValue, sphereLitRegion } from "@/lib/geometry/light";
import { pathOf, project, projectBox, projectCircle, type Camera, type Placement } from "@/lib/geometry/scene";
import { convexHull, cross, normalize, scale, sub, type Vec2, type Vec3 } from "@/lib/geometry/vec";

/** Building blocks for every diagram. No hooks, so they render anywhere. */

export function Dia({ w = 640, h = 300, title, children }: { w?: number; h?: number; title: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="dia" role="img" aria-label={title}>
      {children}
    </svg>
  );
}

export function T({ x, y, children, c = "", a = "middle", size }: { x: number; y: number; children: ReactNode; c?: string; a?: "start" | "middle" | "end"; size?: number }) {
  return (
    <text x={x} y={y} className={c} textAnchor={a} style={size ? { fontSize: size } : undefined}>
      {children}
    </text>
  );
}

export const Ell = ({ x, y, rx, ry, rot = 0, c = "ink" }: { x: number; y: number; rx: number; ry: number; rot?: number; c?: string }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} className={c} />
);

export const Ln = ({ a, b, c = "ink" }: { a: Vec2; b: Vec2; c?: string }) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={c} />;

export const Dot = ({ at, c = "dot", r = 4.5 }: { at: Vec2; c?: string; r?: number }) => <circle cx={at[0]} cy={at[1]} r={r} className={c} />;

export function Arrow({ a, b, c = "thin" }: { a: Vec2; b: Vec2; c?: string }) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const wing = (d: number): Vec2 => [b[0] - 9 * Math.cos(t + d), b[1] - 9 * Math.sin(t + d)];
  return (
    <g className={c} style={{ fill: "none" }}>
      <path d={pathOf([a, b])} className={c} />
      <path d={pathOf([wing(0.45), b, wing(-0.45)])} className={c} />
    </g>
  );
}

/** A line as a nervous hand draws it. Always the same wobble, so pages are stable. */
export function wobbly(a: Vec2, b: Vec2, amp: number, seed = 1): Vec2[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
  return Array.from({ length: 50 }, (_, i) => {
    const t = i / 49;
    const o = amp * (Math.sin(t * 21 + seed) * 0.6 + Math.sin(t * 47 + seed * 2.3) * 0.4) * Math.min(1, t * 8);
    return [a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o];
  });
}

export function BoxD({
  size, place, cam, hidden = false, shade, line = "ink", face = "face",
}: {
  size: Vec3; place: Placement; cam: Camera; hidden?: boolean;
  /** World direction to the light: fills the sides with flat values. */
  shade?: Vec3; line?: string; face?: string;
}) {
  const b = projectBox(size, place, cam);
  return (
    <g>
      {b.faces.filter((f) => f.visible).map((f) => (
        <path key={f.id} d={pathOf(f.points, true)} className={shade ? undefined : face} style={shade ? { fill: grey(planeValue(f.normal, shade)) } : undefined} />
      ))}
      {hidden && b.edges.filter((e) => !e.visible).map((e, i) => <path key={i} d={pathOf([e.a, e.b])} className="hidden-line" />)}
      {b.edges.filter((e) => e.visible).map((e, i) => <path key={i} d={pathOf([e.a, e.b])} className={line} />)}
    </g>
  );
}

/** Two directions square to an axis. */
export function around(axis: Vec3): [Vec3, Vec3] {
  const n = normalize(axis);
  const u = normalize(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  return [u, cross(n, u)];
}

export function CylinderD({
  from, to, r, r2 = r, cam, hidden = false, axis = false, shade, line = "ink",
}: {
  from: Vec3; to: Vec3; r: number; r2?: number; cam: Camera; hidden?: boolean; axis?: boolean; shade?: Vec3; line?: string;
}) {
  const dir = sub(to, from);
  const [u, v] = around(dir);
  const ring = (c: Vec3, k: number) => projectCircle(c, scale(u, k), scale(v, k), cam);
  const a = ring(from, r), b = ring(to, r2);
  const eye = cam.eye ?? ([0, 0, 0] as Vec3);
  const see = (c: Vec3, n: Vec3) => n[0] * (eye[0] - c[0]) + n[1] * (eye[1] - c[1]) + n[2] * (eye[2] - c[2]) > 0;
  const seeB = see(to, dir), seeA = see(from, scale(dir, -1));
  const strips = 40;
  const point = (c: Vec3, k: number, t: number): Vec3 => {
    const cu = Math.cos(t) * k, sv = Math.sin(t) * k;
    return [c[0] + u[0] * cu + v[0] * sv, c[1] + u[1] * cu + v[1] * sv, c[2] + u[2] * cu + v[2] * sv];
  };
  return (
    <g>
      <path d={pathOf(convexHull([...a, ...b]), true)} className={shade ? undefined : "face"} />
      {shade &&
        Array.from({ length: strips }, (_, i) => {
          const t0 = (i / strips) * Math.PI * 2, t1 = ((i + 1.15) / strips) * Math.PI * 2, tm = (t0 + t1) / 2;
          const n = sub(point(from, 1, tm), from);
          if (!see(point(from, r, tm), n)) return null;
          const quad = [point(from, r, t0), point(to, r2, t0), point(to, r2, t1), point(from, r, t1)].map((p) => project(p, cam));
          return <path key={i} d={pathOf(quad, true)} style={{ fill: grey(planeValue(n, shade)) }} />;
        })}
      {hidden && !seeA && <path d={pathOf(a, true)} className="hidden-line" />}
      {hidden && !seeB && <path d={pathOf(b, true)} className="hidden-line" />}
      <path d={pathOf(convexHull([...a, ...b]), true)} className={line} />
      {seeB && <path d={pathOf(b, true)} className={line} style={shade ? { fill: grey(planeValue(dir, shade)) } : undefined} />}
      {seeA && <path d={pathOf(a, true)} className={line} style={shade ? { fill: grey(planeValue(scale(dir, -1), shade)) } : undefined} />}
      {axis && <path d={pathOf([project(sub(from, scale(dir, 0.35)), cam), project(sub(to, scale(dir, -0.35)), cam)])} className="red" style={{ strokeWidth: 1.6 }} />}
    </g>
  );
}

export const SPHERE_STEPS: [number, number][] = [[-0.55, 0.3], [-0.25, 0.22], [0.02, 0.36], [0.22, 0.52], [0.45, 0.68], [0.68, 0.82], [0.86, 0.92]];

/** A sphere in clear value steps, so the zones can be counted. */
export function SphereD({ x, y, r, light, steps = SPHERE_STEPS, base = 0.34, outline }: { x: number; y: number; r: number; light: Vec3; steps?: [number, number][]; base?: number; outline?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} style={{ fill: grey(base) }} />
      {steps.map(([c, v]) => {
        const region = sphereLitRegion(light, c, x, y, r);
        return region.length ? <path key={c} d={pathOf(region, true)} style={{ fill: grey(v) }} /> : null;
      })}
      {outline && <circle cx={x} cy={y} r={r} className={outline} />}
    </g>
  );
}

/** A bent sausage with contour lines wrapped around it. */
export function Sausage({
  a, b, bend = 0, r, r2 = r, bands = 6, turn = [0.55, 0.15], flat = false, axis = true, face = true, full = false,
}: {
  a: Vec2; b: Vec2; bend?: number; r: number; r2?: number; bands?: number;
  /** How open the contour ellipses are at the start and at the end. Sign = which way they curve. */
  turn?: [number, number]; flat?: boolean; axis?: boolean; face?: boolean; full?: boolean;
}) {
  const mid: Vec2 = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend];
  const at = (t: number): Vec2 => [
    (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mid[0] + t * t * b[0],
    (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * mid[1] + t * t * b[1],
  ];
  const angle = (t: number) => {
    const dx = 2 * (1 - t) * (mid[0] - a[0]) + 2 * t * (b[0] - mid[0]);
    const dy = 2 * (1 - t) * (mid[1] - a[1]) + 2 * t * (b[1] - mid[1]);
    return Math.atan2(dy, dx);
  };
  const rad = (t: number) => r + (r2 - r) * t;
  const side = (t: number, s: number): Vec2 => {
    const p = at(t), g = angle(t);
    return [p[0] - Math.sin(g) * rad(t) * s, p[1] + Math.cos(g) * rad(t) * s];
  };
  const ts = Array.from({ length: 25 }, (_, i) => i / 24);
  const cap = (t: number, dir: number) =>
    Array.from({ length: 13 }, (_, i): Vec2 => {
      const p = at(t), g = angle(t) + (dir > 0 ? Math.PI / 2 - (Math.PI * i) / 12 : -Math.PI / 2 - (Math.PI * i) / 12);
      return [p[0] + Math.cos(g) * rad(t), p[1] + Math.sin(g) * rad(t)];
    });
  const outline = [...ts.map((t) => side(t, 1)), ...cap(1, 1), ...[...ts].reverse().map((t) => side(t, -1)), ...cap(0, -1)];
  return (
    <g>
      <path d={pathOf(outline, true)} className={`ink ${face ? "face" : ""}`} />
      {axis && <path d={pathOf(ts.map(at))} className="guide" />}
      {Array.from({ length: bands }, (_, i) => {
        const t = (i + 0.5) / bands;
        const k = turn[0] + (turn[1] - turn[0]) * t;
        const p = side(t, 1), q = side(t, -1);
        const deg = (angle(t) * 180) / Math.PI + 90;
        if (flat) return <path key={i} d={pathOf([p, q])} className="red" style={{ strokeWidth: 1.8 }} />;
        if (full) return <Ell key={i} x={at(t)[0]} y={at(t)[1]} rx={rad(t)} ry={Math.max(1.5, Math.abs(k) * rad(t))} rot={deg} c="thin" />;
        return <path key={i} className="thin" d={`M${p[0].toFixed(1)} ${p[1].toFixed(1)}A${rad(t).toFixed(1)} ${Math.max(0.5, Math.abs(k) * rad(t)).toFixed(1)} ${deg.toFixed(1)} 0 ${k > 0 ? 0 : 1} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`} />;
      })}
    </g>
  );
}

export const cam = (cx: number, cy: number, f = 700, over: Partial<Camera> = {}): Camera => ({ cx, cy, f, ...over });
