/*
 * Keeps the school open without a network. On the first visit it quietly saves
 * every lesson with its pictures, the canvas and the drills. It stores pages of this site only,
 * and it never sends anything anywhere.
 */
const PREFIX = "drawguild-";
const INFO = "/__offline-info";

async function current() {
  const names = (await caches.keys()).filter((n) => n.startsWith(PREFIX));
  for (const n of names) if (await (await caches.open(n)).match(INFO)) return n;
  return null;
}

/** Everything a page needs: scripts, styles, pictures, and the fonts inside the styles. */
function assetsIn(text, base) {
  const found = new Set();
  for (const m of text.matchAll(/\/_next\/static\/[\w./~%@[\]()-]+?\.(?:js|css|woff2)/g)) found.add(m[0]);
  for (const m of text.matchAll(/\/art\/(?:small\/)?[\w-]+\.webp/g)) found.add(m[0]);
  if (base) for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!m[1].startsWith("data:")) found.add(new URL(m[1], base).pathname);
  return [...found];
}

async function inBatches(list, size, job) {
  for (let i = 0; i < list.length; i += size) await Promise.all(list.slice(i, i + size).map(job));
}

let running = null;
function refresh() {
  running ??= save().catch(() => {}).finally(() => { running = null; });
  return running;
}

async function save() {
  const res = await fetch("/offline.json", { cache: "no-store" });
  if (!res.ok) return;
  const { version, pages } = await res.json();
  const name = PREFIX + version;
  if ((await current()) === name) return;

  const cache = await caches.open(name);
  const seen = new Set();
  const asset = async (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    // Files in /_next/static never change. A picture can, so the browser asks if its copy is still good.
    const old = path.startsWith("/_next/static/") ? await caches.match(path) : null;
    const r = old ?? (await fetch(path));
    if (!r.ok) return;
    if (path.endsWith(".css")) await inBatches(assetsIn(await r.clone().text(), new URL(path, self.location.origin)), 6, asset);
    await cache.put(path, r);
  };
  await inBatches(pages, 4, async (path) => {
    const r = await fetch(path, { cache: "no-cache" });
    if (!r.ok || r.redirected) throw new Error(path);
    const html = await r.clone().text();
    await cache.put(path, r);
    await inBatches(assetsIn(html), 6, asset);
  });
  await inBatches(["/icon.svg", "/manifest.webmanifest"], 2, asset);
  // The note goes in last: a half-saved copy never counts as complete.
  await cache.put(INFO, new Response(version));
  for (const n of await caches.keys()) if (n.startsWith(PREFIX) && n !== name) await caches.delete(n);
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => { if (e.data === "refresh") e.waitUntil(refresh()); });

const saved = (request) => caches.match(request, { ignoreSearch: true, ignoreVary: true });

async function page(request) {
  const network = fetch(request);
  network.catch(() => {});
  const slow = new Promise((ok) => setTimeout(ok, 5000));
  try {
    const first = await Promise.race([network, slow]);
    if (first) return first;
    return (await saved(new URL(request.url).pathname)) ?? (await network);
  } catch {
    return (await saved(new URL(request.url).pathname)) ?? (await saved("/offline")) ?? Response.error();
  }
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") e.respondWith(page(request));
  else if (url.pathname.startsWith("/_next/static/")) e.respondWith(saved(request).then((r) => r ?? fetch(request)));
  else if (url.pathname === "/icon.svg" || url.pathname.startsWith("/art/")) e.respondWith(fetch(request).catch(async () => (await saved(request)) ?? Response.error()));
});
