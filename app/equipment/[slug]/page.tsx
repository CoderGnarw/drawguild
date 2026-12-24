import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tiers } from "@/components/equipment/tiers";
import { Mdx } from "@/components/lesson/mdx";
import { PageHead } from "@/components/ui/bits";
import { repoUrl, site } from "@/lib/config/site";
import { getGuide, getLibrary } from "@/lib/content/loader";

export const dynamicParams = false;
export const generateStaticParams = () => getLibrary().guides.map((g) => ({ slug: g.meta.slug }));

export async function generateMetadata({ params }: PageProps<"/equipment/[slug]">): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  return guide ? { title: guide.meta.title, description: guide.meta.description, alternates: { canonical: `/equipment/${guide.meta.slug}` } } : {};
}

export default async function GuidePage({ params }: PageProps<"/equipment/[slug]">) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const { meta } = guide;
  const { lessons, glossary, pictures } = getLibrary();
  const used = lessons.filter((l) => l.meta.gear.includes(meta.slug));
  const reviewed = new Date(`${meta.reviewed}T12:00:00Z`).toLocaleDateString("en", { year: "numeric", month: "long", timeZone: "UTC" });
  return (
    <article className="shell max-w-4xl">
      <p className="pt-10"><Link className="link" href="/equipment">All equipment</Link></p>
      <div className="[&>div]:!pt-2"><PageHead title={meta.title}>{meta.description}</PageHead></div>
      {meta.tiers.length > 0 && <Tiers tiers={meta.tiers} />}
      {meta.tiers.length > 0 && <p className="mt-3 text-[0.95rem] text-soft">Prices are rough and change all the time. Last checked in {reviewed}. The advice below lasts longer.</p>}
      <div className="prose mt-6 [&>table]:max-md:block [&>table]:max-md:overflow-x-auto [&>table]:my-6 [&_td]:min-w-32"><Mdx source={guide.source} glossary={glossary} pictures={pictures} /></div>

      <section className="mt-14 border-t pt-8">
        <h2 className="text-2xl">Tips from the community</h2>
        {meta.communityTips.length ? (
          <ul className="mt-4 grid gap-4">{meta.communityTips.map((t) => <li key={t.tip} className="max-w-[62ch] border-l-4 border-guide pl-4"><p>{t.tip}</p><p className="text-soft">{t.by}</p></li>)}</ul>
        ) : <p className="mt-2 max-w-[62ch] text-soft">None yet. If you know something that isn&rsquo;t here, <a className="link" href={`${repoUrl}/edit/${site.repo.branch}/${guide.file}`}>add it</a>. We&rsquo;ll put your name on it.</p>}
      </section>
      {used.length > 0 && <p className="mt-8">Lessons that use this: {used.map((l, i) => <span key={l.meta.slug}>{i > 0 && ", "}<Link className="link" href={`/learn/${l.meta.slug}`}>{l.meta.title}</Link></span>)}.</p>}
      <p className="mt-8 text-[0.95rem] text-soft">
        {meta.tiers.length === 0 && <>Last checked in {reviewed}. </>}Found a mistake? <a className="link" href={`${repoUrl}/edit/${site.repo.branch}/${guide.file}`}>Edit this guide</a>
      </p>
    </article>
  );
}
