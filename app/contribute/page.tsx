import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/bits";
import { repoUrl, site } from "@/lib/config/site";

export const metadata: Metadata = { title: "Contribute", description: "How to write a lesson, improve a guide or fix a mistake." };

export default function ContributePage() {
  return (
    <article className="shell max-w-4xl">
      <PageHead title="Pass it on">You don&rsquo;t have to be a master. You only have to be one step ahead of somebody else, and remember what it was like.</PageHead>
      <div className="prose">
        <h2>Fix something small</h2>
        <p>Every lesson has a link at the bottom that says &ldquo;Edit this lesson&rdquo;. It opens the text on GitHub, where you can suggest a change right in the browser. Typos, unclear sentences and dead links are all welcome.</p>
        <h2>Write a lesson</h2>
        <ol>
          <li><strong>Pitch it.</strong> <Link href="/community/submit-lesson">Tell us in a few sentences</Link> what people will be able to do afterward. An editor answers and helps you to find the right size.</li>
          <li><strong>Write it.</strong> A lesson is a text file with a second file for quiz, homework and tutor answers. The template in the contribution guide takes you through it.</li>
          <li><strong>Send it.</strong> Open a pull request. A program checks that nothing is missing, then a person reads it.</li>
          <li><strong>It goes online</strong> with your name on it, marked as a community lesson.</li>
        </ol>
        <h2>What every lesson needs</h2>
        <ul>
          <li>The idea in plain words, with a question that makes people think</li>
          <li>Steps to follow, with a picture or a video</li>
          <li>One or two things to work out before the answer appears</li>
          <li>Something to draw</li>
          <li>Homework, with three to seven points that people can check themselves</li>
          <li>Hints for the tutor, from gentle to clear</li>
        </ul>
        <h2>How we write</h2>
        <p>Strict, warm, short. We say what&rsquo;s wrong and what to do about it. We never make fun of learners. We don&rsquo;t praise what isn&rsquo;t good. Every technical term is explained the first time it comes up.</p>
        <h2>What it means for your rights</h2>
        <p>Lessons are published under CC BY-SA 4.0. Everybody may use and change them, as long as they name you and share under the same terms. So only send in things that you made yourself, or that have a license that fits.</p>
        <p>The complete guide, with a template you can copy: <a href={`${repoUrl}/blob/${site.repo.branch}/CONTRIBUTING.md`}>CONTRIBUTING.md on GitHub</a>.</p>
      </div>
    </article>
  );
}
