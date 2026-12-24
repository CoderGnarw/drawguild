import { readdirSync } from "node:fs";
import path from "node:path";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { diagramNames } from "@/components/diagrams";
import { METHODS, methods, methodTracks, milestones, parts } from "@/lib/config/curriculum";
import { readContent, readLesson, summarize } from "@/lib/content/read";
import { recommendedGuides } from "@/lib/path/build-path";
import { lessonGroups } from "@/lib/path/groups";
import { GOALS } from "@/lib/progress/types";
import { optionOrder } from "@/lib/content/shuffle";

/**
 * Run this before you open a pull request: `npm run check:content`.
 * It fails with the name of the file and what to fix.
 */
const library = readContent();
const terms = new Set(library.glossary.map((g) => g.id));
const diagrams = new Set<string>(diagramNames);
const pictures = new Set(Object.keys(library.pictures));
const slugs = new Set(library.lessons.map((l) => l.meta.slug));

const COMPONENTS = new Set([
  "Concept", "Demonstration", "Think", "Practice", "Fig", "Deeper", "Watch", "Why", "Predict", "Reflect", "Video", "Term", "Pic", "Pics", "PracticeCanvas",
  "LineDrill", "EllipseDrill", "BoxLab", "FixTheBox", "PerspectiveLab", "CylinderLab", "ContourLab", "IntersectionLab", "LightLab", "ValueSort", "ValueMatch", "Timer",
]);
const INTERACTIVE = /<(PracticeCanvas|LineDrill|EllipseDrill|BoxLab|FixTheBox|PerspectiveLab|CylinderLab|ContourLab|IntersectionLab|LightLab|ValueSort|ValueMatch|Timer)\b/;

async function checkMdx(source: string) {
  await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm], development: false });
  for (const [, name] of source.matchAll(/<([A-Z]\w*)/g)) expect(COMPONENTS, `unknown component <${name}>`).toContain(name);
  for (const [, name] of source.matchAll(/<Fig name="([^"]+)"/g)) expect(diagrams, `unknown diagram "${name}"`).toContain(name);
  for (const [, name] of source.matchAll(/<Pic name="([^"]+)"/g)) expect(pictures, `"${name}" is not in content/pictures.yaml`).toContain(name);
  for (const [, id] of source.matchAll(/<Term id="([^"]+)"/g)) expect(terms, `"${id}" is not in the glossary`).toContain(id);
  for (const [, href] of source.matchAll(/\]\(\/learn\/([a-z0-9-]+)/g)) expect(slugs, `link to unknown lesson "${href}"`).toContain(href);
}

describe.each(library.lessons.map((l) => [l.meta.slug, l] as const))("lesson %s", (_, lesson) => {
  it("follows the golden template", async () => {
    const order = ["<Concept", "<Demonstration", "<Think", "<Practice>"].map((t) => lesson.source.indexOf(t));
    expect(order.every((n) => n >= 0), "needs Concept, Demonstration, Think and Practice").toBe(true);
    expect([...order].sort((a, b) => a - b), "sections are out of order").toEqual(order);
    await checkMdx(lesson.source);
  });

  it("is active, not a lecture", () => {
    const [think, practice] = [lesson.source.split("<Think")[1].split("</Think>")[0], lesson.source.split("<Practice>")[1]];
    expect(think, "Think needs a Predict, Reflect or Why").toMatch(/<(Predict|Reflect|Why)\b/);
    expect(lesson.source, "needs at least one Why prompt").toMatch(/<Why\b/);
    expect(practice.length, "Practice is too thin").toBeGreaterThan(150);
    expect(lesson.source, "needs a picture, a diagram or a video").toMatch(/<(Pic|Fig|Video)\b/);
    if (lesson.meta.track === "fundamentals") expect(practice, "Practice needs something to do on the page").toMatch(INTERACTIVE);
  });

  it("has pictures that people see without opening an answer", () => {
    if (lesson.meta.picture) expect(pictures, `"${lesson.meta.picture}" is not in content/pictures.yaml`).toContain(lesson.meta.picture);
    if (lesson.meta.track === "community") return;
    expect(lesson.meta.picture, "needs a cover, for example `picture: durer-hands`").toBeTruthy();
    const open = lesson.source.replace(/<(Why|Predict|Reflect|Deeper)\b[\s\S]*?<\/\1>/g, "");
    expect([...open.matchAll(/<(?:Pic|Fig) /g)].length, "needs at least three pictures or diagrams outside of closed answers").toBeGreaterThanOrEqual(3);
  });

  it("shows a picture before it asks about it", () => {
    for (const m of lesson.source.matchAll(/<(?:Predict|Reflect) q="Look at (?:this|these) /g)) {
      expect(lesson.source.slice(0, m.index).trimEnd(), "answers stay closed at first, so put the picture above the question").toMatch(/(<\/Pic>|<\/Fig>|<Fig [^>]*\/>)$/);
    }
  });

  it("uses known diagrams in the quiz", () => {
    for (const q of lesson.quiz) if (q.type === "choice" && q.diagram) expect(diagrams).toContain(q.diagram);
  });

  it("has enough text to teach something", () => {
    const words = lesson.sections.flatMap((s) => s.paragraphs).join(" ").split(" ").length;
    expect(words).toBeGreaterThan(180);
  });
});

it("has a lesson template that passes its own rules", async () => {
  const template = readLesson(path.join(process.cwd(), "docs/lesson-template/my-lesson.mdx"));
  await checkMdx(template.source);
  expect(template.source).toMatch(INTERACTIVE);
});

describe("the library as a whole", () => {
  it("has guides that render", async () => {
    for (const g of library.guides) await checkMdx(g.source);
  });

  it("covers every lesson and part the milestones promise", () => {
    for (const m of milestones) {
      for (const s of m.lessons ?? []) expect(slugs, `milestone ${m.id}`).toContain(s);
      if (m.part) expect(library.lessons.some((l) => l.meta.part === m.part)).toBe(true);
    }
    for (const p of parts) expect(library.lessons.some((l) => l.meta.part === p.id), p.title).toBe(true);
  });

  it("puts prerequisites before the lessons that need them", () => {
    const position = new Map(library.lessons.map((l, i) => [l.meta.slug, i]));
    for (const l of library.lessons) for (const p of l.meta.prerequisites) expect(position.get(p)!, `${l.meta.slug} comes before ${p}`).toBeLessThan(position.get(l.meta.slug)!);
  });

  it("has every guide onboarding recommends", () => {
    const guides = new Set(library.guides.map((g) => g.meta.slug));
    for (const goal of GOALS) for (const medium of ["digital", "classic", "both", "undecided"] as const) {
      for (const slug of recommendedGuides({ goal, medium, experience: "never", hoursPerWeek: 3, budget: "zero" })) expect(guides).toContain(slug);
    }
  });

  it("cannot be passed by guessing the position", () => {
    const questions = library.lessons.flatMap((l) => l.quiz);
    const places = [0, 0, 0, 0];
    let four = 0;
    for (const q of questions) if (q.type === "choice" && q.options.length === 4) {
      four++;
      places[optionOrder(q.question, 4).indexOf(q.answer)]++;
    }
    for (const n of places) expect(n / four).toBeLessThan(0.4);
    const statements = questions.filter((q) => q.type === "truefalse");
    const share = statements.filter((q) => q.answer === true).length / statements.length;
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.65);
  });

  it("has a file, a thumbnail and a use for every picture", () => {
    const files = (dir: string) => readdirSync(path.join(process.cwd(), dir)).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort();
    expect(files("public/art")).toEqual([...pictures].sort());
    expect(files("public/art/small")).toEqual([...pictures].sort());
    const used = new Set([
      ...Object.values(methods).map((m) => m.picture),
      ...library.lessons.flatMap((l) => [l.meta.picture ?? "", ...[...l.source.matchAll(/<Pic name="([^"]+)"/g)].map((m) => m[1])]),
    ]);
    expect([...pictures].filter((p) => !used.has(p)), "not used anywhere").toEqual([]);
  });

  it("shows every lesson behind the right door", () => {
    const lessons = library.lessons.map(summarize);
    const shown = (method: (typeof METHODS)[number]) => {
      const { own, core, tracks } = lessonGroups(lessons, method);
      return [...own, ...core, ...tracks].flatMap((g) => g.lessons.map((l) => l.slug)).sort();
    };
    expect(shown("both")).toEqual([...slugs].sort());
    for (const [method, other] of [["classic", "digital"], ["digital", "classic"]] as const) {
      expect(shown(method)).toEqual(lessons.filter((l) => l.medium !== other).map((l) => l.slug).sort());
    }
    for (const t of methodTracks) expect(lessons.filter((l) => l.track === t.id).every((l) => l.medium === t.medium), t.title).toBe(true);
  });

  it("has a blunt list of what not to buy", () => {
    expect(library.guides.some((g) => g.meta.kind === "avoid")).toBe(true);
  });
});
