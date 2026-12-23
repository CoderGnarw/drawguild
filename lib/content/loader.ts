import "server-only";
import { cache } from "react";
import { readContent, type ContentLibrary } from "./read";

/** Server components call this. The files are read once per build or request. */
export const getLibrary = cache((): ContentLibrary => readContent());

export function getLesson(slug: string) {
  return getLibrary().lessons.find((l) => l.meta.slug === slug);
}

export function getGuide(slug: string) {
  return getLibrary().guides.find((g) => g.meta.slug === slug);
}

export type { ContentLibrary, Guide, Lesson, LessonSummary } from "./read";
