import Link from "next/link";
import { repoUrl, site } from "@/lib/config/site";

export function Footer() {
  return (
    <footer className="site mt-24 border-t">
      <div className="shell flex flex-wrap items-start justify-between gap-x-12 gap-y-6 py-10 text-[0.98rem]">
        <p className="max-w-sm text-soft">
          <span className="font-display text-xl text-ink">{site.motto}</span>
          <br />
          {site.name} is free forever. No paywall, no ads, no tracking.
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li><Link className="link" href="/about">About</Link></li>
          <li><Link className="link" href="/contribute">Contribute</Link></li>
          <li><Link className="link" href="/privacy">Privacy</Link></li>
          <li><a className="link" href={repoUrl}>Source code</a></li>
        </ul>
      </div>
    </footer>
  );
}
