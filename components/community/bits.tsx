import Image from "next/image";
import Link from "next/link";
import { statusText, type Thread } from "@/lib/community/types";

/** Dates are written on the server, so they use one fixed form for everybody. */
export const dateText = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function ThreadRow({ t, topic }: { t: Thread; topic: string }) {
  return (
    <li className="flex items-start justify-between gap-6 border-b py-4">
      <div className="min-w-0">
        <h3 className="font-sans text-lg leading-snug font-semibold break-words"><Link className="hover:text-guide-ink" href={`/community/${t.id}`}>{t.title}</Link></h3>
        <p className="mt-0.5 text-[0.95rem] text-soft">{t.author.name} in {topic}, {dateText(t.updatedAt)}{t.kind === "lesson" && <>. <strong className="text-ink">{statusText[t.status]}</strong></>}</p>
      </div>
      <p className="shrink-0 text-soft">{t.replyCount === 0 ? "No answers yet" : `${t.replyCount} ${t.replyCount === 1 ? "answer" : "answers"}`}</p>
    </li>
  );
}

export function ArtCard({ t, topic }: { t: Thread; topic: string }) {
  return (
    <li>
      <Link href={`/community/${t.id}`} className="group block">
        {t.images[0]
          ? <Image src={t.images[0]} alt={`Drawing by ${t.author.name}: ${t.title}`} width={480} height={480} unoptimized className="sheet aspect-square w-full bg-white object-contain group-hover:border-guide-ink" />
          : <span className="sheet grid aspect-square place-items-center text-soft">No picture</span>}
        <span className="mt-2 block leading-snug font-semibold break-words group-hover:text-guide-ink">{t.title}</span>
        <span className="block text-[0.95rem] text-soft">{t.author.name}, {topic}</span>
      </Link>
    </li>
  );
}

/** Sends people to GitHub when this server can’t save posts itself. */
export function GithubNote({ href, picture }: { href: string; picture?: boolean }) {
  return (
    <div className="sheet mt-8 max-w-2xl p-6">
      <h2 className="text-2xl">This happens on GitHub</h2>
      <p className="mt-2">Our community keeps its posts there, because it&rsquo;s free and nobody has to pay for a database. You need a free GitHub account. {picture ? "Drag your picture into the form. After a few minutes it shows up here." : "Fill in the short form, and after a few minutes your post shows up here."}</p>
      <p className="mt-5"><a className="btn" href={href}>Continue on GitHub</a></p>
    </div>
  );
}
