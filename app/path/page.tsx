import type { Metadata } from "next";
import { MethodDoors } from "@/components/path/method-links";
import { NextUp } from "@/components/path/next-up";
import { PageHead } from "@/components/ui/bits";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";

export const metadata: Metadata = { title: "Lessons", description: "Choose classic art, digital art, or both. From your first line to light and form. Nothing is locked." };

export default function PathPage() {
  const lessons = getLibrary().lessons.map(summarize);
  const shared = lessons.filter((l) => l.medium === "both").length;
  const own = (m: "classic" | "digital") => lessons.filter((l) => l.medium === m).length;
  return (
    <div className="shell">
      <PageHead title="What do you want to draw with?">You can change your mind at any time. Nothing is locked, and the basics are the same for everyone.</PageHead>
      <MethodDoors counts={{ classic: `${own("classic")} lessons, plus ${shared} for every tool`, both: `All ${lessons.length} lessons`, digital: `${own("digital")} lessons, plus ${shared} for every tool` }} />
      <NextUp lessons={lessons} />
    </div>
  );
}
