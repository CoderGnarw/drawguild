/** A stamp that fills with ink as you get closer. */
export function Badge({ earned, share, className = "size-14" }: { earned: boolean; share: number; className?: string }) {
  const turn = 2 * Math.PI * 27;
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill={earned ? "var(--color-ink)" : "none"} stroke="var(--color-rule)" strokeWidth="3" />
      <circle cx="32" cy="32" r="27" fill="none" stroke={earned ? "var(--color-ink)" : "var(--color-guide)"} strokeWidth="3" strokeDasharray={`${turn * (earned ? 1 : share)} ${turn}`} transform="rotate(-90 32 32)" />
      <path d="M32 49 22 32c3-3.200 4.500-8 4.700-13.500h10.600c.2 5.500 1.700 10.300 4.700 13.500Z" fill={earned ? "var(--color-guide)" : "none"} stroke={earned ? "none" : "var(--color-soft)"} strokeWidth="2" strokeLinejoin="round" />
      <path d="M32 48V35" stroke={earned ? "var(--color-ink)" : "var(--color-soft)"} strokeWidth="2" />
      <circle cx="32" cy="32" r="2.500" fill={earned ? "var(--color-ink)" : "none"} stroke={earned ? "none" : "var(--color-soft)"} strokeWidth="1.500" />
    </svg>
  );
}
