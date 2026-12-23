"use client";

import Link from "next/link";
import { LineSheet, useLineDrill } from "@/components/drills/line-drill";
import { Icon } from "@/components/ui/icon";

/** The first thing you do here is draw a line. That is the whole pitch. */
export function HeroLine() {
  const drill = useLineDrill();
  const { report, tries } = drill;
  const good = report && (report.verdict === "good" || report.verdict === "excellent");
  return (
    <div>
      <div className="sheet overflow-hidden">
        <LineSheet drill={drill} className="w-full" />
        <div className="flex min-h-24 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t px-4 py-3 sm:px-6" role="status">
          <p className={`max-w-[52ch] text-lg ${!report ? "" : good ? "text-green" : "text-red"}`}>
            {report ? report.message : "Draw one line from dot to dot. In one go, from the shoulder. No corrections."}
          </p>
          {tries > 0 && <button type="button" className="btn btn-quiet btn-small" onClick={drill.next}>New dots</button>}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href="/onboarding" className="btn text-lg">{tries ? "Now learn the rest" : "Start learning"}<Icon name="arrow" /></Link>
        <Link href="/path" className="link">Look at all the lessons</Link>
      </div>
    </div>
  );
}
