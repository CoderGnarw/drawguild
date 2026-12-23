import Link from "next/link";
import { PageHead } from "@/components/ui/bits";

export default function NotFound() {
  return (
    <div className="shell">
      <PageHead title="Nothing drawn here yet">This page doesn&rsquo;t exist, or it has moved.</PageHead>
      <div className="flex flex-wrap gap-3"><Link className="btn" href="/path">All lessons</Link><Link className="btn btn-quiet" href="/">Home</Link></div>
    </div>
  );
}
