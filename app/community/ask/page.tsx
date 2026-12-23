import type { Metadata } from "next";
import { NewThreadPage } from "@/components/community/new-thread";

export const metadata: Metadata = { title: "Ask something" };

export default async function AskPage({ searchParams }: PageProps<"/community/ask">) {
  const topic = String((await searchParams).topic ?? "general");
  return <NewThreadPage kind="talk" title="Ask something" intro="The more you say about what you tried, the better the answers." topic={topic} back={`/community/ask?topic=${encodeURIComponent(topic)}`} />;
}
