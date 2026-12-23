import type { Mood } from "@/lib/tutor";

/** An ink bottle with opinions. */
export function TutorFace({ mood = "calm", className = "size-12" }: { mood?: Mood; className?: string }) {
  const brows = { calm: "M20 34h7M37 34h7", stern: "M19 31l9 4M45 31l-9 4", proud: "M19 33q4-5 8-1M37 32q4-4 8 1" }[mood];
  const mouth = { calm: "M27 48h10", stern: "M27 49q5-3 10 0", proud: "M25 46q7 7 14 0" }[mood];
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M22 6h20v7H22z" fill="var(--color-guide)" stroke="var(--color-ink)" strokeWidth="2.500" strokeLinejoin="round" />
      <path d="M25 13h14v5c10 2 16 9 16 20v14a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7V38c0-11 6-18 16-20Z" fill="var(--color-ink)" />
      <g stroke="var(--color-paper)" strokeWidth="2.500" strokeLinecap="round" fill="none"><path d={brows} /><path d={mouth} /></g>
      <circle cx="24" cy="40" r="2.600" fill="var(--color-paper)" /><circle cx="40" cy="40" r="2.600" fill="var(--color-paper)" />
    </svg>
  );
}
