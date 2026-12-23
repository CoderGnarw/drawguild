import { z } from "zod";

export const GOALS = ["fundamentals", "manga", "comic", "illustration", "concept-art", "realism", "color-painting"] as const;
export type Goal = (typeof GOALS)[number];

export const profileSchema = z.object({
  goal: z.enum(GOALS),
  medium: z.enum(["digital", "classic", "both", "undecided"]),
  experience: z.enum(["never", "doodling", "self-taught", "experienced"]),
  hoursPerWeek: z.number().min(0.5).max(60),
  budget: z.enum(["zero", "budget", "mid", "pro"]),
});
export type Profile = z.infer<typeof profileSchema>;

export const STAGES = ["concept", "demo", "think", "practice", "homework"] as const;
export type Stage = (typeof STAGES)[number];

export const ratingSchema = z.enum(["yes", "partly", "no"]);
export type Rating = z.infer<typeof ratingSchema>;

const homeworkEntry = z.object({
  ratings: z.record(z.string(), ratingSchema),
  description: z.string(),
  reflection: z.array(z.string()),
  link: z.string(),
  /** Keys into the blob store. */
  images: z.array(z.string()),
  minutes: z.number(),
  submittedAt: z.string().nullable(),
});
export type HomeworkEntry = z.infer<typeof homeworkEntry>;

export const lessonProgressSchema = z.object({
  startedAt: z.string(),
  completedAt: z.string().nullable(),
  stages: z.array(z.enum(STAGES)),
  quiz: z.object({ correct: z.number(), total: z.number() }).nullable(),
  homework: homeworkEntry.nullable(),
});
export type LessonProgress = z.infer<typeof lessonProgressSchema>;

export const drillSchema = z.object({
  attempts: z.number(),
  best: z.number(),
  recent: z.array(z.number()),
});
export type DrillRecord = z.infer<typeof drillSchema>;

export const progressSchema = z.object({
  version: z.literal(1),
  profile: profileSchema.nullable(),
  lessons: z.record(z.string(), lessonProgressSchema),
  drills: z.record(z.string(), drillSchema),
  /** Minutes practiced, per local calendar day (yyyy-mm-dd). */
  days: z.record(z.string(), z.number()),
  settings: z.object({
    tutor: z.boolean(),
    theme: z.enum(["system", "light", "dark"]),
  }),
});
export type ProgressState = z.infer<typeof progressSchema>;

export const emptyProgress: ProgressState = {
  version: 1,
  profile: null,
  lessons: {},
  drills: {},
  days: {},
  settings: { tutor: true, theme: "system" },
};
