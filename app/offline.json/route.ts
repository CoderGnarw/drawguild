import { METHODS } from "@/lib/config/curriculum";
import { getLibrary } from "@/lib/content/loader";

export const dynamic = "force-static";

/** What the service worker saves. The version changes with every deployment. */
export function GET() {
  const { lessons, guides } = getLibrary();
  return Response.json({
    version: process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()),
    pages: [
      "/", "/onboarding", "/dashboard", "/path", ...METHODS.map((m) => `/path/${m}`), "/practice", "/homework", "/equipment", "/glossary", "/about", "/contribute", "/privacy", "/offline",
      ...lessons.flatMap((l) => [`/learn/${l.meta.slug}`, `/homework/${l.meta.slug}`]),
      ...guides.map((g) => `/equipment/${g.meta.slug}`),
    ],
  });
}
