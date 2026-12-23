import type { Metadata } from "next";
import { GlossaryList } from "@/components/glossary/list";
import { PageHead } from "@/components/ui/bits";
import { getLibrary } from "@/lib/content/loader";

export const metadata: Metadata = { title: "Glossary", description: "Every drawing term we use, explained in plain words." };

export default function GlossaryPage() {
  const { glossary, lessons } = getLibrary();
  const titles = Object.fromEntries(lessons.map((l) => [l.meta.slug, l.meta.title]));
  return (
    <div className="shell">
      <PageHead title="Glossary">Every term we use, in plain words. If one is missing, it&rsquo;s our fault, not yours.</PageHead>
      <GlossaryList entries={glossary} titles={titles} />
    </div>
  );
}
