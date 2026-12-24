import { z } from "zod";
import { LEVELS, MEDIA, PARTS, SKILLS, TRACKS, type SkillId } from "@/lib/config/curriculum";

/**
 * The contract between content authors and the app. If a file breaks one of
 * these rules the build fails with a message naming the file and the field.
 */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use lowercase-words-with-dashes");
const isoDate = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.date()])
  .transform((d) => (typeof d === "string" ? d : d.toISOString().slice(0, 10)));

const skillIds = Object.keys(SKILLS) as [SkillId, ...SkillId[]];

export const resourceSchema = z.strictObject({
  type: z.enum(["video", "forum", "article", "book"]),
  title: z.string().min(3),
  url: z.url(),
  /** Who made it. Always credit the source. */
  source: z.string().min(2),
  license: z.string().min(2),
  note: z.string().optional(),
});
export type Resource = z.infer<typeof resourceSchema>;

/** `my-lesson.yaml#quiz`: a file next to the MDX file, and a key inside it. */
const reference = (key: "quiz" | "homework" | "tutor") =>
  z.string().regex(new RegExp(`^[a-z0-9-]+\\.yaml#${key}$`), `must look like my-lesson.yaml#${key}`);

export const lessonFrontmatterSchema = z.strictObject({
  title: z.string().min(3).max(80),
  slug,
  description: z.string().min(20).max(220),
  track: z.enum(TRACKS),
  part: z.enum(PARTS).optional(),
  kind: z.enum(["lesson", "challenge"]).default("lesson"),
  medium: z.enum(MEDIA),
  level: z.enum(LEVELS),
  /** Minutes to read and practice, without homework. */
  duration: z.number().int().min(3).max(240),
  order: z.number().int().min(0),
  prerequisites: z.array(slug).default([]),
  skills: z.array(z.enum(skillIds)).min(1),
  tags: z.array(z.string()).default([]),
  /** Equipment guides that matter for this lesson. */
  gear: z.array(slug).default([]),
  /** A name from `content/pictures.yaml`. Shown small in the list of lessons. */
  picture: slug.optional(),
  /** Required for community lessons, optional for the core. */
  author: z.string().optional(),
  resources: z.array(resourceSchema).default([]),
  quiz: reference("quiz"),
  homework: reference("homework"),
  aiTutor: reference("tutor"),
});
export type LessonFrontmatter = z.infer<typeof lessonFrontmatterSchema>;

/* ---------- Quiz ---------- */

export const questionSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("choice"),
    question: z.string(),
    /** Optional diagram, which turns this into a "spot the mistake" question. */
    diagram: z.string().optional(),
    options: z.array(z.string()).min(2).max(5),
    answer: z.number().int().min(0),
    why: z.string(),
  }),
  z.strictObject({
    type: z.literal("truefalse"),
    question: z.string(),
    answer: z.boolean(),
    why: z.string(),
  }),
  z.strictObject({
    type: z.literal("order"),
    question: z.string(),
    /** Written in the correct order. The app shuffles them. */
    items: z.array(z.string()).min(3).max(7),
    why: z.string(),
  }),
  z.strictObject({
    type: z.literal("match"),
    question: z.string(),
    pairs: z.array(z.strictObject({ left: z.string(), right: z.string() })).min(3).max(6),
    why: z.string(),
  }),
]);
export type Question = z.infer<typeof questionSchema>;

export const quizSchema = z
  .array(questionSchema)
  .min(2)
  .superRefine((qs, ctx) => {
    qs.forEach((q, i) => {
      if (q.type === "choice" && q.answer >= q.options.length) {
        ctx.addIssue({ code: "custom", path: [i, "answer"], message: "answer points past the last option" });
      }
    });
  });

/* ---------- Homework ---------- */

export const homeworkSchema = z.strictObject({
  title: z.string(),
  /** Realistic minutes for the whole assignment. */
  minutes: z.number().int().min(5),
  tasks: z
    .array(
      z.strictObject({
        kind: z.enum(["drill", "creative"]),
        title: z.string(),
        steps: z.array(z.string()).min(1),
      }),
    )
    .min(1),
  /** What to look for in your own work, and what to do when it is missing. */
  rubric: z
    .array(z.strictObject({ id: slug, check: z.string(), fix: z.string() }))
    .min(3)
    .max(7),
  reflect: z.array(z.string()).min(1),
});
export type Homework = z.infer<typeof homeworkSchema>;

/* ---------- Tutor ---------- */

export const tutorScriptSchema = z.strictObject({
  welcome: z.string(),
  tips: z.array(z.string()).min(2),
  mistakes: z
    .array(
      z.strictObject({
        sign: z.string(),
        fix: z.string(),
        keywords: z.array(z.string()).min(1),
      }),
    )
    .min(2),
  /** Hint ladders: vague, then specific, then a worked example. */
  hints: z
    .array(
      z.strictObject({
        about: z.string(),
        keywords: z.array(z.string()).min(1),
        ladder: z.array(z.string()).length(3),
        review: z.enum(["concept", "demo", "think", "practice"]),
      }),
    )
    .min(1),
  qa: z
    .array(z.strictObject({ q: z.string(), keywords: z.array(z.string()).min(1), a: z.string() }))
    .default([]),
  praise: z.array(z.string()).min(1),
});
export type TutorScript = z.infer<typeof tutorScriptSchema>;

export const companionSchema = z.strictObject({
  quiz: quizSchema,
  homework: homeworkSchema,
  tutor: tutorScriptSchema,
});

/* ---------- Equipment ---------- */

export const TIERS = ["zero", "budget", "mid", "pro"] as const;
export type Tier = (typeof TIERS)[number];
export const tierLabel: Record<Tier, string> = {
  zero: "Zero cost",
  budget: "Budget",
  mid: "Mid-range",
  pro: "Pro",
};

export const guideFrontmatterSchema = z
  .strictObject({
    title: z.string().min(3),
    slug,
    description: z.string().min(20).max(220),
    medium: z.enum(MEDIA),
    kind: z.enum(["essentials", "guide", "avoid"]),
    order: z.number().int(),
    /** When a human last checked the parts that go out of date. */
    reviewed: isoDate,
    tiers: z
      .array(
        z.strictObject({
          tier: z.enum(TIERS),
          pick: z.string(),
          why: z.string(),
          cost: z.string(),
        }),
      )
      .default([]),
    communityTips: z.array(z.strictObject({ tip: z.string(), by: z.string() })).default([]),
  })
  .refine((g) => g.kind === "avoid" || TIERS.every((t) => g.tiers.some((x) => x.tier === t)), {
    message: "guides need all four tiers: zero, budget, mid, pro",
    path: ["tiers"],
  });
export type GuideFrontmatter = z.infer<typeof guideFrontmatterSchema>;

/* ---------- Glossary ---------- */

export const glossarySchema = z.array(
  z.strictObject({
    id: slug,
    term: z.string(),
    short: z.string().max(240),
    more: z.string().optional(),
    lesson: slug.optional(),
  }),
);
export type GlossaryEntry = z.infer<typeof glossarySchema>[number];

/* ---------- Pictures ---------- */

export const picturesSchema = z.strictObject({
  /** The books the pictures were scanned from. */
  books: z.record(slug, z.strictObject({ title: z.string(), author: z.string(), year: z.number().int(), url: z.url() })),
  pictures: z.record(
    slug,
    z.strictObject({
      /** What somebody would miss who can't see it. */
      alt: z.string().min(20),
      /** Who made the picture. */
      by: z.string().optional(),
      title: z.string().optional(),
      /** Missing for pictures that were made for this school. */
      book: slug.optional(),
      /** Width and height in pixels. */
      size: z.tuple([z.number().int(), z.number().int()]),
    }),
  ),
});
export type PictureFile = z.infer<typeof picturesSchema>;
export type Picture = PictureFile["pictures"][string];
