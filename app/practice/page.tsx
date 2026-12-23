import type { Metadata } from "next";
import { BoxLab, FixTheBox } from "@/components/drills/box-lab";
import { EllipseDrill } from "@/components/drills/ellipse-drill";
import { LightLab, ValueMatch, ValueSort } from "@/components/drills/light-labs";
import { LineDrill } from "@/components/drills/line-drill";
import { ContourLab, CylinderLab, IntersectionLab, PerspectiveLab } from "@/components/drills/space-labs";
import { Timer } from "@/components/drills/timer";
import { PracticeRoom } from "@/components/practice/practice-room";
import { PageHead } from "@/components/ui/bits";

export const metadata: Metadata = { title: "Practice", description: "A full drawing canvas with exercise sheets, your saved drawings, and every drill from the lessons." };

const drills = [
  { id: "line", label: "Lines", node: <LineDrill /> },
  { id: "ellipse", label: "Ellipses", node: <EllipseDrill /> },
  { id: "box", label: "Turn a box", node: <BoxLab /> },
  { id: "fix", label: "Fix the box", node: <FixTheBox /> },
  { id: "perspective", label: "Perspective", node: <PerspectiveLab points={2} /> },
  { id: "cylinder", label: "Cylinders", node: <CylinderLab /> },
  { id: "contour", label: "Contour lines", node: <ContourLab /> },
  { id: "cut", label: "Intersections", node: <IntersectionLab /> },
  { id: "light", label: "Move the light", node: <LightLab form="ball" /> },
  { id: "sort", label: "Sort values", node: <ValueSort /> },
  { id: "match", label: "Match values", node: <ValueMatch /> },
];

export default function PracticePage() {
  return (
    <div className="shell">
      <PageHead title="Practice room">Paper that never runs out. Mouse, finger or pen, and it works offline.</PageHead>
      <PracticeRoom drills={drills} />
      <section id="warm-up" className="mt-14 max-w-4xl border-t pt-10">
        <h2 className="text-3xl md:text-4xl">Warm up in ten minutes</h2>
        <p className="mt-2 max-w-[60ch] text-lg text-soft">Best on paper. Start the clock and follow along.</p>
        <Timer title="Ten-minute warm-up" steps={[
          { name: "Loosen up", seconds: 60, note: "Shake out your hands, roll your shoulders. Big circles in the air." },
          { name: "Long lines", seconds: 150, note: "From the shoulder, across the whole page. Quick, not neat." },
          { name: "Dot to dot", seconds: 120, note: "Hover, rehearse, draw. One attempt each." },
          { name: "Ellipses", seconds: 150, note: "Twice around, from narrow to round." },
          { name: "Boxes", seconds: 120, note: "Three of them, each turned differently." },
        ]} />
      </section>
    </div>
  );
}
