"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress/store";
import { isComplete } from "@/lib/progress/derive";

/** Prerequisites are advice. The door is open either way. */
export function EarlyNote({ needs }: { needs: { slug: string; title: string }[] }) {
  const { progress, ready } = useProgress();
  const open = needs.filter((n) => !isComplete(progress, n.slug));
  if (!needs.length) return null;
  if (ready && !open.length) return null;
  return (
    <p className="mt-5 max-w-[66ch] border-l-4 border-guide pl-4">
      This builds on{" "}
      {(ready ? open : needs).map((n, i, all) => <span key={n.slug}>{i > 0 && (i === all.length - 1 ? " and " : ", ")}<Link className="link" href={`/learn/${n.slug}`}>{n.title}</Link></span>)}.
      {" "}We would do {open.length > 1 ? "those" : "that"} first. You can still go ahead: nothing is locked.
    </p>
  );
}
