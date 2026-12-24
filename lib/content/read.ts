import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { PARTS, TRACKS } from "@/lib/config/curriculum";
import { toPlainSections, type PlainSection } from "./plain-text";
import {
  companionSchema,
  glossarySchema,
  guideFrontmatterSchema,
  lessonFrontmatterSchema,
  picturesSchema,
  type GlossaryEntry,
  type GuideFrontmatter,
  type Homework,
  type LessonFrontmatter,
  type PictureFile,
  type Question,
  type TutorScript,
} from "./schema";

export interface Lesson {
  meta: LessonFrontmatter;
  source: string;
  /** Repo-relative path, for "edit this page" links. */
  file: string;
  quiz: Question[];
  homework: Homework;
  tutor: TutorScript;
  sections: PlainSection[];
}

/** The part of a lesson that is cheap enough to send to every page. */
export type LessonSummary = Pick<
  LessonFrontmatter,
  "title" | "slug" | "description" | "track" | "part" | "kind" | "medium" | "level" | "duration" | "order" | "prerequisites" | "skills" | "tags" | "picture"
> & { homeworkTitle: string; homeworkMinutes: number };

export interface Guide {
  meta: GuideFrontmatter;
  source: string;
  file: string;
}

export interface ContentLibrary {
  lessons: Lesson[];
  guides: Guide[];
  glossary: GlossaryEntry[];
  /** Every picture in `public/art`, by name, and the books they come from. */
  pictures: PictureFile["pictures"];
  books: PictureFile["books"];
}

const ROOT = path.join(process.cwd(), "content");

function walk(dir: string, ext: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p, ext) : e.name.endsWith(ext) ? [p] : [];
    })
    .sort();
}

function check<T extends z.ZodType>(schema: T, data: unknown, where: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(`Content problem in ${where}\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

const rel = (file: string) => path.relative(process.cwd(), file).split(path.sep).join("/");

export function readLesson(file: string): Lesson {
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  const meta = check(lessonFrontmatterSchema, data, rel(file));

  const companions = new Set([meta.quiz, meta.homework, meta.aiTutor].map((r) => r.split("#")[0]));
  if (companions.size !== 1) {
    throw new Error(`Content problem in ${rel(file)}\nquiz, homework and aiTutor must live in one companion file.`);
  }
  const yamlFile = path.join(path.dirname(file), [...companions][0]);
  if (!fs.existsSync(yamlFile)) {
    throw new Error(`Content problem in ${rel(file)}\nCannot find the companion file ${rel(yamlFile)}.`);
  }
  const companion = check(companionSchema, parseYaml(fs.readFileSync(yamlFile, "utf8")), rel(yamlFile));

  return { meta, source: content, file: rel(file), ...companion, sections: toPlainSections(content) };
}

export function compareLessons(a: Pick<LessonFrontmatter, "track" | "part" | "order">, b: typeof a) {
  const track = TRACKS.indexOf(a.track) - TRACKS.indexOf(b.track);
  if (track) return track;
  const part = (a.part ? PARTS.indexOf(a.part) : 99) - (b.part ? PARTS.indexOf(b.part) : 99);
  return part || a.order - b.order;
}

export function readContent(root = ROOT): ContentLibrary {
  const mdx = walk(root, ".mdx");
  const guideFiles = mdx.filter((f) => rel(f).startsWith("content/equipment/"));
  const lessonFiles = mdx.filter((f) => !guideFiles.includes(f));

  const lessons = lessonFiles.map(readLesson).sort((a, b) => compareLessons(a.meta, b.meta));
  const guides = guideFiles
    .map((file): Guide => {
      const { data, content } = matter(fs.readFileSync(file, "utf8"));
      return { meta: check(guideFrontmatterSchema, data, rel(file)), source: content, file: rel(file) };
    })
    .sort((a, b) => a.meta.order - b.meta.order);
  const glossaryFile = path.join(root, "glossary.yaml");
  const glossary = check(glossarySchema, parseYaml(fs.readFileSync(glossaryFile, "utf8")), rel(glossaryFile)).sort((a, b) =>
    a.term.localeCompare(b.term),
  );

  const pictureFile = path.join(root, "pictures.yaml");
  const { pictures, books } = check(picturesSchema, parseYaml(fs.readFileSync(pictureFile, "utf8")), rel(pictureFile));

  const library = { lessons, guides, glossary, pictures, books };
  crossCheck(library);
  return library;
}

/** Rules that span files: unique slugs, prerequisites that exist, no cycles. */
function crossCheck({ lessons, guides, glossary, pictures, books }: ContentLibrary) {
  const problems: string[] = [];
  const bySlug = new Map<string, Lesson>();
  for (const l of lessons) {
    const other = bySlug.get(l.meta.slug);
    if (other) problems.push(`${l.file}: slug "${l.meta.slug}" is already used by ${other.file}`);
    bySlug.set(l.meta.slug, l);
    if (l.meta.track === "fundamentals" && !l.meta.part) problems.push(`${l.file}: fundamentals lessons need a "part"`);
    if (l.meta.track === "community" && !l.meta.author) problems.push(`${l.file}: community lessons need an "author"`);
  }
  const guideSlugs = new Set(guides.map((g) => g.meta.slug));
  for (const l of lessons) {
    for (const p of l.meta.prerequisites) {
      if (!bySlug.has(p)) problems.push(`${l.file}: unknown prerequisite "${p}"`);
    }
    if (l.meta.picture && !pictures[l.meta.picture]) problems.push(`${l.file}: unknown picture "${l.meta.picture}"`);
    for (const g of l.meta.gear) {
      if (!guideSlugs.has(g)) problems.push(`${l.file}: unknown equipment guide "${g}"`);
    }
  }
  for (const g of glossary) {
    if (g.lesson && !bySlug.has(g.lesson)) problems.push(`glossary "${g.id}": unknown lesson "${g.lesson}"`);
  }

  for (const [name, p] of Object.entries(pictures)) {
    if (p.book && !books[p.book]) problems.push(`picture "${name}": unknown book "${p.book}"`);
  }

  const state = new Map<string, "open" | "done">();
  const visit = (slug: string, trail: string[]) => {
    if (state.get(slug) === "done") return;
    if (state.get(slug) === "open") {
      problems.push(`prerequisites form a loop: ${[...trail, slug].join(" -> ")}`);
      return;
    }
    state.set(slug, "open");
    bySlug.get(slug)?.meta.prerequisites.forEach((p) => visit(p, [...trail, slug]));
    state.set(slug, "done");
  };
  bySlug.forEach((_, slug) => visit(slug, []));

  if (problems.length) throw new Error(`Content problems:\n- ${problems.join("\n- ")}`);
}

export function summarize(l: Lesson): LessonSummary {
  const { title, slug, description, track, part, kind, medium, level, duration, order, prerequisites, skills, tags, picture } = l.meta;
  return {
    title, slug, description, track, part, kind, medium, level, duration, order, prerequisites, skills, tags, picture,
    homeworkTitle: l.homework.title,
    homeworkMinutes: l.homework.minutes,
  };
}
