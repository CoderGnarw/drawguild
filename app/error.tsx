"use client";

import Link from "next/link";
import { PageHead } from "@/components/ui/bits";
import { repoUrl } from "@/lib/config/site";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="shell">
      <PageHead title="Something tore">That&rsquo;s our mistake, not yours. Your progress and your drawings are safe on this device.</PageHead>
      <div className="flex flex-wrap items-center gap-4"><button type="button" className="btn" onClick={reset}>Try again</button><Link className="btn btn-quiet" href="/dashboard">Dashboard</Link></div>
      <p className="mt-8 text-soft">If it keeps happening, <a className="link" href={`${repoUrl}/issues/new?template=bug.yml`}>tell us</a>{error.digest ? ` and mention the code ${error.digest}` : ""}.</p>
    </div>
  );
}
