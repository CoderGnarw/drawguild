import { project, type Camera } from "./scene";
import { add, convexHull, cross, dot, normalize, scale, type Vec2, type Vec3 } from "./vec";

/**
 * The part of a sphere that is brighter than `c`, seen from the front, as a
 * closed outline inside a circle of radius `r`. `toLight` uses z toward the viewer.
 */
export function sphereLitRegion(toLight: Vec3, c: number, cx: number, cy: number, r: number): Vec2[] {
  const L = normalize(toLight);
  const flat = Math.hypot(L[0], L[1]);
  const U: Vec3 = flat < 1e-6 ? [1, 0, 0] : [-L[1] / flat, L[0] / flat, 0];
  const V = cross(L, U);
  const s = Math.sqrt(Math.max(0, 1 - c * c));
  const at = (t: number): Vec3 => add(scale(L, c), add(scale(U, s * Math.cos(t)), scale(V, s * Math.sin(t))));
  const screen = (p: Vec3 | Vec2): Vec2 => [cx + p[0] * r, cy - p[1] * r];

  const reach = s * Math.abs(V[2]);
  const base = c * L[2];
  const N = 72;
  if (base >= reach) return Array.from({ length: N }, (_, i) => screen(at((i / N) * Math.PI * 2)));
  if (base <= -reach) return []; // turned away completely

  // Visible part of the boundary: sin(t) * sign(Vz) > -base / reach
  const mid = V[2] > 0 ? Math.PI / 2 : -Math.PI / 2;
  const half = Math.acos(Math.min(1, Math.max(-1, -base / reach)));
  const arc = Array.from({ length: N }, (_, i) => at(mid - half + (2 * half * i) / (N - 1)));
  // Close along the rim, on the side the light is on.
  const a0 = Math.atan2(arc[N - 1][1], arc[N - 1][0]);
  const a1 = Math.atan2(arc[0][1], arc[0][0]);
  const aim = Math.atan2(L[1], L[0]);
  const span = (from: number, to: number) => ((to - from) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const ccw = span(a0, a1);
  const viaLight = span(a0, aim) <= ccw;
  const sweep = viaLight ? ccw : ccw - 2 * Math.PI;
  const rim = Array.from({ length: 48 }, (_, i): Vec2 => {
    const a = a0 + (sweep * i) / 47;
    return [Math.cos(a), Math.sin(a)];
  });
  return [...arc.map(screen), ...rim.map(screen)];
}

/** Outline of the shadow a cloud of points throws on the floor (y = 0). */
export function shadowOnGround(points: Vec3[], toLight: Vec3, cam: Camera): Vec2[] {
  const down = Math.max(toLight[1], 0.12);
  const ground = points.map(([x, y, z]): Vec2 => [x - (toLight[0] / down) * y, z - (toLight[2] / down) * y]);
  return convexHull(ground).map(([x, z]) => project([x, 0, z], cam));
}

/** Points on the rim of a sphere as the light sees it. */
export function spherePoints(center: Vec3, r: number, toLight: Vec3): Vec3[] {
  const L = normalize(toLight);
  const U = normalize(cross(L, Math.abs(L[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const V = cross(L, U);
  return Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2;
    return add(center, add(scale(U, r * Math.cos(t)), scale(V, r * Math.sin(t))));
  });
}

/** 0 = black, 1 = white. Flat side facing `normal`, plus a little bounce light. */
export function planeValue(normal: Vec3, toLight: Vec3, ambient = 0.2): number {
  const lit = Math.max(0, dot(normalize(normal), normalize(toLight)));
  return ambient + (0.95 - ambient) * lit;
}

export const grey = (v: number) => {
  const n = Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `rgb(${n} ${n} ${n})`;
};
