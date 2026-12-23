"use client";

import type { GuideFrontmatter } from "@/lib/content/schema";
import { useProgress } from "@/lib/progress/store";

const label = { zero: "For nothing", budget: "Budget", mid: "Mid-range", pro: "Pro" } as const;

/** Four price levels. The one that fits the learner’s own answer is marked. */
export function Tiers({ tiers }: { tiers: GuideFrontmatter["tiers"] }) {
  const { progress } = useProgress();
  const mine = progress.profile?.budget;
  return (
    <ol className="border-t">
      {(Object.keys(label) as (keyof typeof label)[]).map((id) => {
        const t = tiers.find((x) => x.tier === id);
        if (!t) return null;
        return (
          <li key={id} className={`grid gap-x-8 gap-y-1 border-b py-4 sm:grid-cols-[10rem_minmax(0,1fr)] ${mine === id ? "bg-guide-wash sm:-mx-4 sm:px-4 max-sm:-mx-3 max-sm:px-3" : ""}`}>
            <div><p className="font-display text-2xl">{label[id]}</p><p className="text-soft">{t.cost}</p>{mine === id && <p className="mt-1 text-sm font-semibold text-guide-ink">Fits your answer</p>}</div>
            <div><p className="font-semibold">{t.pick}</p><p className="mt-1">{t.why}</p></div>
          </li>
        );
      })}
    </ol>
  );
}
