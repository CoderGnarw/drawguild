import Link from "next/link";
import type { ReactNode } from "react";
import { PageHead } from "@/components/ui/bits";
import { getSession, providers } from "@/lib/auth/session";
import { getCommunity } from "@/lib/community";
import { githubFormUrl } from "@/lib/community/github-store";
import { topicGroups, topicTitles } from "@/lib/community/topics";
import type { Kind } from "@/lib/community/types";
import { GithubNote } from "./bits";
import { SignIn } from "./sign-in";
import { ThreadForm } from "./thread-form";

/** The three "new post" pages differ only in their words. */
export async function NewThreadPage({ kind, title, intro, topic, back }: { kind: Kind; title: string; intro: ReactNode; topic: string; back: string }) {
  const store = getCommunity();
  const here = store.canWrite && (kind !== "artwork" || store.canUpload);
  const session = await getSession();
  const known = topicTitles().has(topic) ? topic : "general";
  return (
    <div className="shell">
      <p className="pt-10"><Link className="link" href="/community">Community</Link></p>
      <div className="[&>div]:!pt-2 [&>div]:!pb-0"><PageHead title={title}>{intro}</PageHead></div>
      {!here ? <GithubNote href={githubFormUrl(kind, known)} picture={kind === "artwork"} />
        : !session ? <SignIn {...providers()} back={back} />
        : <ThreadForm kind={kind} topics={topicGroups()} topic={known} slug={known.startsWith("lesson:") ? known.slice(7) : undefined} />}
    </div>
  );
}
