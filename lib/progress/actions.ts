import type { HomeworkEntry, LessonProgress, Profile, ProgressState, Stage } from "./types";

/** Pure state changes. Every one takes the old state and returns a new one. */

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const freshLesson = (now: Date): LessonProgress => ({
  startedAt: now.toISOString(),
  completedAt: null,
  stages: [],
  quiz: null,
  homework: null,
});

export const emptyHomework = (minutes = 0): HomeworkEntry => ({
  ratings: {},
  description: "",
  reflection: [],
  link: "",
  images: [],
  minutes,
  submittedAt: null,
});

function withLesson(s: ProgressState, slug: string, now: Date, change: (l: LessonProgress) => LessonProgress): ProgressState {
  return { ...s, lessons: { ...s.lessons, [slug]: change(s.lessons[slug] ?? freshLesson(now)) } };
}

export function addMinutes(s: ProgressState, minutes: number, now = new Date()): ProgressState {
  const key = dayKey(now);
  return { ...s, days: { ...s.days, [key]: Math.round(((s.days[key] ?? 0) + minutes) * 10) / 10 } };
}

export const setProfile = (s: ProgressState, profile: Profile): ProgressState => ({ ...s, profile });

export const updateSettings = (s: ProgressState, patch: Partial<ProgressState["settings"]>): ProgressState => ({
  ...s,
  settings: { ...s.settings, ...patch },
});

export function markStage(s: ProgressState, slug: string, stage: Stage, minutes: number, now = new Date()): ProgressState {
  if (s.lessons[slug]?.stages.includes(stage)) return s;
  const next = withLesson(s, slug, now, (l) => ({ ...l, stages: [...l.stages, stage] }));
  return addMinutes(next, minutes, now);
}

export function recordQuiz(s: ProgressState, slug: string, correct: number, total: number, now = new Date()): ProgressState {
  return withLesson(s, slug, now, (l) => ({
    ...l,
    quiz: { correct: Math.max(correct, l.quiz?.correct ?? 0), total },
  }));
}

export function saveHomework(s: ProgressState, slug: string, entry: HomeworkEntry, now = new Date()): ProgressState {
  return withLesson(s, slug, now, (l) => ({ ...l, homework: entry }));
}

/** Handing in homework completes the lesson. That is the only way to complete it. */
export function submitHomework(s: ProgressState, slug: string, entry: HomeworkEntry, now = new Date()): ProgressState {
  const first = !s.lessons[slug]?.homework?.submittedAt;
  const next = withLesson(s, slug, now, (l) => ({
    ...l,
    stages: l.stages.includes("homework") ? l.stages : [...l.stages, "homework"],
    homework: { ...entry, submittedAt: now.toISOString() },
    completedAt: l.completedAt ?? now.toISOString(),
  }));
  return first ? addMinutes(next, entry.minutes, now) : next;
}

export function recordDrill(s: ProgressState, id: string, score: number, now = new Date()): ProgressState {
  const old = s.drills[id] ?? { attempts: 0, best: 0, recent: [] };
  const next: ProgressState = {
    ...s,
    drills: {
      ...s.drills,
      [id]: {
        attempts: old.attempts + 1,
        best: Math.max(old.best, score),
        recent: [...old.recent, score].slice(-20),
      },
    },
  };
  return addMinutes(next, 0.2, now);
}
