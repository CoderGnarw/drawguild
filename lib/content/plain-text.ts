/**
 * Turns lesson MDX into plain sentences, grouped by section. The tutor searches
 * these, so its answers always come from the lesson the learner is reading.
 */
export type SectionId = "concept" | "demo" | "think" | "practice";
export interface PlainSection {
  id: SectionId;
  paragraphs: string[];
}

const TAGS: Record<SectionId, string> = {
  concept: "Concept",
  demo: "Demonstration",
  think: "Think",
  practice: "Practice",
};

export function sectionSource(mdx: string, id: SectionId): string | null {
  const m = mdx.match(new RegExp(`<${TAGS[id]}[^>]*>([\\s\\S]*?)</${TAGS[id]}>`));
  return m ? m[1] : null;
}

export function toPlainSections(mdx: string): PlainSection[] {
  return (Object.keys(TAGS) as SectionId[]).map((id) => ({
    id,
    paragraphs: plainParagraphs(sectionSource(mdx, id) ?? ""),
  }));
}

export function plainParagraphs(src: string): string[] {
  return src
    .replace(/<Term[^>]*>([\s\S]*?)<\/Term>/g, "$1")
    // Prompts have an answer inside. The tutor must not give those away.
    .replace(/<(Why|Predict|Reflect)\b[\s\S]*?<\/\1>/g, "\n\n")
    .replace(/<[A-Z][A-Za-z]*\b[^>]*\/>/g, "\n\n")
    .replace(/<\/?[A-Za-z][^>]*>/g, "\n\n")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .replace(/^\s*#{1,6}\s+.*$/gm, "")
        .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\*([^*]+)\*/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((p) => p.length > 40 && !p.startsWith("|"));
}
