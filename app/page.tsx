import type { Metadata } from "next";
import Link from "next/link";
import { Diagram } from "@/components/diagrams";
import { HeroLine } from "@/components/home/hero-line";
import { Returning } from "@/components/home/returning";
import { Predict } from "@/components/lesson/prompts";
import { TutorFace } from "@/components/lesson/tutor-face";
import { Icon } from "@/components/ui/icon";
import { parts, styleTracks } from "@/lib/config/curriculum";
import { site, tutor } from "@/lib/config/site";
import { getLibrary } from "@/lib/content/loader";
import { summarize } from "@/lib/content/read";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const { lessons, guides } = getLibrary();
  const all = lessons.map(summarize);
  return (
    <>
      <Returning lessons={all} guides={guides.map((g) => ({ slug: g.meta.slug, title: g.meta.title, description: g.meta.description }))} />
      <div className="intro">
        <section className="shell grid items-center gap-x-14 gap-y-9 pt-10 pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-20 lg:pb-28">
          <div>
            <h1 className="text-5xl leading-[1.02] sm:text-6xl xl:text-7xl">{site.motto}</h1>
            <p className="mt-6 max-w-[44ch] text-xl">
              {site.name} is a free school of drawing. You learn the fundamentals by doing them, starting with a single line. Go on, draw it.
            </p>
          </div>
          <HeroLine />
        </section>

        <section className="border-y bg-sheet">
          <div className="shell grid gap-x-16 gap-y-10 py-16 lg:grid-cols-2 lg:py-24">
            <div className="max-w-xl">
              <h2 className="text-4xl md:text-5xl">You draw more than you watch</h2>
              <p className="mt-5 text-lg">
                Watching someone draw feels like learning. It isn&rsquo;t. So every lesson makes you do something, and it always goes the same way:
              </p>
              <ol className="mt-6 grid list-decimal gap-3 pl-6 text-lg marker:font-semibold marker:text-guide-ink">
                <li><strong>Why.</strong> The idea, in plain words. No jargon without an explanation.</li>
                <li><strong>How.</strong> A video or a drawing, plus every step in writing.</li>
                <li><strong>Think.</strong> You guess before you know.</li>
                <li><strong>Practice.</strong> With drills that check your line, not your talent.</li>
                <li><strong>Homework.</strong> On paper or on a tablet, with a list to check it yourself.</li>
              </ol>
            </div>
            <div className="self-center">
              <div className="dia-scroll"><Diagram name="box-converge" /></div>
              <Predict q="The far edges of a box in perspective: do they come closer together or move apart?" options={["Closer together", "Further apart", "They stay parallel"]} answer={0}>
                <p>Closer together. Things that are farther away look smaller, so the edges run toward one point. In the lesson <Link className="link" href="/learn/boxes">Boxes</Link> you turn one yourself, and then you draw twenty.</p>
              </Predict>
            </div>
          </div>
        </section>

        <section className="shell py-16 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-2xl text-4xl md:text-5xl">{lessons.length} lessons, from your first line to light on a still life</h2>
            <Link href="/path" className="btn btn-quiet">See the whole path<Icon name="arrow" /></Link>
          </div>
          <p className="mt-4 max-w-[60ch] text-lg text-soft">The order is a recommendation. Nothing is locked, and nobody checks how quickly you go.</p>
          <div className="mt-10 grid border-t md:grid-cols-2 md:gap-x-14 xl:grid-cols-3">
            {parts.map((p) => {
              const own = all.filter((l) => l.part === p.id);
              return (
                <section key={p.id} className="border-b py-6">
                  <h3 className="text-2xl"><Link className="hover:text-guide-ink" href={`/path/both#${p.id}`}>Part {p.number}: {p.title}</Link></h3>
                  <p className="mt-2 leading-relaxed">
                    {own.map((l, i) => <span key={l.slug}><Link className="underline decoration-rule underline-offset-4 hover:decoration-guide-ink hover:text-guide-ink" href={`/learn/${l.slug}`}>{l.title}</Link>{i < own.length - 1 && <span className="text-soft">, </span>}</span>)}
                    {p.upcoming && <span className="text-soft">. More on the way.</span>}
                  </p>
                </section>
              );
            })}
          </div>
          <p className="mt-6 max-w-[70ch] text-lg">
            After that, choose a direction: {styleTracks.map((t, i) => <span key={t.id}>{i > 0 && (i === styleTracks.length - 1 ? " or " : ", ")}<Link className="link" href={`/path/both#${t.id}`}>{t.title.toLowerCase()}</Link></span>)}. Each has its first lesson, and more are being written.
          </p>
        </section>

        <section className="bg-guide-wash">
          <div className="shell grid gap-x-16 gap-y-12 py-16 md:grid-cols-2 lg:py-20">
            <div className="flex gap-5">
              <TutorFace mood="stern" className="size-20 max-sm:size-14" />
              <div>
                <h2 className="text-3xl md:text-4xl">{tutor.name} looks over your shoulder</h2>
                <p className="mt-3 max-w-[52ch] text-lg">
                  A strict little ink bottle who knows every lesson. Gives hints first and answers last. It&rsquo;s not an AI that listens in: the rules run on your device, even without internet. Too strict? You can switch it off.
                </p>
              </div>
            </div>
            <div>
              <h2 className="text-3xl md:text-4xl">What it costs</h2>
              <p className="mt-3 max-w-[52ch] text-lg">
                Nothing. No premium version, no ads, no tracking, no account needed. You need a pen and some paper, and most of what the shops want to sell you is on our list of <Link className="link" href="/equipment/what-not-to-buy">things not to buy</Link>.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
