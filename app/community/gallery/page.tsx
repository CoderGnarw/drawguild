import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArtCard } from "@/components/community/bits";
import { PageHead } from "@/components/ui/bits";
import { getCommunity } from "@/lib/community";
import { topicTitles } from "@/lib/community/topics";
import type { Thread } from "@/lib/community/types";

export const metadata: Metadata = { title: "Drawings by the community" };

export default async function GalleryPage() {
  await connection();
  const titles = topicTitles();
  let art: Thread[] = [], down = false;
  try { art = (await getCommunity().list()).filter((t) => t.kind === "artwork"); } catch { down = true; }
  return (
    <div className="shell">
      <p className="pt-10"><Link className="link" href="/community">Community</Link></p>
      <div className="[&>div]:!pt-2"><PageHead title="Drawings" aside={<Link className="btn" href="/community/share">Show a drawing</Link>}>In the order they came in. No likes, no rankings.</PageHead></div>
      {down && <p role="alert">The drawings can&rsquo;t be reached right now. Try again in a few minutes.</p>}
      {!down && !art.length && <p className="text-soft">Nobody has shown anything yet.</p>}
      <ul className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">{art.map((t) => <ArtCard key={t.id} t={t} topic={titles.get(t.topic) ?? "Everything else"} />)}</ul>
    </div>
  );
}
