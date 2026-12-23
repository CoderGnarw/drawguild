import type { Metadata } from "next";
import { NewThreadPage } from "@/components/community/new-thread";

export const metadata: Metadata = { title: "Show a drawing" };

export default async function SharePage({ searchParams }: PageProps<"/community/share">) {
  const lesson = (await searchParams).lesson;
  return <NewThreadPage kind="artwork" title="Show a drawing" intro="Take the one you’re unsure about. The perfect one doesn’t need any feedback." topic={lesson ? `lesson:${lesson}` : "feedback"} back={lesson ? `/community/share?lesson=${encodeURIComponent(String(lesson))}` : "/community/share"} />;
}
