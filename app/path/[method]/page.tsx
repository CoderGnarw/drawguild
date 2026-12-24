import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonPath } from "@/components/path/lesson-path";
import { MethodSwitch } from "@/components/path/method-links";
import { PageHead } from "@/components/ui/bits";
import { isMethod, METHODS, methods, type Method } from "@/lib/config/curriculum";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";
import { lessonGroups } from "@/lib/path/groups";

export const dynamicParams = false;
export const generateStaticParams = () => METHODS.map((method) => ({ method }));

const intro: Record<Method, string> = {
  classic: "First the lessons about pencil, ink, charcoal and paint. Below them, the basics that you need with any tool.",
  both: "Go from top to bottom if you want to be guided. Jump if you know what you’re missing. Nothing is locked.",
  digital: "First the lessons about drawing on a screen. Below them, the basics that you need with any tool.",
};

export async function generateMetadata({ params }: PageProps<"/path/[method]">): Promise<Metadata> {
  const { method } = await params;
  return isMethod(method) ? { title: `${methods[method].label}: lessons`, description: methods[method].summary, alternates: { canonical: `/path/${method}` } } : {};
}

export default async function MethodPage({ params }: PageProps<"/path/[method]">) {
  const { method } = await params;
  if (!isMethod(method)) notFound();
  const all = getLibrary().lessons.map(summarize);
  return (
    <div className="shell">
      <PageHead title={methods[method].label}>{intro[method]}</PageHead>
      <MethodSwitch current={method} />
      <LessonPath key={method} method={method} all={all} {...lessonGroups(all, method)} />
    </div>
  );
}
