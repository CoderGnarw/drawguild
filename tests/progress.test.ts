import { describe, expect, it } from "vitest";
import type { LessonSummary } from "@/lib/content/read";
import { buildPath, nextLesson, pathCompletion } from "@/lib/path/build-path";
import { addMinutes, emptyHomework, markStage, recordDrill, recordQuiz, setProfile, submitHomework } from "@/lib/progress/actions";
import { daysSincePractice, earnedMilestones, lessonStatus, overallLevel, points, skillLevel, streak } from "@/lib/progress/derive";
import { emptyProgress, progressSchema, type Profile, type ProgressState } from "@/lib/progress/types";

const lesson = (slug: string, over: Partial<LessonSummary> = {}): LessonSummary => ({
  title: slug, slug, description: "", track: "fundamentals", part: "part-one-basics", kind: "lesson", medium: "both",
  level: "beginner", duration: 10, order: 0, prerequisites: [], skills: ["line"], tags: [], homeworkTitle: "", homeworkMinutes: 20, ...over,
});
const lessons = [
  lesson("setup", { part: "part-zero-getting-started" }),
  lesson("lines"),
  lesson("boxes", { prerequisites: ["lines"] }),
  lesson("manga-heads", { track: "manga", part: undefined }),
];
const profile: Profile = { goal: "manga", medium: "classic", experience: "never", hoursPerWeek: 3, budget: "zero" };
const finish = (s: ProgressState, slug: string, now = new Date()) => submitHomework(s, slug, emptyHomework(20), now);

describe("progress", () => {
  it("only homework completes a lesson", () => {
    let s = markStage(emptyProgress, "lines", "concept", 5);
    s = markStage(s, "lines", "practice", 5);
    expect(lessonStatus(s, lessons[1])).toBe("started");
    s = finish(s, "lines");
    expect(lessonStatus(s, lessons[1])).toBe("done");
  });

  it("does not count the same stage or resubmitted homework twice", () => {
    const now = new Date(2026, 11, 23);
    let s = markStage(emptyProgress, "lines", "concept", 5, now);
    s = markStage(s, "lines", "concept", 5, now);
    s = finish(finish(s, "lines", now), "lines", now);
    expect(s.days["2026-12-23"]).toBe(25);
  });

  it("keeps the best quiz result", () => {
    const s = recordQuiz(recordQuiz(emptyProgress, "lines", 4, 5), "lines", 2, 5);
    expect(s.lessons.lines.quiz).toEqual({ correct: 4, total: 5 });
  });

  it("marks lessons as early when prerequisites are open, but never locks", () => {
    expect(lessonStatus(emptyProgress, lessons[2])).toBe("early");
    expect(lessonStatus(finish(emptyProgress, "lines"), lessons[2])).toBe("ready");
  });

  it("counts streaks across a month boundary and forgives an unfinished today", () => {
    let s = emptyProgress;
    for (const d of [30, 31]) s = addMinutes(s, 5, new Date(2026, 9, d));
    s = addMinutes(s, 5, new Date(2026, 10, 1));
    expect(streak(s, new Date(2026, 10, 1, 23))).toBe(3);
    expect(streak(s, new Date(2026, 10, 2, 8))).toBe(3);
    expect(streak(s, new Date(2026, 10, 3, 8))).toBe(0);
    expect(daysSincePractice(s, new Date(2026, 10, 4))).toBe(3);
  });

  it("limits drill history and points", () => {
    let s = emptyProgress;
    for (let i = 0; i < 80; i++) s = recordDrill(s, "line", i);
    expect(s.drills.line).toMatchObject({ attempts: 80, best: 79 });
    expect(s.drills.line.recent).toHaveLength(20);
    expect(points(s)).toBe(50);
  });

  it("produces state that survives a round trip through storage", () => {
    const s = finish(recordDrill(setProfile(emptyProgress, profile), "line", 80), "lines");
    expect(progressSchema.parse(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it("levels", () => {
    expect(skillLevel(0, 5)).toBeNull();
    expect(skillLevel(1, 6)).toBe("beginner");
    expect(skillLevel(3, 6)).toBe("intermediate");
    expect(skillLevel(6, 6)).toBe("advanced");
    expect(overallLevel(finish(finish(emptyProgress, "lines"), "boxes"), lessons)).toBe("intermediate");
  });

  it("awards a part milestone only when the whole part is done", () => {
    const find = (s: ProgressState) => earnedMilestones(s, lessons).find((m) => m.milestone.id === "basics")!;
    expect(find(finish(emptyProgress, "lines"))).toMatchObject({ done: 1, total: 2, earned: false });
    expect(find(finish(finish(emptyProgress, "lines"), "boxes")).earned).toBe(true);
  });
});

describe("learning path", () => {
  it("puts the core first, then the chosen track", () => {
    const path = buildPath(lessons, profile);
    expect(path.core).toHaveLength(3);
    expect(path.track.map((l) => l.slug)).toEqual(["manga-heads"]);
    expect(buildPath(lessons, null).track).toEqual([]);
  });

  it("sends beginners to setup and experienced people to lines", () => {
    const beginner = setProfile(emptyProgress, profile);
    expect(nextLesson(buildPath(lessons, profile), beginner)?.slug).toBe("setup");
    const pro = { ...profile, experience: "experienced" as const };
    expect(nextLesson(buildPath(lessons, pro), setProfile(emptyProgress, pro))?.slug).toBe("lines");
  });

  it("prefers the lesson that is already open", () => {
    const s = markStage(setProfile(emptyProgress, profile), "boxes", "concept", 1);
    expect(nextLesson(buildPath(lessons, profile), s)?.slug).toBe("boxes");
  });

  it("comes back to skipped setup lessons at the end", () => {
    const pro = { ...profile, goal: "fundamentals" as const, experience: "experienced" as const };
    let s = setProfile(emptyProgress, pro);
    s = finish(finish(s, "lines"), "boxes");
    const path = buildPath(lessons, pro);
    expect(nextLesson(path, s)?.slug).toBe("setup");
    expect(pathCompletion(path, s)).toEqual({ done: 2, total: 3, percent: 67 });
    expect(nextLesson(path, finish(s, "setup"))).toBeUndefined();
  });

  it("adds the lessons for the learner's own tools", () => {
    const all = [...lessons, lesson("layers", { track: "digital-art", part: undefined, medium: "digital" }), lesson("charcoal", { track: "classic-art", part: undefined, medium: "classic" })];
    const method = (medium: Profile["medium"]) => buildPath(all, { ...profile, medium }).method.map((l) => l.slug);
    expect(method("digital")).toEqual(["layers"]);
    expect(method("classic")).toEqual(["charcoal"]);
    expect(method("both")).toEqual(["layers", "charcoal"]);
    expect(method("undecided")).toEqual([]);
  });

  it("does not ask for a digital lesson before it gives a paper person the milestone", () => {
    const all = [...lessons, lesson("tablet-setup", { part: "part-zero-getting-started", medium: "digital" })];
    const s = finish(setProfile(emptyProgress, { ...profile, medium: "classic" }), "setup");
    expect(earnedMilestones(s, all).find((m) => m.milestone.part === "part-zero-getting-started")).toMatchObject({ done: 1, total: 1, earned: true });
  });
});
