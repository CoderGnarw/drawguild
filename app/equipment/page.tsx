import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/bits";
import { Icon } from "@/components/ui/icon";
import { getLibrary, type Guide } from "@/lib/content/loader";

export const metadata: Metadata = { title: "Equipment", description: "What you need to draw, what can wait, and what not to buy. Four price levels for everything, starting at zero." };

const Essentials = ({ g }: { g: Guide }) => {
  const [zero, budget] = ["zero", "budget"].map((t) => g.meta.tiers.find((x) => x.tier === t)!);
  return (
    <section className="flex flex-col border-t-4 border-ink pt-5">
      <h2 className="text-3xl md:text-4xl"><Link href={`/equipment/${g.meta.slug}`} className="hover:text-guide-ink">{g.meta.title}</Link></h2>
      <p className="mt-2 text-lg text-soft">{g.meta.description}</p>
      <dl className="mt-5 grid gap-4">
        <div><dt className="font-semibold">For nothing</dt><dd>{zero.pick}.</dd></div>
        <div><dt className="font-semibold">{budget.cost}</dt><dd>{budget.pick}.</dd></div>
      </dl>
      <p className="mt-5"><Link href={`/equipment/${g.meta.slug}`} className="btn btn-quiet">Read the guide<Icon name="arrow" /></Link></p>
    </section>
  );
};

export default function EquipmentPage() {
  const { guides } = getLibrary();
  const essentials = guides.filter((g) => g.meta.kind === "essentials").sort((a) => (a.meta.medium === "classic" ? -1 : 1));
  const avoid = guides.find((g) => g.meta.kind === "avoid")!;
  const deep = guides.filter((g) => g.meta.kind === "guide");
  return (
    <div className="shell">
      <PageHead title="Equipment">Start with the least you can get away with. Buy the next thing when you can say what the old one is missing.</PageHead>
      <div className="grid gap-x-14 gap-y-12 md:grid-cols-2">{essentials.map((g) => <Essentials key={g.meta.slug} g={g} />)}</div>

      <section className="mt-16 rounded-md bg-red-wash p-6 md:p-10">
        <h2 className="text-3xl md:text-4xl">{avoid.meta.title}</h2>
        <p className="mt-3 max-w-[62ch] text-lg">The 72-piece set. The rubber stylus. The pack of 500 brushes. Before you spend money, read this list. It&rsquo;s the most useful page in this section.</p>
        <p className="mt-5"><Link href={`/equipment/${avoid.meta.slug}`} className="btn">Read the list<Icon name="arrow" /></Link></p>
      </section>

      <section className="mt-16">
        <h2 className="text-3xl md:text-4xl">When you want to know more</h2>
        <p className="mt-2 max-w-[62ch] text-lg text-soft">You don&rsquo;t need any of this to begin. Lessons will point you to the right guide when it matters.</p>
        <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">
          {([["classic", "Paper and paint"], ["digital", "Tablet and software"]] as const).map(([m, title]) => (
            <section key={m}>
              <h3 className="text-2xl">{title}</h3>
              <ul className="mt-3 border-t">
                {deep.filter((g) => g.meta.medium === m).map((g) => (
                  <li key={g.meta.slug} className="border-b py-4"><Link href={`/equipment/${g.meta.slug}`} className="link text-lg font-semibold">{g.meta.title}</Link><p className="mt-0.5 text-soft">{g.meta.description}</p></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
      <p className="mt-10 max-w-[62ch] text-soft">We don&rsquo;t get paid by anyone. There are no affiliate links here, and there never will be.</p>
    </div>
  );
}
