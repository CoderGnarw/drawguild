import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/bits";
import { repoUrl, site, tutor } from "@/lib/config/site";
import { getLibrary } from "@/lib/content/loader";

export const metadata: Metadata = { title: "About", description: `What ${site.name} is, why it’s free, and how it stays that way.` };

export default function AboutPage() {
  const { books, pictures } = getLibrary();
  const count = (book: string) => Object.values(pictures).filter((p) => p.book === book).length;
  return (
    <article className="shell max-w-4xl">
      <PageHead title={site.motto} />
      <div className="prose text-lg">
        <p>Drawing gets sold as a gift that some people have. We think it&rsquo;s a skill, and skills can be taught. You need someone to show you the steps in the right order, and to tell you honestly when a line wobbles.</p>
        <p>There&rsquo;s plenty of good material on drawing. But it&rsquo;s scattered, it&rsquo;s often expensive, and it&rsquo;s easy to watch for hours without drawing a single line. {site.name} is a school with a beginning, a middle and homework.</p>
        <h2>Why a guild?</h2>
        <p>In a guild, people learned a craft by doing it, next to others who were a few steps ahead. Nobody was talented enough to skip sweeping the workshop. And whoever could do something passed it on.</p>
        <h2>How we teach</h2>
        <ul>
          <li><strong>Fundamentals first.</strong> Lines, form, perspective, light. Whatever style you love is built on these.</li>
          <li><strong>You draw in every lesson.</strong> There are no lessons that you can just read.</li>
          <li><strong>Strict and kind.</strong> We tell you what&rsquo;s wrong, and what to do about it. We don&rsquo;t say &ldquo;amazing&rdquo; when it isn&rsquo;t.</li>
          <li><strong>No locks and no race.</strong> The order is a recommendation. There are no rankings.</li>
        </ul>
        <h2>Free, for good</h2>
        <p>There&rsquo;s no paid version, no advertising and no tracking, now or later. That isn&rsquo;t a phase. The code is under the MIT license and the lessons are under CC BY-SA 4.0. If we ever broke this promise, anyone could take everything and carry on without us.</p>
        <p>The drawing exercises were inspired by long traditions of teaching, and by people who share their knowledge for free. Where we use a video, its author is named next to it.</p>
        <h2>About {tutor.name}</h2>
        <p>{tutor.name} is a set of rules and prewritten answers that runs on your device. It recognizes the topic of your question and gives you a hint, then a clearer one, then an example. It doesn&rsquo;t send anything anywhere, and it can&rsquo;t see your drawings. That&rsquo;s why you check them yourself first.</p>
        <h2 id="pictures">Where the pictures come from</h2>
        <p>The drawings, prints and paintings in the lessons come from old books that are in the public domain. Volunteers of <a href="https://www.gutenberg.org">Project Gutenberg</a> scanned them. Diagrams and pictures without a name were made for {site.name}. No picture here was made by an image generator.</p>
        <ul>
          {Object.entries(books).map(([id, b]) => <li key={id}><a href={b.url}>{b.title}</a>, {b.author}, {b.year}. {count(id)} {count(id) === 1 ? "picture" : "pictures"}.</li>)}
        </ul>
        <h2>Join in</h2>
        <p>You can <Link href="/contribute">write a lesson</Link>, <Link href="/community">talk to others</Link>, or fix a typo. The whole school is <a href={repoUrl}>open on GitHub</a>.</p>
      </div>
    </article>
  );
}
