"use client";

import { useEffect } from "react";
import { Dashboard, type GuideLink } from "@/components/dashboard/dashboard";
import type { LessonSummary } from "@/lib/content/read";
import { useProgress } from "@/lib/progress/store";

export function Returning({ lessons, guides }: { lessons: LessonSummary[]; guides: GuideLink[] }) {
  const { progress, ready } = useProgress();
  const returning = Boolean(progress.profile) || Object.keys(progress.lessons).length > 0;
  useEffect(() => {
    if (!ready) return;
    const data = document.documentElement.dataset;
    if (returning) data.returning = "";
    else delete data.returning;
  }, [ready, returning]);
  return <div className="welcome-back min-h-dvh">{ready && returning && <Dashboard lessons={lessons} guides={guides} />}</div>;
}
