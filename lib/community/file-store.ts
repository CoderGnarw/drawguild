import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Author, CommunityStore, NewThread, Reply, Status, Thread } from "./types";

/**
 * Keeps posts in one JSON file, pictures next to it. Good for your own machine
 * or a small server with a real disk. Serverless hosts forget their files, so
 * they use the GitHub store.
 */
const DIR = process.env.COMMUNITY_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "community");
const FILE = path.join(/* turbopackIgnore: true */ DIR, "threads.json");
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

type Saved = Thread & { replies: Reply[] };

async function readAll(): Promise<Saved[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e; // Never write over a file we could not read.
  }
}

// One write at a time, and never a half-written file.
const queue = globalThis as { __dgWrites?: Promise<unknown> };
function change<T>(edit: (all: Saved[]) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const all = await readAll();
    const result = await edit(all);
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(`${FILE}.tmp`, JSON.stringify(all, null, 1));
    await fs.rename(`${FILE}.tmp`, FILE);
    return result;
  };
  const next = (queue.__dgWrites ?? Promise.resolve()).then(run, run);
  queue.__dgWrites = next.catch(() => {});
  return next;
}

const strip = ({ replies, ...t }: Saved): Thread => ({ ...t, replyCount: replies.length });
const fileOf = (url: string) => new URLSearchParams(url.split("?")[1]).get("file");

export async function readUpload(name: string): Promise<{ bytes: Uint8Array<ArrayBuffer>; type: string } | null> {
  const m = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!m) return null;
  try {
    return { bytes: new Uint8Array(await fs.readFile(path.join(/* turbopackIgnore: true */ DIR, name))), type: `image/${m[1] === "jpg" ? "jpeg" : m[1]}` };
  } catch {
    return null;
  }
}

export const fileStore: CommunityStore = {
  id: "file",
  canWrite: true,
  canUpload: true,
  async list() {
    return (await readAll()).map(strip).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async get(id) {
    const found = (await readAll()).find((t) => t.id === id);
    return found ? { thread: strip(found), replies: found.replies } : null;
  },
  async create({ image, ...input }: NewThread, author: Author) {
    const id = randomUUID().slice(0, 8);
    const images: string[] = [];
    if (image) {
      const name = `${randomUUID()}.${EXT[image.type]}`;
      await fs.mkdir(DIR, { recursive: true });
      await fs.writeFile(path.join(/* turbopackIgnore: true */ DIR, name), image.bytes);
      images.push(`/api/community/image?file=${name}`);
    }
    const now = new Date().toISOString();
    await change((all) => { all.push({ ...input, id, images, author, createdAt: now, updatedAt: now, replyCount: 0, status: "open", replies: [] }); });
    return id;
  },
  async reply(threadId, body, author) {
    await change((all) => {
      const t = all.find((x) => x.id === threadId);
      if (!t) throw new Error("This thread is gone.");
      const now = new Date().toISOString();
      t.replies.push({ id: randomUUID().slice(0, 8), author, body, createdAt: now });
      t.updatedAt = now;
    });
  },
  async remove(threadId, replyId) {
    const files = await change((all) => {
      const i = all.findIndex((x) => x.id === threadId);
      if (i < 0) return [];
      if (replyId) { all[i].replies = all[i].replies.filter((r) => r.id !== replyId); return []; }
      return all.splice(i, 1)[0].images.map(fileOf);
    });
    for (const f of files) if (f) await fs.rm(path.join(/* turbopackIgnore: true */ DIR, path.basename(f)), { force: true });
  },
  async setStatus(threadId, status: Status) {
    await change((all) => { const t = all.find((x) => x.id === threadId); if (t) t.status = status; });
  },
};
