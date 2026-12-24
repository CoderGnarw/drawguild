"use client";

import Image from "next/image";
import Link from "next/link";
import { METHODS, methods, type Method } from "@/lib/config/curriculum";
import { useProgress } from "@/lib/progress/store";

/** The three big doors: Classic Art, Both Methods, Digital Art. */
export function MethodDoors({ counts }: { counts: Record<Method, string> }) {
  const { progress } = useProgress();
  const mine = progress.profile?.medium;
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {METHODS.map((m) => (
        <li key={m}>
          <Link href={`/path/${m}`} className="sheet group flex h-full flex-col overflow-hidden transition-colors hover:border-ink">
            <Image unoptimized loading="eager" src={`/art/${methods[m].picture}.webp`} width={640} height={400} alt="" className="h-auto w-full border-b" />
            <span className="flex flex-1 flex-col p-5">
              <span className="font-display text-3xl font-semibold group-hover:text-guide-ink">{methods[m].label}</span>
              <span className="mt-1.5 text-soft">{methods[m].summary}</span>
              <span className="mt-auto pt-4">{counts[m]}{mine === m && <span className="ml-3 rounded-sm bg-guide-wash px-2 py-0.5 text-sm font-semibold text-guide-ink">Your tools</span>}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The same three choices, small, on top of a list of lessons. */
export function MethodSwitch({ current }: { current: Method }) {
  return (
    <nav aria-label="Kind of lessons" className="pb-6">
      <ul className="grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
        {METHODS.map((m) => (
          <li key={m}><Link href={`/path/${m}`} aria-current={m === current ? "page" : undefined} className={`btn h-full w-full !px-2 text-center ${m === current ? "" : "btn-quiet"}`}>{methods[m].label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
