/** A pen nib, and the line it just drew. */
export function NibMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 34 9.5 17.5C12.6 14.3 14 9.6 14.2 4h11.6c.2 5.6 1.6 10.3 4.7 13.5Z" fill="currentColor" />
      <path d="M20 33V20.5" stroke="var(--color-paper)" strokeWidth="1.8" />
      <circle cx="20" cy="17.5" r="2.7" fill="var(--color-paper)" />
      <path d="M4 37.4h32" stroke="var(--color-guide)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
