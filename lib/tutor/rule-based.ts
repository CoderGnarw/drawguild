import type { SectionId } from "@/lib/content/plain-text";
import { keywordScore, search, tokens, type Doc } from "./text";
import type { HomeworkReview, HomeworkSubmission, TutorContext, TutorEngine, TutorMemory, TutorReply } from "./types";

type Intent = "hint" | "more" | "tip" | "discouraged" | "thanks" | "hello" | "why" | "answer" | "review" | "question";

const INTENTS: [Intent, RegExp][] = [
  ["discouraged", /\b(give up|quit|i suck|hate|no talent|not talented|useless|frustrat\w*|hopeless|terrible|awful|never get|so bad|discourag\w*|ashamed|embarrass\w*)\b/i],
  ["answer", /\b(just tell me|give me the answer|what('?s| is) the answer|solution|tell me the answer)\b/i],
  ["more", /\b(another hint|more (help|specific)|next hint|still (stuck|don'?t|not)|be more specific|show me)\b/i],
  ["hint", /\b(hint|stuck|help me|help|i can'?t|cannot|don'?t (get|understand)|struggl\w*|confus\w*)\b/i],
  ["tip", /\b(tip|advice|trick)s?\b/i],
  ["review", /\b(which section|where (do|can) i (read|find)|review|go back)\b/i],
  ["thanks", /\b(thanks|thank you|thx|cheers|great|awesome|perfect|got it|it worked|makes sense)\b/i],
  ["hello", /^\s*(hi|hello|hey|hallo|moin|good (morning|evening))\b/i],
  ["why", /\bwhy\b/i],
];

export const detectIntent = (message: string): Intent => INTENTS.find(([, re]) => re.test(message))?.[0] ?? "question";

const SECTION_NAME: Record<SectionId, string> = {
  concept: "Concept",
  demo: "Demonstration",
  think: "Think",
  practice: "Practice",
};

const HINT_LEAD = ["Here is a nudge, not an answer.", "More specific, then.", "All right, step by step."];

function pickTopic(message: string, ctx: TutorContext): number {
  const scored = ctx.script.hints.map((h, i) => ({ i, s: keywordScore(message, [...h.keywords, h.about]) }));
  const best = scored.sort((a, b) => b.s - a.s)[0];
  return best && best.s > 0 ? best.i : 0;
}

function hintReply(ctx: TutorContext, topic: number, step: number): { reply: TutorReply; memory: Pick<TutorMemory, "hint"> } {
  const h = ctx.script.hints[topic];
  if (step >= h.ladder.length) {
    return {
      reply: {
        text: `You have had every hint I have on ${h.about}. Go back to the ${SECTION_NAME[h.review]} section and read it once more with your own drawing next to it. Then try again. It is allowed to take three tries.`,
        mood: "calm",
        review: h.review,
        suggestions: ["Give me a tip"],
      },
      memory: { hint: null },
    };
  }
  return {
    reply: {
      text: `${HINT_LEAD[step]} ${h.ladder[step]}`,
      mood: "calm",
      review: step === h.ladder.length - 1 ? h.review : undefined,
      suggestions: [step < h.ladder.length - 1 ? "Still stuck, be more specific" : "Still stuck", "Thanks, got it"],
    },
    memory: { hint: { topic, step: step + 1 } },
  };
}

type Source =
  | { kind: "qa"; a: string }
  | { kind: "mistake"; fix: string; sign: string }
  | { kind: "section"; id: SectionId; text: string }
  | { kind: "glossary"; term: string; text: string };

function buildDocs(ctx: TutorContext): Doc<Source>[] {
  return [
    ...ctx.script.qa.map((x): Doc<Source> => ({ text: `${x.q} ${x.keywords.join(" ")} ${x.keywords.join(" ")}`, data: { kind: "qa", a: x.a } })),
    ...ctx.script.mistakes.map((m): Doc<Source> => ({ text: `${m.sign} ${m.keywords.join(" ")} ${m.keywords.join(" ")}`, data: { kind: "mistake", fix: m.fix, sign: m.sign } })),
    ...ctx.glossary.map((g): Doc<Source> => ({ text: `${g.term} ${g.term} ${g.short}`, data: { kind: "glossary", term: g.term, text: g.more ? `${g.short} ${g.more}` : g.short } })),
    ...ctx.sections.flatMap((s) => s.paragraphs.map((p): Doc<Source> => ({ text: p, data: { kind: "section", id: s.id, text: p } }))),
  ];
}

const suggestionsFor = (ctx: TutorContext) => [
  "Give me a hint",
  "Give me a tip",
  ...ctx.script.qa.slice(0, 2).map((x) => x.q),
];

function answer(message: string, ctx: TutorContext): TutorReply {
  // Direct keyword hits on written answers beat fuzzy search.
  const direct = [
    ...ctx.script.qa.map((x) => ({ s: keywordScore(message, x.keywords), text: x.a, mood: "calm" as const })),
    ...ctx.script.mistakes.map((m) => ({ s: keywordScore(message, m.keywords), text: `${m.sign} ${m.fix}`, mood: "stern" as const })),
  ].sort((a, b) => b.s - a.s)[0];
  if (direct?.s >= 2) return { text: direct.text, mood: direct.mood, suggestions: ["Give me a hint", "Thanks, got it"] };

  const [best] = search(message, buildDocs(ctx));
  // Demand that a good share of the question is actually covered.
  const asked = new Set(tokens(message));
  const covered = best ? [...asked].filter((w) => tokens(best.doc.text).includes(w)).length / Math.max(asked.size, 1) : 0;
  if (!best || best.score < 1.2 || covered < 0.34) {
    if (direct?.s === 1) return { text: direct.text, mood: direct.mood, suggestions: ["Give me a hint", "Thanks, got it"] };
    return {
      text: `I do not have a good answer to that. I only know this lesson, "${ctx.lessonTitle}", and I would rather say so than make something up. Try other words, or ask in the forum, where people can see your drawing.`,
      mood: "calm",
      suggestions: suggestionsFor(ctx),
    };
  }
  const d = best.doc.data;
  const next = ["Give me a hint", "Thanks, got it"];
  if (d.kind === "qa") return { text: d.a, mood: "calm", suggestions: next };
  if (d.kind === "mistake") return { text: `${d.sign} ${d.fix}`, mood: "stern", suggestions: next };
  if (d.kind === "glossary") return { text: `${d.term}: ${d.text}`, mood: "calm", suggestions: next };
  return { text: `From the ${SECTION_NAME[d.id]} section: "${d.text}"`, mood: "calm", review: d.id, suggestions: next };
}

/** Scripted, deterministic, free, and it works on a train. */
export class RuleBasedTutor implements TutorEngine {
  readonly id = "rule-based";

  async available() {
    return true;
  }

  greet(ctx: TutorContext): TutorReply {
    return {
      text: ctx.progress.completed
        ? `Back again? Good. Repeating a lesson you already finished is how it becomes yours. ${ctx.script.tips[0]}`
        : ctx.script.welcome,
      mood: ctx.progress.completed ? "proud" : "calm",
      suggestions: suggestionsFor(ctx),
    };
  }

  async ask(message: string, ctx: TutorContext, memory: TutorMemory) {
    const intent = detectIntent(message);
    const keep = (reply: TutorReply, patch: Partial<TutorMemory> = {}) => ({ reply, memory: { ...memory, ...patch } });

    switch (intent) {
      case "more":
        if (memory.hint) {
          const { reply, memory: m } = hintReply(ctx, memory.hint.topic, memory.hint.step);
          return keep(reply, m);
        }
      // falls through: "still stuck" without a hint yet is a first hint
      case "hint": {
        // A message that names a known mistake deserves the fix, not a hint.
        const named = ctx.script.mistakes.map((m) => ({ m, s: keywordScore(message, m.keywords) })).sort((a, b) => b.s - a.s)[0];
        const topic = pickTopic(message, ctx);
        const topicScore = keywordScore(message, ctx.script.hints[topic].keywords);
        if (named && named.s > topicScore) {
          return keep({ text: `${named.m.sign} ${named.m.fix}`, mood: "stern", suggestions: ["Give me a hint", "Thanks, got it"] });
        }
        const same = memory.hint?.topic === topic;
        const { reply, memory: m } = hintReply(ctx, topic, same ? memory.hint!.step : 0);
        return keep(reply, m);
      }
      case "answer":
        return keep({
          text: `No. If I hand you the answer you will have it for five minutes. If you find it, you keep it. I will help you get there: ${ctx.script.hints[0].ladder[0]}`,
          mood: "stern",
          suggestions: ["Still stuck, be more specific", "Give me a tip"],
        }, { hint: { topic: 0, step: 1 } });
      case "tip": {
        const tip = ctx.script.tips[memory.tipsShown % ctx.script.tips.length];
        return keep({ text: tip, mood: "calm", suggestions: ["Another tip", "Give me a hint"] }, { tipsShown: memory.tipsShown + 1 });
      }
      case "discouraged":
        return keep({
          text: `Being annoyed at your drawing means your eye is ahead of your hand. That is the normal order: you learn to see it before you can do it. Do not quit on a bad page. Make the next step smaller. ${ctx.script.hints[0].ladder[0]}`,
          mood: "calm",
          suggestions: ["Give me a tip", "Still stuck, be more specific"],
        }, { hint: { topic: 0, step: 1 } });
      case "thanks":
        return keep({ text: ctx.script.praise[0], mood: "proud", suggestions: ["Give me a tip"] }, { hint: null });
      case "hello":
        return keep({ text: `Hello. Pen ready? ${ctx.script.tips[0]}`, mood: "calm", suggestions: suggestionsFor(ctx) });
      case "review": {
        const h = ctx.script.hints[pickTopic(message, ctx)];
        return keep({ text: `Read the ${SECTION_NAME[h.review]} section again, slowly, with your drawing next to it.`, mood: "calm", review: h.review, suggestions: ["Give me a hint"] });
      }
      default:
        return keep(answer(message, ctx));
    }
  }

  async reviewHomework(work: HomeworkSubmission, ctx: TutorContext): Promise<HomeworkReview> {
    const { rubric, reflect } = ctx.homework;
    const weight = { no: 0, partly: 1, yes: 2 } as const;
    const rated = rubric.filter((r) => work.ratings[r.id]);
    const todo = rated
      .filter((r) => work.ratings[r.id] !== "yes")
      .sort((a, b) => weight[work.ratings[a.id]] - weight[work.ratings[b.id]])
      .map((r) => ({ check: r.check, fix: r.fix, rating: work.ratings[r.id] }));

    const written = [work.description, ...work.reflection].join(" ");
    const noticed = ctx.script.mistakes
      .map((m) => ({ m, s: keywordScore(written, m.keywords) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 2)
      .map(({ m }) => ({ sign: m.sign, fix: m.fix }));

    const share = rated.length ? rated.filter((r) => work.ratings[r.id] === "yes").length / rated.length : 0;
    const words = tokens(written).length;

    let opening: string;
    let mood: HomeworkReview["mood"];
    if (share === 1) {
      opening =
        words < 8
          ? "You ticked every box and wrote almost nothing. Perhaps it is all true. Look once more at your weakest attempt, not your best one, and check the list against that."
          : "Every point on the list, and you can explain it. That is solid work. Well done.";
      mood = words < 8 ? "stern" : "proud";
    } else if (share >= 0.5) {
      opening = `Good. Most of it holds. ${todo.length === 1 ? "One thing needs" : `${todo.length} things need`} another pass, and you spotted ${todo.length === 1 ? "it" : "them"} yourself, which is the harder skill.`;
      mood = "calm";
    } else {
      opening = "This is not there yet, and you were honest about it. Good. An honest check is worth more than a pretty page. Fix the first point below before you look at the others.";
      mood = "stern";
    }

    return {
      opening,
      mood,
      work: todo,
      noticed,
      question: todo.length ? `Pick your worst attempt. ${reflect[0]}` : reflect[reflect.length - 1],
      closing: share === 1 ? ctx.script.praise[ctx.script.praise.length - 1] : "Redo only the part that failed. Ten focused minutes are enough. Then move on; you will meet this again in later lessons.",
    };
  }
}
