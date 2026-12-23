import { pathOf, projectBox } from "@/lib/geometry/scene";
import type { Vec2 } from "@/lib/geometry/vec";

/** Exercise sheets that sit under the drawing. Pure path data, no DOM. */
export const GUIDES = {
  none: "Blank paper",
  lines: "Dots for lines",
  ellipses: "Frames for ellipses",
  boxes: "Boxes: start from a Y",
  "one-point": "One-point grid",
  "two-point": "Two-point grid",
  shading: "Shading: value steps and forms",
  thirds: "Thumbnails",
  grid: "Square grid",
} as const;
export type GuideId = keyof typeof GUIDES;

export interface GuideShape { d: string; dashed?: boolean; dot?: boolean }

const circle = (x: number, y: number, rx: number, ry = rx, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return `M${x - rx * c} ${y - rx * s}A${rx} ${ry} ${(rot * 180) / Math.PI} 1 0 ${x + rx * c} ${y + rx * s}A${rx} ${ry} ${(rot * 180) / Math.PI} 1 0 ${x - rx * c} ${y - rx * s}Z`;
};
const dot = (x: number, y: number): GuideShape => ({ d: circle(x, y, 5), dot: true });

export function guideShapes(id: GuideId, w: number, h: number): GuideShape[] {
  const out: GuideShape[] = [];
  const fan = (vp: Vec2, n: number) => {
    const R = Math.hypot(w, h) * 1.6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      out.push({ d: pathOf([vp, [vp[0] + Math.cos(a) * R, vp[1] + Math.sin(a) * R]]) });
    }
  };
  switch (id) {
    case "none":
      break;
    case "lines":
      for (let r = 0; r < 7; r++) {
        const y = h * (0.1 + r * 0.133);
        out.push(dot(w * 0.08, y), dot(w * (r % 2 ? 0.6 : 0.92), y + (r % 3 === 2 ? -h * 0.06 : 0)));
        if (r % 2) out.push(dot(w * 0.68, y), dot(w * 0.92, y + h * 0.05));
      }
      break;
    case "ellipses":
      for (let r = 0; r < 4; r++) {
        const y0 = h * (0.06 + r * 0.235), rh = h * 0.17;
        out.push({ d: `M${w * 0.05} ${y0}H${w * 0.95}V${y0 + rh}H${w * 0.05}Z` });
        const widths = [0.5, 0.9, 1.5, 0.7, 1.1, 0.35];
        let x = w * 0.05;
        for (let i = 0; x < w * 0.95 && i < 24; i++) {
          x += rh * widths[(i + r * 2) % 6];
          if (x < w * 0.94) out.push({ d: `M${x} ${y0}v${rh}`, dashed: true });
        }
      }
      break;
    case "boxes": {
      const yaws = [35, -30, 48, -42, 25, 55], tips = [24, 32, -20, 26, -30, 18];
      for (let i = 0; i < 6; i++) {
        const cx = w * (0.18 + (i % 3) * 0.32), cy = h * (0.27 + Math.floor(i / 3) * 0.46);
        const b = projectBox([1, 1, 1], { at: [0, 0, 5], yaw: yaws[i], pitch: tips[i] }, { cx, cy, f: h * 0.85 });
        const n = b.corners.reduce((m, c, j) => (c[2] < b.corners[m][2] ? j : m), 0);
        for (const e of b.edges) if (e.visible && (e.a === b.points[n] || e.b === b.points[n])) out.push({ d: pathOf([e.a, e.b]) });
        out.push(dot(...b.points[n]));
      }
      break;
    }
    case "one-point": {
      const vp: Vec2 = [w * 0.5, h * 0.42];
      out.push({ d: `M0 ${vp[1]}H${w}` });
      fan(vp, 32);
      for (const k of [0.12, 0.24, 0.42, 0.68]) out.push({ d: `M${vp[0] - w * k} ${vp[1] - h * k}H${vp[0] + w * k}V${vp[1] + h * k}H${vp[0] - w * k}Z`, dashed: true });
      out.push(dot(...vp));
      break;
    }
    case "two-point": {
      const y = h * 0.4;
      out.push({ d: `M0 ${y}H${w}` });
      fan([w * 0.02, y], 40);
      fan([w * 0.98, y], 40);
      out.push(dot(w * 0.02, y), dot(w * 0.98, y));
      break;
    }
    case "shading": {
      const s = (w * 0.84) / 5;
      for (let i = 0; i < 5; i++) out.push({ d: `M${w * 0.08 + i * s} ${h * 0.07}h${s}v${h * 0.16}h${-s}Z` });
      out.push({ d: circle(w * 0.2, h * 0.58, h * 0.17) }, { d: `M${w * 0.05} ${h * 0.86}H${w * 0.95}`, dashed: true });
      const b = projectBox([1.3, 1.3, 1.3], { at: [0, 0, 6], yaw: 36, pitch: 20 }, { cx: w * 0.5, cy: h * 0.58, f: h * 1.05 });
      b.edges.filter((e) => e.visible).forEach((e) => out.push({ d: pathOf([e.a, e.b]) }));
      out.push({ d: circle(w * 0.8, h * 0.44, h * 0.13, h * 0.045) }, { d: `M${w * 0.8 - h * 0.13} ${h * 0.44}v${h * 0.3}a${h * 0.13} ${h * 0.05} 0 0 0 ${h * 0.26} 0v${-h * 0.3}` });
      break;
    }
    case "thirds":
      for (let i = 0; i < 6; i++) {
        const x = w * (0.05 + (i % 3) * 0.31), y = h * (0.07 + Math.floor(i / 3) * 0.47), tw = w * 0.27, th = h * 0.38;
        out.push({ d: `M${x} ${y}h${tw}v${th}h${-tw}Z` });
        for (const k of [1 / 3, 2 / 3]) out.push({ d: `M${x + tw * k} ${y}v${th}M${x} ${y + th * k}h${tw}`, dashed: true });
      }
      break;
    case "grid":
      for (let x = 1; x < 16; x++) out.push({ d: `M${(w / 16) * x} 0V${h}` });
      for (let y = 1; y < 12; y++) out.push({ d: `M0 ${(h / 12) * y}H${w}` });
      break;
  }
  return out;
}
