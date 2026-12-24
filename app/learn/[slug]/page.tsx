import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Diagram } from "@/components/diagrams";
import { EarlyNote } from "@/components/lesson/early-note";
import { HomeworkBox } from "@/components/lesson/homework";
import { Mdx } from "@/components/lesson/mdx";
import { Quiz } from "@/components/lesson/quiz";
import { LessonRail } from "@/components/lesson/stage";
import { TutorMoment, TutorPanel, type TutorData } from "@/components/lesson/tutor";
import { LevelTag, mediumText, minutesText } from "@/components/ui/bits";
import { Icon } from "@/components/ui/icon";
import { methodTracks, parts, trackById } from "@/lib/config/curriculum";
import { repoUrl, site } from "@/lib/config/site";
import { getGuide, getLesson, getLibrary } from "@/lib/content/loader";

export const dynamicParams = false;
export const generateStaticParams = () => getLibrary().lessons.map((l) => ({ slug: l.meta.slug }));

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  if (!lesson) return {};
  return { title: lesson.meta.title, description: lesson.meta.description, alternates: { canonical: `/learn/${lesson.meta.slug}` } };
}

export default async function LessonPage({ params }: PageProps<"/learn/[slug]">) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();
  const { meta, quiz, homework, tutor: script } = lesson;
  const { lessons, glossary, pictures } = getLibrary();
  const index = lessons.indexOf(lesson);
  const next = lessons.slice(index + 1).find((l) => l.meta.track === meta.track);
  const part = parts.find((p) => p.id === meta.part);
  const group = part ? `Part ${part.number}: ${part.title}` : meta.track === "community" ? "Community lesson" : trackById.get(meta.track)?.title;
  const own = methodTracks.find((t) => t.id === meta.track);
  const gear = meta.gear.map(getGuide).filter((g) => g !== undefined);
  const needs = meta.prerequisites.map(getLesson).filter((l) => l !== undefined).map((l) => ({ slug: l.meta.slug, title: l.meta.title }));
  const data: TutorData = { lessonTitle: meta.title, script, sections: lesson.sections, homework, glossary };
  const diagrams: Record<string, ReactNode> = {};
  for (const q of quiz) if (q.type === "choice" && q.diagram) diagrams[q.diagram] = <div className="dia-scroll"><Diagram name={q.diagram} /></div>;

  return (
    <article className="shell">
      <header className="max-w-3xl pt-10 pb-8 md:pt-14">
        <p className="text-soft"><Link className="link" href={`/path/${own?.medium ?? "both"}#${meta.part ?? meta.track}`}>{group}</Link></p>
        <h1 className="mt-2 text-4xl md:text-6xl">{meta.title}</h1>
        <p className="mt-4 text-lg text-soft md:text-xl">{meta.description}</p>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
          <li><LevelTag level={meta.level} /></li>
          <li>{minutesText(meta.duration)} here, {minutesText(homework.minutes)} homework</li>
          <li>{mediumText[meta.medium]}</li>
          {meta.kind === "challenge" && <li className="font-semibold">Challenge: take your time, weeks are fine</li>}
        </ul>
        {meta.track === "community" && (
          <p className="mt-5 border-l-4 border-guide pl-4">Written by {meta.author}, not by the core team. Checked by an editor before it went up.</p>
        )}
        <EarlyNote needs={needs} />
        {gear.length > 0 && (
          <p className="mt-4">Useful here: {gear.map((g, i) => <span key={g.meta.slug}>{i > 0 && ", "}<Link className="link" href={`/equipment/${g.meta.slug}`}>{g.meta.title}</Link></span>)}</p>
        )}
      </header>

      <div className="lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-14">
        <div className="contents lg:block">
          <LessonRail slug={meta.slug} items={[
            { id: "concept", label: "The idea", stage: "concept" }, { id: "demo", label: "Follow", stage: "demo" }, { id: "think", label: "Think", stage: "think" },
            { id: "practice", label: "Practice", stage: "practice" }, { id: "quiz", label: "Quiz" }, { id: "homework", label: "Homework", stage: "homework" },
          ]} />
        </div>
        <div className="min-w-0 max-w-3xl pt-8 lg:pt-0">
          <Mdx source={lesson.source} glossary={glossary} pictures={pictures} lesson={{ slug: meta.slug, duration: meta.duration }} />

          <section id="quiz" className="mt-16 border-t pt-8">
            <h2 className="mb-5 text-3xl md:text-4xl">Check yourself</h2>
            <Quiz slug={meta.slug} questions={quiz} diagrams={diagrams} />
          </section>

          <section id="homework" className="mt-16 border-t pt-8">
            <h2 className="mb-4 text-3xl md:text-4xl">Homework</h2>
            <HomeworkBox slug={meta.slug} data={data} />
          </section>

          <TutorMoment welcome={script.welcome} tip={script.tips[0]} questions={script.qa.slice(0, 2).map((q) => q.q)} />

          {meta.resources.length > 0 && (
            <section id="resources" className="mt-16 border-t pt-8">
              <h2 className="text-3xl">Further resources</h2>
              <p className="mt-2 text-soft">Not needed to finish this lesson. These links leave {site.name}.</p>
              <ul className="mt-4 grid gap-4">
                {meta.resources.map((r) => (
                  <li key={r.url} className="max-w-[66ch]">
                    <a className="link inline-flex items-center gap-1.5 font-semibold" href={r.url} target="_blank" rel="noopener noreferrer">{r.title}<Icon name="external" className="size-4" /></a>
                    <p className="text-[0.95rem] text-soft">{{ video: "Video", forum: "Forum", article: "Article", book: "Book" }[r.type]} by {r.source}. {r.license}.{r.note && ` ${r.note}`}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav aria-label="Next" className="mt-16 flex flex-wrap items-center justify-between gap-5 border-t pt-8">
            {next ? <div><p className="text-soft">Next lesson</p><Link href={`/learn/${next.meta.slug}`} className="font-display text-2xl hover:text-guide-ink">{next.meta.title}</Link></div> : <p className="max-w-[50ch] text-soft">That is the last lesson here for now. More are being written.</p>}
            <Link href={next ? `/learn/${next.meta.slug}` : "/path"} className="btn">{next ? "Go on" : "All lessons"}<Icon name="arrow" /></Link>
          </nav>
          <p className="mt-8 text-[0.95rem] text-soft">
            Found a mistake? <a className="link" href={`${repoUrl}/edit/${site.repo.branch}/${lesson.file}`}>Edit this lesson</a> or <Link className="link" href={`/community?topic=lesson:${meta.slug}`}>ask in the forum</Link>. Text and diagrams: CC BY-SA 4.0. <Link className="link" href="/about#pictures">Where the pictures come from</Link>.
          </p>
        </div>
      </div>
      <TutorPanel slug={meta.slug} data={data} />
    </article>
  );
}
