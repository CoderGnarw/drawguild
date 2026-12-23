"use client";

import { useState } from "react";
import { analyzeEllipse, type EllipseFit, type EllipseReport, type Pt } from "@/lib/canvas/stroke-analysis";
import { recordDrill } from "@/lib/progress/actions";
import { updateProgress, useProgress } from "@/lib/progress/store";
import { DrillFrame, pathFrom, StrokeBoard, Verdict } from "./board";

const W = 760, H = 320;
const FRAMES: EllipseFit[] = [
  { cx: 380, cy: 160, rx: 210, ry: 90, angle: 0 },
  { cx: 380, cy: 160, rx: 170, ry: 48, angle: 0 },
  { cx: 380, cy: 160, rx: 115, ry: 110, angle: 0 },
  { cx: 380, cy: 160, rx: 130, ry: 55, angle: Math.PI / 2 },
  { cx: 380, cy: 160, rx: 170, ry: 70, angle: -0.42 },
  { cx: 380, cy: 160, rx: 150, ry: 34, angle: 0.5 },
];

export function EllipseDrill() {
  const [round, setRound] = useState(0);
  const [strokes, setStrokes] = useState<string[]>([]);
  const [report, setReport] = useState<EllipseReport | null>(null);
  const { progress } = useProgress();
  const rec = progress.drills.ellipse;
  const t = FRAMES[round % FRAMES.length];
  const deg = (t.angle * 180) / Math.PI;

  const onStroke = (pts: Pt[]) => {
    const r = analyzeEllipse(pts, t);
    setReport(r);
    setStrokes((s) => [...s, pathFrom(pts)].slice(-6));
    if (r.verdict !== "not-closed") updateProgress((s) => recordDrill(s, "ellipse", r.score));
  };
  const tone = !report ? "none" : report.verdict === "good" || report.verdict === "excellent" ? "good" : report.verdict === "off-target" ? "ok" : "bad";

  return (
    <DrillFrame
      title="Ellipse drill"
      instruction="Fill the frame with one ellipse. Go around twice without stopping, touching all four sides."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-soft">{rec ? `${rec.attempts} ellipses so far. Best: ${rec.best}.` : "Rehearse the loop in the air first."}</p>
          <button type="button" className="btn btn-quiet btn-small" onClick={() => { setRound((n) => n + 1); setStrokes([]); setReport(null); }}>New frame</button>
        </div>
      }
    >
      <StrokeBoard w={W} h={H} label="Drawing area with a rectangular frame. Draw an ellipse that touches all four sides." onStroke={onStroke}>
        <g transform={`rotate(${deg} ${t.cx} ${t.cy})`}>
          <rect x={t.cx - t.rx} y={t.cy - t.ry} width={t.rx * 2} height={t.ry * 2} className="guide" />
          <path d={`M${t.cx} ${t.cy - t.ry - 14}V${t.cy + t.ry + 14}`} className="hidden-line" />
        </g>
        {report?.fit && report.verdict !== "not-closed" && (
          <ellipse cx={report.fit.cx} cy={report.fit.cy} rx={report.fit.rx} ry={report.fit.ry} transform={`rotate(${(report.fit.angle * 180) / Math.PI} ${report.fit.cx} ${report.fit.cy})`} className="hidden-line" />
        )}
        {strokes.map((d, i) => <path key={i} d={d} className={tone === "bad" ? "red" : "ink"} style={{ strokeWidth: 2.4, opacity: i === strokes.length - 1 ? 1 : 0.12 }} />)}
      </StrokeBoard>
      <div className="px-2 pt-2 sm:px-0">
        <Verdict tone={tone} score={report && report.score > 0 ? report.score : undefined}>
          {report ? report.message : "After each try, the dashed line shows the perfect ellipse closest to yours. Compare."}
        </Verdict>
      </div>
    </DrillFrame>
  );
}
