/** Same shuffle on server and client, and never the original order. */
export function shuffle(n: number, seed: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed * 9301 + 49297;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.every((v, i) => v === i) ? [...a.slice(1), a[0]] : a;
}

/**
 * Where the answers of a choice question appear. It depends on the question only,
 * so authors can write the right answer anywhere and nobody can learn the position.
 */
export function optionOrder(question: string, n: number): number[] {
  let h = 2166136261;
  for (const c of question) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    const j = (h >>> 8) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
