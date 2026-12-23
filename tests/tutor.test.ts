import { describe, expect, it } from "vitest";
import { freshMemory, type TutorContext, type TutorMemory } from "@/lib/tutor";
import { detectIntent, RuleBasedTutor } from "@/lib/tutor/rule-based";
import { keywordScore, tokens } from "@/lib/tutor/text";

const ctx: TutorContext = {
  lessonTitle: "Confident lines",
  script: {
    welcome: "Welcome.",
    tips: ["Tip one.", "Tip two."],
    mistakes: [
      { sign: "Your lines wobble.", fix: "Draw faster.", keywords: ["wobble", "shaky"] },
      { sign: "Your lines arc.", fix: "Use the shoulder.", keywords: ["arc", "bend"] },
    ],
    hints: [
      { about: "smooth lines", keywords: ["smooth"], ladder: ["h1", "h2", "h3"], review: "concept" },
      { about: "hitting the target", keywords: ["target", "miss", "accuracy"], ladder: ["t1", "t2", "t3"], review: "demo" },
    ],
    qa: [{ q: "Can I use a ruler?", keywords: ["ruler"], a: "Not here." }],
    praise: ["Good.", "Very good."],
  },
  sections: [{ id: "concept", paragraphs: ["Speed hides the tiny corrections your hand wants to make while the pen is on the paper."] }],
  homework: {
    title: "Lines", minutes: 20, tasks: [{ kind: "drill", title: "x", steps: ["y"] }],
    rubric: [
      { id: "smooth", check: "Smooth", fix: "Go faster" },
      { id: "hit", check: "On target", fix: "Look ahead" },
      { id: "full", check: "Full page", fix: "Fill it" },
    ],
    reflect: ["What was hardest?", "What will you change?"],
  },
  glossary: [{ id: "ghosting", term: "Ghosting", short: "Rehearsing a stroke in the air." }],
  progress: { completed: false, quizMisses: 0 },
};
const tutor = new RuleBasedTutor();
const ask = (m: string, memory: TutorMemory = freshMemory) => tutor.ask(m, ctx, memory);

describe("rule-based tutor", () => {
  it("climbs the hint ladder and then sends the learner back to the lesson", async () => {
    let r = await ask("give me a hint about hitting the target");
    expect(r.reply.text).toContain("t1");
    r = await ask("still stuck", r.memory);
    expect(r.reply.text).toContain("t2");
    r = await ask("still stuck", r.memory);
    expect(r.reply.text).toContain("t3");
    expect(r.reply.review).toBe("demo");
    r = await ask("still stuck", r.memory);
    expect(r.reply.text).toContain("every hint");
    expect(r.memory.hint).toBeNull();
  });

  it("refuses to hand over answers, but starts helping", async () => {
    const r = await ask("just tell me the answer");
    expect(r.reply.text).toMatch(/^No\./);
    expect(r.reply.text).toContain("h1");
    expect(r.memory.hint).toEqual({ topic: 0, step: 1 });
  });

  it("recognises a mistake described in other words", async () => {
    expect((await ask("my hands are shaking, help")).reply.text).toContain("Draw faster");
    expect((await ask("why are my lines bent")).reply.text).toContain("Use the shoulder");
  });

  it("answers written questions, lesson text and glossary terms", async () => {
    expect((await ask("can I use a ruler?")).reply.text).toBe("Not here.");
    expect((await ask("what does ghosting mean")).reply.text).toContain("Rehearsing");
    const r = await ask("does speed hide corrections of the hand?");
    expect(r.reply.review).toBe("concept");
  });

  it("admits what it does not know", async () => {
    const r = await ask("what is the capital of France");
    expect(r.reply.text).toMatch(/do not have a good answer/);
  });

  it("is deterministic", async () => {
    expect(await ask("tip please")).toEqual(await ask("tip please"));
  });

  it("detects discouragement before anything else", () => {
    expect(detectIntent("I suck at this, help")).toBe("discouraged");
  });
});

describe("homework review", () => {
  const review = (ratings: Record<string, "yes" | "partly" | "no">, description = "") =>
    tutor.reviewHomework({ ratings, description, reflection: [], hasImage: false }, ctx);

  it("lists the failed points first", async () => {
    const r = await review({ smooth: "partly", hit: "no", full: "yes" });
    expect(r.work.map((w) => w.fix)).toEqual(["Look ahead", "Go faster"]);
    expect(r.mood).toBe("stern");
  });

  it("is suspicious of a perfect score without a word", async () => {
    const all = { smooth: "yes", hit: "yes", full: "yes" } as const;
    expect((await review(all)).mood).toBe("stern");
    expect((await review(all, "I filled three pages, the first one was slow, then the lines got faster and cleaner")).mood).toBe("proud");
  });

  it("picks up problems the learner writes about", async () => {
    const r = await review({ smooth: "yes", hit: "yes", full: "partly" }, "the long ones were still shaky");
    expect(r.noticed[0].fix).toBe("Draw faster.");
  });
});

describe("text matching", () => {
  it("folds word forms and synonyms together", () => {
    expect(tokens("wobbly circles")).toEqual(tokens("wobble ellipse"));
    expect(tokens("ellipses boxes drawing planned arcs")).toEqual(tokens("ellipse box draw plan arc"));
    expect(keywordScore("my cubes look wonky", ["box"])).toBe(1);
    expect(keywordScore("nothing here", ["vanishing point"])).toBe(0);
  });
});
