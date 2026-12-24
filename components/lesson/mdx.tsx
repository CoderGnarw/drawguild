import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import type { ReactNode } from "react";
import { curlyQuotes } from "@/lib/content/typography";
import remarkGfm from "remark-gfm";
import { DrawingCanvas } from "@/components/canvas/drawing-canvas";
import { Fig } from "@/components/diagrams";
import { BoxLab, FixTheBox } from "@/components/drills/box-lab";
import { EllipseDrill } from "@/components/drills/ellipse-drill";
import { LightLab, ValueMatch, ValueSort } from "@/components/drills/light-labs";
import { LineDrill } from "@/components/drills/line-drill";
import { ContourLab, CylinderLab, IntersectionLab, PerspectiveLab } from "@/components/drills/space-labs";
import { Timer } from "@/components/drills/timer";
import type { GlossaryEntry, PictureFile } from "@/lib/content/schema";
import type { Stage } from "@/lib/progress/types";
import { PictureFigure, Pics } from "./picture";
import { Predict, Reflect, TermNote, Why } from "./prompts";
import { StageButton } from "./stage";
import { Video } from "./video";

/** Optional theory for people who want it. Closed by default. */
function Deeper({ title = "Deeper theory", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="my-6 max-w-[66ch] rounded-sm border px-4 py-3 open:pb-5">
      <summary className="font-semibold">{title} <span className="font-normal text-soft">(optional)</span></summary>
      <div className="prose mt-3">{children}</div>
    </details>
  );
}

/** A blunt warning in red pencil. */
function Watch({ children }: { children: ReactNode }) {
  return <div className="my-6 max-w-[66ch] border-l-4 border-red pl-4 [&>p+p]:mt-3">{children}</div>;
}

const shared = { Fig, Deeper, Watch, Why, Predict, Reflect, Video, LineDrill, EllipseDrill, BoxLab, FixTheBox, PerspectiveLab, CylinderLab, ContourLab, IntersectionLab, LightLab, ValueSort, ValueMatch, Timer, Pics };

export interface MdxOptions {
  glossary: GlossaryEntry[];
  pictures: PictureFile["pictures"];
  /** Given for lessons: turns the four section tags into tracked stages. */
  lesson?: { slug: string; duration: number };
}

const SHARE: Partial<Record<Stage, number>> = { concept: 0.3, demo: 0.2, think: 0.15, practice: 0.35 };

function sections(slug: string, duration: number) {
  const make = (id: string, stage: Stage, title: string) =>
    function Section({ children, title: own }: { children: ReactNode; title?: string }) {
      return (
        <section id={id} className="mt-14 border-t pt-8 first:mt-0 first:border-0 first:pt-0" aria-labelledby={`${id}-title`}>
          <h2 id={`${id}-title`} className="!mt-0 text-3xl md:text-4xl">{own ?? title}</h2>
          <div className="prose mt-4">{children}</div>
          <StageButton slug={slug} stage={stage} minutes={Math.max(1, Math.round(duration * (SHARE[stage] ?? 0)))} />
        </section>
      );
    };
  return {
    Concept: make("concept", "concept", "The idea"),
    Demonstration: make("demo", "demo", "Watch and follow"),
    Think: make("think", "think", "Think first"),
    Practice: make("practice", "practice", "Practice"),
  };
}

export async function Mdx({ source, glossary, pictures, lesson }: MdxOptions & { source: string }) {
  const byId = new Map(glossary.map((g) => [g.id, g]));
  function Term({ id, children }: { id: string; children: ReactNode }) {
    const g = byId.get(id);
    if (!g) throw new Error(`Unknown glossary term "${id}"${lesson ? ` in lesson ${lesson.slug}` : ""}`);
    return <TermNote short={g.short} more={g.more}>{children}</TermNote>;
  }
  function Pic({ name, children }: { name: string; children?: ReactNode }) {
    const picture = pictures[name];
    if (!picture) throw new Error(`Unknown picture "${name}"${lesson ? ` in lesson ${lesson.slug}` : ""}. Add it to content/pictures.yaml.`);
    return <PictureFigure name={name} picture={picture}>{children}</PictureFigure>;
  }
  const PracticeCanvas = (p: { guide?: Parameters<typeof DrawingCanvas>[0]["guide"] }) => <div className="my-7"><DrawingCanvas compact guide={p.guide} /></div>;
  const { default: Content } = await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm, curlyQuotes], development: false });
  return <Content components={{ ...shared, Term, Pic, PracticeCanvas, ...(lesson ? sections(lesson.slug, lesson.duration) : {}) }} />;
}
