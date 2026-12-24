/**
 * The shape of the school. Lessons themselves are MDX files in `content/`;
 * this file only names the parts, tracks, skills and milestones they plug into.
 */

export const TRACKS = [
  "fundamentals",
  "classic-art",
  "digital-art",
  "manga",
  "comic",
  "illustration",
  "concept-art",
  "realism",
  "color-painting",
  "advanced",
  "community",
] as const;
export type TrackId = (typeof TRACKS)[number];

export const PARTS = [
  "part-zero-getting-started",
  "part-one-basics",
  "part-two-construction",
  "part-three-form-light",
  "part-four-figure",
  "part-five-composition",
] as const;
export type PartId = (typeof PARTS)[number];

export const LEVELS = ["beginner", "intermediate", "advanced", "pro"] as const;
export type Level = (typeof LEVELS)[number];
export const levelLabel: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  pro: "Pro",
};

export const MEDIA = ["digital", "classic", "both"] as const;
export type Medium = (typeof MEDIA)[number];

/** The three doors on the lessons page. Each one leads to `/path/<id>`. */
export const METHODS = ["classic", "both", "digital"] as const;
export type Method = (typeof METHODS)[number];
export const isMethod = (x: string): x is Method => (METHODS as readonly string[]).includes(x);
export const methods: Record<Method, { label: string; summary: string; picture: string }> = {
  classic: { label: "Classic Art", summary: "Pencil, ink, charcoal and paint on real paper.", picture: "choose-classic" },
  both: { label: "Both Methods", summary: "Every lesson. The basics are the same on paper and on a screen.", picture: "choose-both" },
  digital: { label: "Digital Art", summary: "Layers, brushes, clean line art and painting on a tablet.", picture: "choose-digital" },
};

export const SKILLS = {
  habits: "Practice habits",
  line: "Line control",
  ellipse: "Ellipses",
  form: "Thinking in 3D",
  construction: "Construction",
  perspective: "Perspective",
  texture: "Texture",
  observation: "Observation",
  value: "Value",
  light: "Light and shadow",
  figure: "The human figure",
  composition: "Composition",
  design: "Design and story",
  color: "Color",
} as const;
export type SkillId = keyof typeof SKILLS;

export interface PartInfo {
  id: PartId;
  number: string;
  title: string;
  summary: string;
  /** Topics that are planned but not written yet. Shown honestly as upcoming. */
  upcoming?: string[];
}

export const parts: PartInfo[] = [
  {
    id: "part-zero-getting-started",
    number: "Zero",
    title: "Before you draw",
    summary: "What to buy (almost nothing), how to sit, and how to practice so that it sticks.",
  },
  {
    id: "part-one-basics",
    number: "One",
    title: "The basics",
    summary: "Lines, ellipses, boxes, contour, texture. The alphabet of everything that follows.",
  },
  {
    id: "part-two-construction",
    number: "Two",
    title: "Construction and space",
    summary: "Perspective, intersecting forms, and building real things out of simple ones.",
  },
  {
    id: "part-three-form-light",
    number: "Three",
    title: "Form, light and value",
    summary: "How light describes a form, and how to say it with a handful of greys.",
  },
  {
    id: "part-four-figure",
    number: "Four",
    title: "The human figure",
    summary: "Gesture, proportion, landmarks. From watching people to inventing them.",
    upcoming: ["The skeleton: landmarks under the skin", "Ribcage and pelvis as boxes", "Hands", "Anatomy for artists"],
  },
  {
    id: "part-five-composition",
    number: "Five",
    title: "Composition and invention",
    summary: "Arranging a picture so that it says something, then making it up from your head.",
    upcoming: ["Leading the eye", "Storytelling with light"],
  },
];

export interface TrackInfo {
  id: TrackId;
  title: string;
  summary: string;
  upcoming: string[];
}

/** Lessons that only make sense with one kind of tool. */
export const methodTracks: (TrackInfo & { medium: "classic" | "digital" })[] = [
  {
    id: "classic-art",
    medium: "classic",
    title: "Classic Art",
    summary: "One lesson for each material: what it does well, how to handle it, and how to fix it.",
    upcoming: ["Colored pencils", "Gouache", "Acrylic paint", "Oil paint"],
  },
  {
    id: "digital-art",
    medium: "digital",
    title: "Digital Art",
    summary: "The tools every drawing program shares. Learn them once, use them in any program.",
    upcoming: ["Blending modes for light and shadow", "Making your own brushes", "File sizes, color and print"],
  },
];

export const styleTracks: TrackInfo[] = [
  {
    id: "manga",
    title: "Manga and anime",
    summary: "Heads that stay solid when they turn, expressions, clean line art, page basics.",
    upcoming: ["Eyes and expressions", "Hair as ribbons of form", "Character design sheets", "Panel basics, right to left"],
  },
  {
    id: "comic",
    title: "Comics and sequential art",
    summary: "Panels, page flow, pacing, and lettering that people actually read in order.",
    upcoming: ["Shots and camera angles", "Pacing a scene", "Lettering basics", "From script to page"],
  },
  {
    id: "illustration",
    title: "Illustration",
    summary: "Characters, places and one clear story in a single image.",
    upcoming: ["Characters in an environment", "Color scripts for a single image", "From sketch to finish"],
  },
  {
    id: "concept-art",
    title: "Concept art",
    summary: "Designing things that do not exist yet, and explaining them to a team.",
    upcoming: ["Iterating on a design", "Props with a function", "Environment design", "Presenting a design sheet"],
  },
  {
    id: "realism",
    title: "Realism",
    summary: "Measuring, proportion and value discipline. Draw what is there.",
    upcoming: ["Block-in with straight lines", "Edge control on a long drawing", "Portrait from life"],
  },
  {
    id: "color-painting",
    title: "Color and painting",
    summary: "Hue, value and saturation, mixing, and what light does to color.",
    upcoming: ["Color of light, color of shadow", "Limited palettes", "Painting skin"],
  },
];

export const advancedTrack: TrackInfo = {
  id: "advanced",
  title: "Professional track",
  summary: "Workflow, deadlines, portfolios and specialization. Arrives in Phase 2.",
  upcoming: ["Building a portfolio with a point", "Working to a brief", "Critique and iteration in a team", "Specialization deep dives"],
};

export const trackById = new Map<TrackId, TrackInfo>(
  [...methodTracks, ...styleTracks, advancedTrack].map((t) => [t.id, t]),
);

export interface Milestone {
  id: string;
  title: string;
  description: string;
  /** Awarded when every listed lesson is complete, or every lesson in a part that works with any tool. */
  lessons?: string[];
  part?: PartId;
}

export const milestones: Milestone[] = [
  { id: "first-mark", title: "First mark", description: "You finished your first lesson. Most people never do.", lessons: ["how-drawing-works"] },
  { id: "ready", title: "Ready to work", description: "Desk, tools and habits are set up.", part: "part-zero-getting-started" },
  { id: "lines-ellipses-boxes", title: "Lines, ellipses and boxes", description: "The three shapes everything else is made of.", lessons: ["hold-the-pen", "confident-lines", "ellipses", "boxes"] },
  { id: "basics", title: "The basics, complete", description: "All of Part One, including the challenges.", part: "part-one-basics" },
  { id: "perspective", title: "Space on paper", description: "One, two and three vanishing points.", lessons: ["one-point-perspective", "two-point-perspective", "three-point-perspective"] },
  { id: "construction", title: "Construction", description: "Plants, animals, objects and vehicles, built from the inside out.", part: "part-two-construction" },
  { id: "light", title: "Form and light", description: "You can light a form and make it sit on a table.", part: "part-three-form-light" },
];
