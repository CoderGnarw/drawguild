import type { Metadata } from "next";
import { PageHead } from "@/components/ui/bits";
import { repoUrl, site, tutor } from "@/lib/config/site";

export const metadata: Metadata = { title: "Privacy", description: "What is stored, where, and what isn’t. Short version: it stays on your device." };

export default function PrivacyPage() {
  return (
    <article className="shell max-w-4xl">
      <PageHead title="Privacy">Short version: your progress and your drawings stay on your device. We don&rsquo;t watch you.</PageHead>
      <div className="prose">
        <h2>What stays on your device</h2>
        <p>Your answers from the start, finished lessons, quiz results, homework, photos, drawings and settings are kept in your browser&rsquo;s storage. They&rsquo;re never sent to us. You can save, restore or delete them under <a href="/dashboard#settings">Settings and your data</a>.</p>
        <p>So that everything works offline, the browser also keeps a copy of the lessons.</p>
        <h2>What we don&rsquo;t do</h2>
        <ul>
          <li>No analytics, no tracking, no advertising, no cookie banner, because there&rsquo;s nothing to ask you about</li>
          <li>No fonts, scripts or images loaded from other companies</li>
          <li>No selling or passing on of data. We don&rsquo;t have any</li>
        </ul>
        <h2>{tutor.name}</h2>
        <p>The tutor runs entirely in your browser. What you write to it doesn&rsquo;t leave your device and isn&rsquo;t saved. If there&rsquo;s ever a version that uses an AI model, it will be off by default, and it will explain what happens with your text before you switch it on.</p>
        <h2>Videos</h2>
        <p>Videos come from YouTube in its privacy-enhanced mode. Nothing is loaded from YouTube until you press play. From then on, Google receives your IP address and other technical data. If you don&rsquo;t want that, skip the video. The written steps contain everything you need.</p>
        <h2>Community and sign-in</h2>
        <p>You only need an account if you want to post. When you sign in with GitHub, we ask for no permissions at all and store your user name in a signed cookie that expires after 30 days. The cookie is only there to keep you signed in. A second one helps with signing in and disappears right after.</p>
        <p>What you post is public. Depending on how this server is set up, posts are kept on the server or as public entries in our GitHub project, where GitHub&rsquo;s own privacy statement applies. You can delete your own posts. If something doesn&rsquo;t work, <a href={`${repoUrl}/issues`}>write to us</a>.</p>
        <p>Pictures in posts are delivered through our server, so your browser doesn&rsquo;t contact GitHub when you look at them.</p>
        <h2>Technical data</h2>
        <p>Like every website, the company that hosts {site.name} has to process your IP address to deliver the pages. The official site runs on Vercel, which keeps short-lived technical logs. We don&rsquo;t combine them with anything.</p>
        <h2>Who is responsible</h2>
        <p>{site.name} is an open-source project. You can reach the people behind it through <a href={repoUrl}>GitHub</a>. If you run your own copy, you&rsquo;re responsible for it, so please put your own contact details here.</p>
        <p>You can check all of this: the <a href={repoUrl}>source code</a> is public.</p>
      </div>
    </article>
  );
}
