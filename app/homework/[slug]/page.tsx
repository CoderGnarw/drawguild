import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeworkBox } from "@/components/lesson/homework";
import { getLesson, getLibrary } from "@/lib/content/loader";

export const dynamicParams = false;
export const generateStaticParams = () => getLibrary().lessons.map((l) => ({ slug: l.meta.slug }));

export async function generateMetadata({ params }: PageProps<"/homework/[slug]">): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  return lesson ? { title: `Homework: ${lesson.homework.title}`, description: `Homework for the lesson ${lesson.meta.title}, with a list to check your own work.` } : {};
}

export default async function HomeworkDetail({ params }: PageProps<"/homework/[slug]">) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();
  const { meta, homework, tutor, sections } = lesson;
  return (
    <div className="shell max-w-4xl pt-10 md:pt-14">
      <p><Link className="link" href="/homework">All homework</Link></p>
      <h1 className="mt-2 mb-3 text-4xl md:text-5xl">{homework.title}</h1>
      <p className="mb-9 text-lg text-soft">Homework for <Link className="link" href={`/learn/${meta.slug}`}>{meta.title}</Link>.</p>
      <HomeworkBox slug={meta.slug} data={{ lessonTitle: meta.title, script: tutor, sections, homework, glossary: getLibrary().glossary }} />
    </div>
  );
}
