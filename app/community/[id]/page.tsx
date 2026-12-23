import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { removePost, setStatus } from "../actions";
import { dateText } from "@/components/community/bits";
import { PostText } from "@/components/community/post-text";
import { ReplyForm } from "@/components/community/reply-form";
import { SignIn } from "@/components/community/sign-in";
import { getSession, isEditor, providers } from "@/lib/auth/session";
import { getCommunity } from "@/lib/community";
import { topicTitles } from "@/lib/community/topics";
import { STATUSES, statusText } from "@/lib/community/types";

const read = cache((id: string) => getCommunity().get(id));

export async function generateMetadata({ params }: PageProps<"/community/[id]">): Promise<Metadata> {
  const found = await read((await params).id).catch(() => null);
  return { title: found?.thread.title ?? "Community", robots: { index: false } };
}

function Remove({ action, what }: { action: () => Promise<void>; what: string }) {
  return (
    <details className="text-[0.95rem]">
      <summary className="text-soft">Delete</summary>
      <form action={action} className="mt-1"><button className="text-red underline">Yes, delete this {what}</button></form>
    </details>
  );
}

export default async function ThreadPage({ params }: PageProps<"/community/[id]">) {
  const { id } = await params;
  const found = await read(id);
  if (!found) notFound();
  const { thread: t, replies } = found;
  const session = await getSession();
  const store = getCommunity(), editor = isEditor(session);
  const mayRemove = (author: string) => store.canWrite && (editor || session?.id === author);
  const topic = topicTitles().get(t.topic) ?? "Everything else";
  return (
    <article className="shell max-w-4xl">
      <p className="pt-10"><Link className="link" href="/community">Community</Link>, <Link className="link" href={`/community?topic=${encodeURIComponent(t.topic)}`}>{topic}</Link></p>
      <h1 className="mt-2 text-4xl break-words md:text-5xl">{t.title}</h1>
      <p className="mt-2 text-soft">{t.author.name}, {dateText(t.createdAt)}{t.kind === "lesson" && <>. Status: <strong className="text-ink">{statusText[t.status]}</strong></>}</p>
      {t.images.map((src, i) => <Image key={src} src={src} alt={`${t.title}, picture ${i + 1} by ${t.author.name}`} width={1200} height={900} unoptimized className="sheet mt-6 h-auto max-h-[80vh] w-full bg-white object-contain" />)}
      <div className="mt-6 text-lg"><PostText>{t.body}</PostText></div>
      <div className="mt-4 flex flex-wrap items-start gap-6">
        {mayRemove(t.author.id) && <Remove action={removePost.bind(null, t.id, undefined)} what="post and all its answers" />}
        {t.url && <a className="link text-[0.95rem]" href={t.url}>Open on GitHub</a>}
      </div>
      {editor && t.kind === "lesson" && (
        <form action={setStatus.bind(null, t.id)} className="mt-6 flex flex-wrap items-end gap-3 rounded-md bg-guide-wash p-4">
          <label className="grid gap-1"><span className="font-semibold">Editor: status of this idea</span><select name="status" className="field" defaultValue={t.status}>{STATUSES.map((s) => <option key={s} value={s}>{statusText[s]}</option>)}</select></label>
          <button className="btn">Save</button>
        </form>
      )}

      <section className="mt-12 border-t pt-8">
        <h2 className="text-3xl">{replies.length === 0 ? "No answers yet" : `${replies.length} ${replies.length === 1 ? "answer" : "answers"}`}</h2>
        <ol className="mt-2">
          {replies.map((r) => (
            <li key={r.id} className="border-b py-5">
              <p className="mb-2 text-soft"><strong className="text-ink">{r.author.name}</strong>, {dateText(r.createdAt)}</p>
              <PostText>{r.body}</PostText>
              {mayRemove(r.author.id) && <div className="mt-2"><Remove action={removePost.bind(null, t.id, r.id)} what="answer" /></div>}
            </li>
          ))}
        </ol>
        {!store.canWrite ? <p className="mt-6"><a className="btn" href={t.url}>Answer on GitHub</a></p>
          : session ? <ReplyForm threadId={t.id} critique={t.kind === "artwork"} />
          : <SignIn {...providers()} back={`/community/${t.id}`} />}
      </section>
    </article>
  );
}
