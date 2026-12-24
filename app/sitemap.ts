import type { MetadataRoute } from "next";
import { METHODS } from "@/lib/config/curriculum";
import { site } from "@/lib/config/site";
import { getLibrary } from "@/lib/content/loader";

export default function sitemap(): MetadataRoute.Sitemap {
  const { lessons, guides } = getLibrary();
  const pages = ["", "/path", ...METHODS.map((m) => `/path/${m}`), "/practice", "/equipment", "/community", "/glossary", "/about", "/contribute", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}` })),
    ...lessons.map((l) => ({ url: `${site.url}/learn/${l.meta.slug}` })),
    ...guides.map((g) => ({ url: `${site.url}/equipment/${g.meta.slug}`, lastModified: g.meta.reviewed })),
  ];
}
