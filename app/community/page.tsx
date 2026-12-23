import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "./actions";
import { ArtCard, ThreadRow } from "@/components/community/bits";
import { PageHead } from "@/components/ui/bits";
import { getSession } from "@/lib/auth/session";
import { getCommunity } from "@/lib/community";
import { topicGroups, topicTitles } from "@/lib/community/topics";
import type { Thread } from "@/lib/community/types";

export const metadata: Metadata = { title: "Community", description: "Ask questions, show your work, get useful feedback, and suggest lessons." };

export default async function CommunityPage({ searchParams }: PageProps<"/community">) {
  const { topic: wanted, signin } = await searchParams;
  const titles = topicTitles();
  const topic = typeof wanted === "string" && titles.has(wanted) ? wanted : null;
  const session = await getSession();
  let all: Thread[] = [], down = false;
  try { all = await getCommunity().list(); } catch { down = true; }
  const own = topic ? all.filter((t) => t.topic === topic) : all;
  const talk = own.filter((t) => t.kind === "talk"), art = own.filter((t) => t.kind === "artwork"), ideas = all.filter((t) => t.kind === "lesson");
  const used = topicGroups().map((g) => ({ ...g, topics: g.topics.filter((t) => g.title === "General" || t.id === topic || all.some((x) => x.topic === t.id)) })).filter((g) => g.topics.length);
  const q = topic ? `?topic=${encodeURIComponent(topic)}` : "";
  const lesson = topic?.startsWith("lesson:") ? topic.slice(7) : null;
  const name = (t: Thread) => titles.get(t.topic) ?? "Everything else";

  return (
    <div className="shell">
      <PageHead title="Community" aside={session ? <form action={signOut} className="text-soft">Signed in as <strong className="text-ink">{session.name}</strong>. <button className="link">Sign out</button></form> : undefined}>
        Ask, show, and help each other. We talk about drawings, not about people.
      </PageHead>
      {signin === "failed" && <p role="alert" className="mb-6 border-l-4 border-red pl-4">Signing in didn&rsquo;t work. Try it once more.</p>}
      <div className="flex flex-wrap gap-3">
        <Link className="btn" href={`/community/ask${q}`}>Ask something</Link>
        <Link className="btn btn-quiet" href={lesson ? `/community/share?lesson=${lesson}` : "/community/share"}>Show a drawing</Link>
        <Link className="btn btn-quiet" href="/community/submit-lesson">Suggest a lesson</Link>
      </div>
      {down && <p role="alert" className="mt-8 max-w-[62ch] border-l-4 border-red pl-4">The posts can&rsquo;t be reached right now. Lessons and your progress aren&rsquo;t affected. Try again in a few minutes.</p>}

      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="Topics" className="max-lg:order-last">
          <h2 className="text-2xl">Topics</h2>
          <ul className="mt-3 grid gap-0.5"><li><Link href="/community" aria-current={topic ? undefined : "page"} className="block py-1 aria-[current=page]:font-semibold hover:text-guide-ink">All of them</Link></li></ul>
          {used.map((g) => (
            <div key={g.title} className="mt-4"><p className="text-sm text-soft">{g.title}</p>
              <ul className="mt-1 grid gap-0.5">{g.topics.map((t) => <li key={t.id}><Link href={`/community?topic=${encodeURIComponent(t.id)}`} aria-current={topic === t.id ? "page" : undefined} className="block py-1 leading-snug aria-[current=page]:font-semibold hover:text-guide-ink">{t.title}</Link></li>)}</ul></div>
          ))}
        </nav>
        <div className="grid content-start gap-14">
          <section aria-labelledby="talk-title">
            <h2 id="talk-title" className="text-3xl">{topic ? `Questions: ${titles.get(topic)}` : "Questions and answers"}</h2>
            {talk.length ? <ul className="mt-4 border-t">{talk.slice(0, 40).map((t) => <ThreadRow key={t.id} t={t} topic={name(t)} />)}</ul> : !down && <p className="mt-3 max-w-[58ch] text-soft">Nobody has asked anything here yet. If you&rsquo;re stuck, you&rsquo;re not the only one. <Link className="link" href={`/community/ask${q}`}>Go first.</Link></p>}
          </section>
          <section aria-labelledby="art-title">
            <div className="flex flex-wrap items-baseline justify-between gap-4"><h2 id="art-title" className="text-3xl">Drawings</h2>{art.length > 6 && <Link className="link" href="/community/gallery">See all {art.length}</Link>}</div>
            {art.length ? <ul className="mt-5 grid grid-cols-2 gap-6 md:grid-cols-3">{art.slice(0, 6).map((t) => <ArtCard key={t.id} t={t} topic={name(t)} />)}</ul> : !down && <p className="mt-3 max-w-[58ch] text-soft">The wall is empty. Crooked boxes are welcome, they&rsquo;re the most useful thing to look at.</p>}
          </section>
          {!topic && (
            <section aria-labelledby="ideas-title">
              <h2 id="ideas-title" className="text-3xl">Lesson ideas</h2>
              <p className="mt-2 max-w-[62ch] text-soft">An editor reads every idea and answers. Accepted lessons are published with the author&rsquo;s name. <Link className="link" href="/contribute">How it works</Link></p>
              {ideas.length > 0 && <ul className="mt-4 border-t">{ideas.slice(0, 20).map((t) => <ThreadRow key={t.id} t={t} topic="lesson ideas" />)}</ul>}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
