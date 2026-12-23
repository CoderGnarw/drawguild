import { KINDS, type Kind } from "./types";

/**
 * Reads posts that were written with our GitHub issue forms. GitHub turns a
 * form into Markdown: "### Label", an empty line, then the answer.
 */
export const FORM_LABELS = {
  topic: "Lesson or topic",
  talk: "What's on your mind?",
  picture: "Your picture",
  worked: "What did you try?",
  question: "What do you want to know?",
  outcome: "What will people be able to do afterward?",
  outline: "What happens in the lesson?",
  about: "Who are you?",
} as const;

export interface FormPost {
  kind: Kind | null;
  topic: string;
  body: string;
  images: string[];
}

const IMAGE = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)|<img\b[^>]*?\bsrc=["'](https?:\/\/[^"'\s]+)["'][^>]*>/gi;

export function takeImages(markdown: string): { text: string; images: string[] } {
  const images: string[] = [];
  const text = markdown.replace(IMAGE, (_, a?: string, b?: string) => {
    images.push((a ?? b)!);
    return "";
  });
  return { text: text.replace(/<!--[\s\S]*?-->/g, "").replace(/\n{3,}/g, "\n\n").trim(), images };
}

export function parseForm(markdown: string): FormPost {
  const { text, images } = takeImages(markdown.replace(/\r\n/g, "\n"));
  const parts = text.split(/^### (.+)$/m);
  if (parts.length < 3) return { kind: null, topic: "general", body: text, images };

  const answers = new Map<string, string>();
  for (let i = 1; i < parts.length; i += 2) {
    const answer = parts[i + 1].trim();
    answers.set(parts[i].trim(), answer === "_No response_" ? "" : answer);
  }
  const kind: Kind | null = answers.has(FORM_LABELS.picture) ? "artwork" : answers.has(FORM_LABELS.outline) ? "lesson" : answers.has(FORM_LABELS.talk) ? "talk" : null;
  const topic = cleanTopic(answers.get(FORM_LABELS.topic) ?? "");
  const body = [...answers]
    .filter(([label, a]) => a && label !== FORM_LABELS.topic)
    .map(([label, a]) => (label === FORM_LABELS.talk || label === FORM_LABELS.picture ? a : `**${label}**\n${a}`))
    .join("\n\n");
  return { kind, topic, body, images };
}

export const cleanTopic = (t: string) => (/^(lesson:)?[a-z0-9-]{1,80}$/.test(t.trim()) ? t.trim() : "general");

export const kindFromLabels = (labels: string[]): Kind | null => KINDS.find((k) => labels.includes(`community: ${k}`)) ?? null;
