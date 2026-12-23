import type { ReactNode } from "react";
import { levelLabel, type Level, type Medium } from "@/lib/config/curriculum";

export function ProgressBar({ value, max, label, className = "" }: { value: number; max: number; label: string; className?: string }) {
  const percent = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={`h-2 overflow-hidden rounded-full bg-rule ${className}`}>
      <div className="h-full rounded-full bg-guide-ink transition-[width] duration-500 ease-out" style={{ width: `${percent}%` }} />
    </div>
  );
}

const pips: Record<Level, number> = { beginner: 1, intermediate: 2, advanced: 3, pro: 4 };

export function LevelTag({ level }: { level: Level }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className="inline-flex items-end gap-0.5">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`w-1 rounded-full ${n <= pips[level] ? "bg-ink" : "bg-rule"}`} style={{ height: 4 + n * 2.5 }} />
        ))}
      </span>
      {levelLabel[level]}
    </span>
  );
}

export const mediumText: Record<Medium, string> = {
  both: "Paper or tablet",
  digital: "Tablet",
  classic: "Paper",
};

export function minutesText(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function PageHead({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pt-10 pb-8 md:pt-14">
      <div className="max-w-2xl">
        <h1 className="text-4xl md:text-5xl">{title}</h1>
        {children && <div className="mt-3 text-lg text-soft">{children}</div>}
      </div>
      {aside}
    </div>
  );
}
