/**
 * Reads a drawn stroke and says something useful about it. This is what lets
 * the practice drills answer honestly instead of just saying "well done".
 */
export interface Pt {
  x: number;
  y: number;
}

export type LineVerdict = "too-short" | "wobbly" | "arced" | "off-target" | "good" | "excellent";

export interface LineReport {
  verdict: LineVerdict;
  score: number;
  /** All distances as a share of the target length, so screen size does not matter. */
  wobble: number;
  arc: number;
  startMiss: number;
  endMiss: number;
  message: string;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Evenly spaced points, so slow parts of a stroke do not count more. */
export function resample(points: Pt[], n: number): Pt[] {
  const total = points.reduce((sum, p, i) => (i ? sum + dist(points[i - 1], p) : 0), 0);
  if (total === 0 || points.length < 2) return points;
  const step = total / (n - 1);
  const out: Pt[] = [points[0]];
  let prev = points[0];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    let seg = dist(prev, points[i]);
    while (carry + seg >= step && out.length < n) {
      const t = (step - carry) / seg;
      prev = { x: prev.x + (points[i].x - prev.x) * t, y: prev.y + (points[i].y - prev.y) * t };
      out.push(prev);
      seg = dist(prev, points[i]);
      carry = 0;
    }
    carry += seg;
    prev = points[i];
  }
  while (out.length < n) out.push(points[points.length - 1]);
  return out;
}

/** Least squares for y = a + b·t + c·t² over evenly spaced t in [-1, 1]. */
function fitQuadratic(values: number[]) {
  const n = values.length;
  let s2 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0;
  const ts = values.map((_, i) => (2 * i) / (n - 1) - 1);
  ts.forEach((t, i) => {
    const y = values[i];
    s2 += t * t;
    s4 += t ** 4;
    y0 += y;
    y1 += y * t;
    y2 += y * t * t;
  });
  const det = n * s4 - s2 * s2;
  const c = (n * y2 - s2 * y0) / det;
  const a = (y0 - c * s2) / n;
  const b = y1 / s2;
  const residual = Math.sqrt(ts.reduce((sum, t, i) => sum + (values[i] - (a + b * t + c * t * t)) ** 2, 0) / n);
  return { a, b, c, residual };
}

export function analyzeLine(raw: Pt[], from: Pt, to: Pt): LineReport {
  const L = dist(from, to);
  // Accept lines drawn in either direction.
  const flipped = raw.length > 1 && dist(raw[0], to) + dist(raw[raw.length - 1], from) < dist(raw[0], from) + dist(raw[raw.length - 1], to);
  const pts = resample(flipped ? [...raw].reverse() : raw, 48);
  const first = pts[0], last = pts[pts.length - 1];
  const startMiss = dist(first, from) / L;
  const endMiss = dist(last, to) / L;

  if (raw.length < 4 || dist(first, last) < L * 0.4) {
    return { verdict: "too-short", score: 0, wobble: 0, arc: 0, startMiss, endMiss, message: "That one stopped early. Start on one dot and travel all the way to the other in a single stroke." };
  }

  // Distance of each point from the stroke’s own straight chord: this judges
  // the line on its own terms, before asking whether it hit the target.
  const cx = last.x - first.x, cy = last.y - first.y;
  const chord = Math.hypot(cx, cy);
  const offsets = pts.map((p) => ((p.x - first.x) * -cy + (p.y - first.y) * cx) / chord);
  const fit = fitQuadratic(offsets);
  const wobble = fit.residual / L;
  const arc = Math.abs(fit.c) / L;

  const smooth = clamp(1 - (wobble - 0.0012) / 0.01, 0, 1);
  const straight = clamp(1 - (arc - 0.006) / 0.05, 0, 1);
  const accurate = clamp(1 - ((startMiss + endMiss) / 2 - 0.012) / 0.12, 0, 1);
  // Confidence counts most. A smooth line that misses beats a careful wobble.
  const score = Math.round(100 * (0.55 * smooth + 0.2 * straight + 0.25 * accurate));

  let verdict: LineVerdict;
  let message: string;
  if (wobble > 0.0065) {
    verdict = "wobbly";
    message = "Wobbly. You were steering while drawing. Rehearse the motion in the air, then let the arm go and do not correct on the way.";
  } else if (arc > 0.03) {
    verdict = "arced";
    message = "Smooth, but it bends. Your elbow or wrist was the hinge. Move from the shoulder, and lock the wrist.";
  } else if (startMiss > 0.07 || endMiss > 0.07) {
    verdict = "off-target";
    message =
      endMiss > startMiss
        ? "A confident line that missed the second dot. That is the right kind of mistake. Look at the target, not at your pen."
        : "A confident line that started off the dot. Place the pen, pause, then go.";
  } else if (score >= 92) {
    verdict = "excellent";
    message = "Clean, straight and on target. Remember how that felt in the shoulder, and do it again.";
  } else {
    verdict = "good";
    message = "Good line. Smooth and close to the target. Now do ten more like it.";
  }
  return { verdict, score, wobble, arc, startMiss, endMiss, message };
}

/* ---------- Ellipses ---------- */

export interface EllipseFit {
  cx: number;
  cy: number;
  /** Half axes, major first. */
  rx: number;
  ry: number;
  /** Radians, direction of the major axis. */
  angle: number;
}

function solve(m: number[][], v: number[]): number[] | null {
  const n = v.length;
  const a = m.map((row, i) => [...row, v[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    if (Math.abs(a[pivot][col]) < 1e-12) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const k = a[r][col] / a[col][col];
      for (let c = col; c <= n; c++) a[r][c] -= k * a[col][c];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

/** Least-squares ellipse through a stroke. Null when it is not ellipse-like. */
export function fitEllipse(points: Pt[]): EllipseFit | null {
  if (points.length < 8) return null;
  const mx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const my = points.reduce((s, p) => s + p.y, 0) / points.length;
  const k = Math.max(...points.map((p) => Math.hypot(p.x - mx, p.y - my))) || 1;

  const ata = Array.from({ length: 5 }, () => new Array<number>(5).fill(0));
  const atb = new Array<number>(5).fill(0);
  for (const p of points) {
    const x = (p.x - mx) / k, y = (p.y - my) / k;
    const row = [x * x, x * y, y * y, x, y];
    for (let i = 0; i < 5; i++) {
      atb[i] += row[i];
      for (let j = 0; j < 5; j++) ata[i][j] += row[i] * row[j];
    }
  }
  const sol = solve(ata, atb);
  if (!sol) return null;
  const [A, B, C, D, E] = sol;
  const disc = 4 * A * C - B * B;
  if (disc <= 0) return null;
  const x0 = (B * E - 2 * C * D) / disc;
  const y0 = (B * D - 2 * A * E) / disc;
  const F = 1 + A * x0 * x0 + B * x0 * y0 + C * y0 * y0;
  const mean = (A + C) / 2, diff = Math.hypot((A - C) / 2, B / 2);
  const l1 = mean - diff, l2 = mean + diff;
  if (F / l1 <= 0 || F / l2 <= 0) return null;
  let angle = 0.5 * Math.atan2(B, A - C) + Math.PI / 2;
  if (angle > Math.PI / 2) angle -= Math.PI;
  return { cx: x0 * k + mx, cy: y0 * k + my, rx: Math.sqrt(F / l1) * k, ry: Math.sqrt(F / l2) * k, angle };
}

export type EllipseVerdict = "not-closed" | "lumpy" | "off-target" | "good" | "excellent";

export interface EllipseReport {
  verdict: EllipseVerdict;
  score: number;
  fit: EllipseFit | null;
  /** Average distance from a perfect ellipse, relative to its size. */
  lumps: number;
  message: string;
}

/** `target` is the frame the ellipse should touch, centred on (cx, cy). */
export function analyzeEllipse(raw: Pt[], target: EllipseFit): EllipseReport {
  const pts = resample(raw, 96);
  const fit = fitEllipse(pts);
  const size = Math.sqrt(target.rx * target.ry);
  const travelled = raw.reduce((s, p, i) => (i ? s + dist(raw[i - 1], p) : 0), 0);
  const around = Math.PI * (3 * (target.rx + target.ry) - Math.sqrt((3 * target.rx + target.ry) * (target.rx + 3 * target.ry)));

  if (!fit || travelled < around * 0.85) {
    return { verdict: "not-closed", score: 0, fit, lumps: 0, message: "That is an open curve, not an ellipse. Keep the arm moving and go around at least twice before you lift." };
  }

  const cos = Math.cos(fit.angle), sin = Math.sin(fit.angle);
  const lumps = Math.sqrt(
    pts.reduce((s, p) => {
      const u = ((p.x - fit.cx) * cos + (p.y - fit.cy) * sin) / fit.rx;
      const v = (-(p.x - fit.cx) * sin + (p.y - fit.cy) * cos) / fit.ry;
      return s + (Math.hypot(u, v) - 1) ** 2;
    }, 0) / pts.length,
  );
  const miss =
    (Math.hypot(fit.cx - target.cx, fit.cy - target.cy) + Math.abs(fit.rx - target.rx) + Math.abs(fit.ry - target.ry)) / size;

  const smooth = clamp(1 - (lumps - 0.02) / 0.1, 0, 1);
  const accurate = clamp(1 - (miss - 0.08) / 0.7, 0, 1);
  const score = Math.round(100 * (0.6 * smooth + 0.4 * accurate));

  let verdict: EllipseVerdict;
  let message: string;
  if (lumps > 0.085) {
    verdict = "lumpy";
    message = "Lumpy. Corners and flat spots mean the arm hesitated. Rehearse the loop in the air until it feels boring, then touch down without stopping.";
  } else if (miss > 0.45) {
    verdict = "off-target";
    message = "A smooth ellipse in the wrong place. Good. Smooth comes first. Next time, aim for the four points where it should touch the frame.";
  } else if (score >= 90) {
    verdict = "excellent";
    message = "Smooth, even, and it touches the frame. That is a proper ellipse.";
  } else {
    verdict = "good";
    message = "Good ellipse. Evenly rounded, close to the frame. Keep the same speed all the way around.";
  }
  return { verdict, score, fit, lumps, message };
}
