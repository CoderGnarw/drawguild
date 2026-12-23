import { cross, dot, rotate, sub, add, type Vec2, type Vec3 } from "./vec";

/**
 * A tiny pinhole camera. World axes: x right, y up, z away from the viewer.
 * Every diagram and lab in the app is projected through this, so the
 * perspective in the pictures is correct, not eyeballed.
 */
export interface Camera {
  /** Screen position the camera looks at. */
  cx: number;
  cy: number;
  /** Focal length in pixels. Small = wide angle, strong perspective. */
  f: number;
  /** Camera height and pitch. Pitch looks down when positive. */
  eye?: Vec3;
  pitch?: number;
}

export function toView(p: Vec3, cam: Camera): Vec3 {
  const local = sub(p, cam.eye ?? [0, 0, 0]);
  return cam.pitch ? rotate(local, 0, cam.pitch) : local;
}

export function project(p: Vec3, cam: Camera): Vec2 {
  const [x, y, z] = toView(p, cam);
  const k = cam.f / Math.max(z, 0.05);
  return [cam.cx + x * k, cam.cy - y * k];
}

export interface Placement {
  at: Vec3;
  yaw?: number;
  pitch?: number;
  roll?: number;
}

export const place = (p: Vec3, o: Placement): Vec3 => add(rotate(p, o.yaw ?? 0, o.pitch ?? 0, o.roll ?? 0), o.at);

/** Corners are numbered in binary: bit 0 = +x, bit 1 = +y, bit 2 = +z. */
export function boxCorners(size: Vec3, o: Placement): Vec3[] {
  return Array.from({ length: 8 }, (_, i) =>
    place([(i & 1 ? 0.5 : -0.5) * size[0], (i & 2 ? 0.5 : -0.5) * size[1], (i & 4 ? 0.5 : -0.5) * size[2]], o),
  );
}

/** Wound so the normal points outward. */
export const BOX_FACES = [
  { id: "front", idx: [0, 2, 3, 1] },
  { id: "back", idx: [5, 7, 6, 4] },
  { id: "left", idx: [4, 6, 2, 0] },
  { id: "right", idx: [1, 3, 7, 5] },
  { id: "top", idx: [2, 6, 7, 3] },
  { id: "bottom", idx: [4, 0, 1, 5] },
] as const;

export const BOX_EDGES = [
  { axis: 0, a: 0, b: 1 }, { axis: 0, a: 2, b: 3 }, { axis: 0, a: 4, b: 5 }, { axis: 0, a: 6, b: 7 },
  { axis: 1, a: 0, b: 2 }, { axis: 1, a: 1, b: 3 }, { axis: 1, a: 4, b: 6 }, { axis: 1, a: 5, b: 7 },
  { axis: 2, a: 0, b: 4 }, { axis: 2, a: 1, b: 5 }, { axis: 2, a: 2, b: 6 }, { axis: 2, a: 3, b: 7 },
] as const;

export interface ProjectedBox {
  points: Vec2[];
  corners: Vec3[];
  edges: { a: Vec2; b: Vec2; axis: 0 | 1 | 2; visible: boolean }[];
  faces: { id: (typeof BOX_FACES)[number]["id"]; points: Vec2[]; normal: Vec3; visible: boolean }[];
}

export function projectBox(size: Vec3, o: Placement, cam: Camera): ProjectedBox {
  const corners = boxCorners(size, o);
  const points = corners.map((c) => project(c, cam));
  const eye = cam.eye ?? ([0, 0, 0] as Vec3);
  const faces = BOX_FACES.map(({ id, idx }) => {
    const [a, b, c] = idx.map((i) => corners[i]);
    const normal = cross(sub(b, a), sub(c, a));
    return { id, points: idx.map((i) => points[i]), normal, visible: dot(normal, sub(eye, a)) > 0 };
  });
  const edges = BOX_EDGES.map(({ a, b, axis }) => ({
    a: points[a],
    b: points[b],
    axis,
    visible: BOX_FACES.some((f, i) => faces[i].visible && (f.idx as readonly number[]).includes(a) && (f.idx as readonly number[]).includes(b)),
  }));
  return { points, corners, edges, faces };
}

/** A circle anywhere in space, as projected points. `u` and `v` span its plane. */
export function projectCircle(center: Vec3, u: Vec3, v: Vec3, cam: Camera, from = 0, to = Math.PI * 2, steps = 64): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / steps;
    const c = Math.cos(t), s = Math.sin(t);
    return project([center[0] + u[0] * c + v[0] * s, center[1] + u[1] * c + v[1] * s, center[2] + u[2] * c + v[2] * s], cam);
  });
}

/** Vanishing point of a direction. Null when it is parallel to the picture. */
export function vanishingPoint(dir: Vec3, cam: Camera): Vec2 | null {
  const d = cam.pitch ? rotate(dir, 0, cam.pitch) : dir;
  if (Math.abs(d[2]) < 1e-4) return null;
  return [cam.cx + (d[0] / d[2]) * cam.f, cam.cy - (d[1] / d[2]) * cam.f];
}

export const pathOf = (pts: readonly Vec2[], close = false) =>
  pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("") + (close ? "Z" : "");
