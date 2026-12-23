"use client";

import { useState } from "react";
import { analyzeLine, type LineReport, type Pt } from "@/lib/canvas/stroke-analysis";
import { recordDrill } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";
import { DrillFrame, pathFrom, StrokeBoard, Verdict } from "./board";

const W = 760, H = 320;

/** Fixed list, so the server and the browser agree on the first pair of dots. */
const PAIRS: [Pt, Pt][] = [
  [{ x: 110, y: 200 }, { x: 640, y: 130 }],
  [{ x: 90, y: 90 }, { x: 660, y: 240 }],
  [{ x: 160, y: 270 }, { x: 600, y: 60 }],
  [{ x: 70, y: 150 }, { x: 690, y: 160 }],
  [{ x: 380, y: 40 }, { x: 350, y: 285 }],
  [{ x: 620, y: 270 }, { x: 170, y: 50 }],
  [{ x: 200, y: 60 }, { x: 260, y: 285 }],
  [{ x: 100, y: 255 }, { x: 670, y: 215 }],
];

const toneOf = (r: LineReport) => (r.verdict === "excellent" || r.verdict === "good" ? "good" : r.verdict === "off-target" ? "ok" : "bad");

export function useLineDrill() {
  const [round, setRound] = useState(0);
  const [old, setOld] = useState<{ d: string; tone: string }[]>([]);
  const [report, setReport] = useState<LineReport | null>(null);
  const [a, b] = PAIRS[round % PAIRS.length];

  const onStroke = (pts: Pt[]) => {
    const r = analyzeLine(pts, a, b);
    setReport(r);
    setOld((o) => [...o, { d: pathFrom(pts), tone: toneOf(r) }].slice(-12));
    if (r.verdict !== "too-short") updateProgress((s) => recordDrill(s, "line", r.score));
  };
  const next = () => { setRound((n) => n + 1); setOld([]); setReport(null); };
  return { a, b, old, report, onStroke, next, tries: old.length };
}

export function LineSheet({ drill, className }: { drill: ReturnType<typeof useLineDrill>; className?: string }) {
  const { a, b, old, onStroke } = drill;
  return (
    <StrokeBoard w={W} h={H} label="Drawing area with two dots. Draw a straight line from one to the other." onStroke={onStroke} className={className}>
      {old.map((s, i) => (
        <path key={i} d={s.d} className={s.tone === "bad" ? "red" : "ink"} style={{ strokeWidth: 3, opacity: i === old.length - 1 ? 1 : 0.18 }} />
      ))}
      {[a, b].map((p) => (
        <g key={p.x}>
          <circle cx={p.x} cy={p.y} r={16} className="guide" />
          <circle cx={p.x} cy={p.y} r={6} className="dot" />
        </g>
      ))}
    </StrokeBoard>
  );
}

export function LineDrill() {
  const drill = useLineDrill();
  const { progress } = useProgress();
  const rec = progress.drills.line;
  const { report } = drill;
  return (
    <DrillFrame
      title="Line drill"
      instruction="Hover and rehearse the move a few times. Then draw one straight line from dot to dot. No corrections."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-soft">{rec ? `${rec.attempts} lines so far. Best: ${rec.best}.` : "The first ones are always bad. Do them anyway."}</p>
          <button type="button" className="btn btn-quiet btn-small" onClick={drill.next}>New dots</button>
        </div>
      }
    >
      <LineSheet drill={drill} />
      <div className="px-2 pt-2 sm:px-0">
        <Verdict tone={report ? toneOf(report) : "none"} score={report && report.score > 0 ? report.score : undefined}>
          {report ? report.message : "Your line will be checked for wobble, bend and aim. In that order of importance."}
        </Verdict>
      </div>
    </DrillFrame>
  );
}
