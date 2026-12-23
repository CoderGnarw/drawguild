/** Small, dependency-free text matching. Good enough for one lesson at a time. */

const STOP = new Set(
  "a an and are as at be but by can do does for from get have how i if in is it its me my not of on or so that the their them then there they this to too up was we what when where which who why will with you your should would could im am just really very about into than some any all".split(" "),
);

/** Words learners use, mapped to the words lessons use. */
const SYNONYMS: Record<string, string> = {
  shaky: "wobble", shake: "wobble", shaking: "wobble", trembling: "wobble", jittery: "wobble", wobbly: "wobble", wobbling: "wobble",
  circle: "ellipse", oval: "ellipse",
  cube: "box", square: "box",
  tube: "cylinder",
  curved: "arc", bent: "arc", bend: "arc", bending: "arc", curve: "arc", curving: "arc",
  shade: "shadow", shading: "shadow", dark: "value", grey: "value", gray: "value", tone: "value",
  vp: "vanish", vanishing: "vanish",
  stylus: "pen", pencil: "pen",
  tilted: "skew", skewed: "skew", crooked: "skew", wonky: "skew",
};

const singular = (w: string) =>
  w.length > 3 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;

function trim(word: string): string {
  let w = singular(word);
  if (w.length > 4) w = w.replace(/(ing|(?<!e)ed|ly)$/, "");
  if (w.length > 3) w = w.replace(/e$/, "").replace(/([^aeiouls])\1$/, "$1");
  return w.length >= 2 ? w : word;
}

/** Folds word forms together: "ellipses", "ellipse" and "ovals" are one thing. */
export function stem(word: string): string {
  return trim(SYNONYMS[word] ?? SYNONYMS[singular(word)] ?? word);
}

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

/** How many of a list of keywords or phrases appear in a message. */
export function keywordScore(message: string, keywords: string[]): number {
  const words = new Set(tokens(message));
  return keywords.reduce((score, k) => {
    const parts = tokens(k);
    if (!parts.length) return score;
    const hits = parts.filter((p) => words.has(p)).length;
    return score + (hits === parts.length ? parts.length : 0);
  }, 0);
}

export interface Doc<T> {
  text: string;
  data: T;
}

/** Ranks documents by shared words, rare words counting more. */
export function search<T>(query: string, docs: Doc<T>[]): { doc: Doc<T>; score: number }[] {
  const q = [...new Set(tokens(query))];
  if (!q.length || !docs.length) return [];
  const bags = docs.map((d) => tokens(d.text));
  const idf = new Map(
    q.map((w) => {
      const n = bags.filter((b) => b.includes(w)).length;
      return [w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))];
    }),
  );
  const avg = bags.reduce((s, b) => s + b.length, 0) / bags.length || 1;
  return docs
    .map((doc, i) => {
      const bag = bags[i];
      const score = q.reduce((s, w) => {
        const tf = bag.filter((x) => x === w).length;
        return tf ? s + (idf.get(w)! * (tf * 2.2)) / (tf + 1.2 * (0.25 + (0.75 * bag.length) / avg)) : s;
      }, 0);
      return { doc, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
