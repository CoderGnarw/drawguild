import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/bits";

export const metadata: Metadata = { title: "You are offline", robots: { index: false } };

export default function OfflinePage() {
  return (
    <div className="shell">
      <PageHead title="This page needs a connection">The rest of the school doesn&rsquo;t. All lessons, the drills, the canvas and your progress are on this device.</PageHead>
      <div className="flex flex-wrap gap-3"><Link className="btn" href="/dashboard">Go on learning</Link><Link className="btn btn-quiet" href="/practice">Draw something</Link></div>
    </div>
  );
}
