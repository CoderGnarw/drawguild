import { describe, expect, it } from "vitest";
import { analyzeEllipse, analyzeLine, fitEllipse, type Pt } from "@/lib/canvas/stroke-analysis";

const A = { x: 100, y: 300 };
const B = { x: 700, y: 180 };
const L = Math.hypot(B.x - A.x, B.y - A.y);

/** A stroke from A to B with a sideways offset function (t in 0..1, in pixels). */
function stroke(side: (t: number) => number, from: Pt = A, to: Pt = B, n = 60): Pt[] {
  const nx = -(to.y - from.y) / L, ny = (to.x - from.x) / L;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, o = side(t);
    return { x: from.x + (to.x - from.x) * t + nx * o, y: from.y + (to.y - from.y) * t + ny * o };
  });
}

describe("analyzeLine", () => {
  it("praises a clean line on target", () => {
    const r = analyzeLine(stroke(() => 0), A, B);
    expect(r.verdict).toBe("excellent");
    expect(r.score).toBeGreaterThan(95);
  });

  it("accepts a line drawn from right to left", () => {
    expect(analyzeLine(stroke(() => 0).reverse(), A, B).verdict).toBe("excellent");
  });

  it("calls out wobble", () => {
    expect(analyzeLine(stroke((t) => Math.sin(t * 30) * 8), A, B).verdict).toBe("wobbly");
  });

  it("tells an arc from a wobble", () => {
    const r = analyzeLine(stroke((t) => 45 * 4 * t * (1 - t)), A, B);
    expect(r.verdict).toBe("arced");
    expect(r.wobble).toBeLessThan(0.003);
  });

  it("ranks a confident miss above a careful wobble that hits both dots", () => {
    const miss = analyzeLine(stroke(() => 0, A, { x: B.x + 10, y: B.y - 60 }), A, B);
    const wobble = analyzeLine(stroke((t) => Math.sin(t * Math.PI * 9) * 8), A, B);
    expect(miss.verdict).toBe("off-target");
    expect(miss.score).toBeGreaterThan(wobble.score);
  });

  it("does not judge a dot", () => {
    expect(analyzeLine([A, { x: 101, y: 300 }], A, B).verdict).toBe("too-short");
  });
});

const target = { cx: 200, cy: 150, rx: 120, ry: 60, angle: 0 };
function loop(turns: number, wobble = 0, t = target): Pt[] {
  const n = Math.round(80 * turns);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / 80) * Math.PI * 2;
    const k = 1 + wobble * Math.sin(a * 5);
    const x = Math.cos(a) * t.rx * k, y = Math.sin(a) * t.ry * k;
    return { x: t.cx + x * Math.cos(t.angle) - y * Math.sin(t.angle), y: t.cy + x * Math.sin(t.angle) + y * Math.cos(t.angle) };
  });
}

describe("ellipses", () => {
  it("recovers a rotated ellipse from its points", () => {
    const e = fitEllipse(loop(1, 0, { ...target, angle: 0.5 }))!;
    expect(e.rx).toBeCloseTo(120, 0);
    expect(e.ry).toBeCloseTo(60, 0);
    expect(e.angle).toBeCloseTo(0.5, 2);
    expect(e.cx).toBeCloseTo(200, 0);
  });

  it("praises a smooth double loop", () => {
    expect(analyzeEllipse(loop(2), target).verdict).toBe("excellent");
  });

  it("notices lumps", () => {
    expect(analyzeEllipse(loop(2, 0.18), target).verdict).toBe("lumpy");
  });

  it("asks for a closed loop", () => {
    expect(analyzeEllipse(loop(0.5), target).verdict).toBe("not-closed");
  });

  it("separates smooth-but-misplaced from lumpy", () => {
    expect(analyzeEllipse(loop(2, 0, { ...target, cx: 260 }), target).verdict).toBe("off-target");
  });
});
