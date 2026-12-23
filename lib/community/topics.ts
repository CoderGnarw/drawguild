import "server-only";
import type { TopicGroup } from "@/components/community/thread-form";
import { parts, trackById } from "@/lib/config/curriculum";
import { getLibrary } from "@/lib/content/loader";
import { generalTopics } from "./types";

/** Every lesson is a topic of its own, plus a few general ones. */
export function topicGroups(): TopicGroup[] {
  const { lessons } = getLibrary();
  const groups = new Map<string, TopicGroup>();
  for (const { meta } of lessons) {
    const part = parts.find((p) => p.id === meta.part);
    const title = part ? `Part ${part.number}: ${part.title}` : (trackById.get(meta.track)?.title ?? "Community lessons");
    if (!groups.has(title)) groups.set(title, { title, topics: [] });
    groups.get(title)!.topics.push({ id: `lesson:${meta.slug}`, title: meta.title });
  }
  return [{ title: "General", topics: [...generalTopics] }, ...groups.values()];
}

export function topicTitles(): Map<string, string> {
  return new Map(topicGroups().flatMap((g) => g.topics.map((t) => [t.id, t.title] as const)));
}
