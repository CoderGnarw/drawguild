"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { GlossaryEntry } from "@/lib/content/schema";

export function GlossaryList({ entries, titles }: { entries: GlossaryEntry[]; titles: Record<string, string> }) {
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLowerCase();
  const hits = q ? entries.filter((e) => `${e.term} ${e.short} ${e.more ?? ""}`.toLowerCase().includes(q)).sort((a, b) => Number(b.term.toLowerCase().includes(q)) - Number(a.term.toLowerCase().includes(q))) : entries;
  return (
    <>
      <label className="relative block max-w-xl"><span className="sr-only">Search the glossary</span><Icon name="search" className="absolute top-3 left-3 size-5 text-soft" /><input type="search" className="field !pl-10" placeholder="Search, for example vanishing" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <p className="mt-3 text-soft" role="status">{hits.length === 0 ? "Not here. Try another word." : `${hits.length} ${hits.length === 1 ? "term" : "terms"}`}</p>
      <dl className="mt-6 border-t">
        {hits.map((e) => (
          <div key={e.id} id={e.id} className="grid gap-x-10 gap-y-1 border-b py-5 target:bg-guide-wash md:grid-cols-[16rem_minmax(0,1fr)]">
            <dt className="font-display text-2xl leading-tight">{e.term}</dt>
            <dd className="max-w-[66ch]"><p>{e.short}</p>{e.more && <p className="mt-1.5 text-soft">{e.more}</p>}{e.lesson && <p className="mt-1.5 text-[0.95rem]">Taught in <Link className="link" href={`/learn/${e.lesson}`}>{titles[e.lesson]}</Link></p>}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
