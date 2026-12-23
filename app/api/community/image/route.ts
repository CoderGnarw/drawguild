import { readUpload } from "@/lib/community/file-store";

/**
 * Serves pictures of the community from our own address, so a visitor’s browser
 * never contacts GitHub. Only GitHub’s own picture hosts are allowed.
 */
const HOSTS = /^(github\.com|user-images\.githubusercontent\.com|private-user-images\.githubusercontent\.com|github-production-user-asset-[\w-]+\.s3\.amazonaws\.com)$/;
const TYPES = /^image\/(jpeg|png|webp|gif|avif)$/;
const MAX = 12 * 1024 * 1024;

const headers = (type: string) => ({
  "Content-Type": type,
  "Cache-Control": "public, max-age=86400, s-maxage=604800",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
});
const missing = () => new Response("Not found", { status: 404 });

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const file = q.get("file");
  if (file) {
    const found = await readUpload(file);
    return found ? new Response(found.bytes, { headers: headers(found.type) }) : missing();
  }

  let url: URL;
  try { url = new URL(q.get("url") ?? ""); } catch { return missing(); }
  if (url.hostname === "github.com" && !url.pathname.startsWith("/user-attachments/assets/")) return missing();
  try {
    // Follow redirects by hand, so that every stop is checked.
    for (let hop = 0; hop < 4; hop++) {
      if (url.protocol !== "https:" || !HOSTS.test(url.hostname)) return missing();
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
      const to = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && to) { url = new URL(to, url); continue; }
      const type = res.headers.get("content-type")?.split(";")[0] ?? "";
      if (!res.ok || !TYPES.test(type) || Number(res.headers.get("content-length") ?? 0) > MAX) return missing();
      const bytes = await res.arrayBuffer();
      return bytes.byteLength > MAX ? missing() : new Response(bytes, { headers: headers(type) });
    }
  } catch { /* slow or gone */ }
  return missing();
}
