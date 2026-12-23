import "server-only";
import { z } from "zod";
import { sign, verify } from "@/lib/auth/sign";
import { repoUrl, site } from "@/lib/config/site";
import { kindFromLabels, parseForm, takeImages } from "./parse";
import { KINDS, type Author, type CommunityStore, type NewThread, type Reply, type Status, type Thread } from "./types";

/**
 * Keeps posts as issues of the project’s own repository: free, permanent, and
 * GitHub’s moderation tools come with it. Reading needs no setup. To let people
 * post without leaving the site, set GITHUB_COMMUNITY_TOKEN to a fine-grained
 * token that may write issues in this one repository, and nothing else.
 */
const api = `https://api.github.com/repos/${site.repo.owner}/${site.repo.name}`;
const token = () => process.env.GITHUB_COMMUNITY_TOKEN;

const issueSchema = z.object({
  number: z.number(),
  title: z.string(),
  body: z.string().nullable(),
  user: z.object({ login: z.string() }).nullable(),
  labels: z.array(z.union([z.string(), z.object({ name: z.string().nullish() })])),
  comments: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  html_url: z.string(),
  state_reason: z.string().nullish(),
  pull_request: z.unknown().optional(),
  author_association: z.string().optional(),
});
type Issue = z.infer<typeof issueSchema>;
const commentSchema = z.object({ id: z.number(), body: z.string().nullish(), user: z.object({ login: z.string() }).nullable(), created_at: z.string(), author_association: z.string().optional() });

/**
 * Posts made through the site carry a signed note about who wrote them. Anybody
 * can copy such a note, so it only counts on posts by accounts that may write
 * to the repository, like the one our token belongs to.
 */
const TRUSTED = ["OWNER", "MEMBER", "COLLABORATOR"];
const noteSchema = z.object({ author: z.object({ id: z.string(), name: z.string() }), kind: z.enum(KINDS).optional(), topic: z.string().optional() });
const NOTE = /<!-- drawguild:([\w-]+\.[\w-]+) -->/;
const readNote = (body: string, association?: string) =>
  TRUSTED.includes(association ?? "") ? noteSchema.safeParse(verify(NOTE.exec(body)?.[1])).data : undefined;
const withNote = (body: string, note: z.infer<typeof noteSchema>) => `${body}\n\n<!-- drawguild:${sign(note)} -->`;

async function call(path: string, init: RequestInit = {}) {
  const write = init.method && init.method !== "GET";
  const res = await fetch(`${api}${path}`, {
    ...init,
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "drawguild", ...(token() ? { Authorization: `Bearer ${token()}` } : {}) },
    ...(write ? { cache: "no-store" as const } : { next: { revalidate: 120, tags: ["community"] } }),
  });
  if (res.status === 404 && !write) return null;
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return res.status === 204 ? null : res.json();
}

const proxied = (url: string) => `/api/community/image?url=${encodeURIComponent(url)}`;

const author = (login: string | undefined): Author => ({ id: `github:${login ?? "ghost"}`, name: login ?? "Deleted account" });

/** Turns an issue into a post. Ordinary bug reports return null. */
export function toThread(i: Issue): Thread | null {
  if (i.pull_request || i.state_reason === "not_planned") return null;
  const labels = i.labels.map((l) => (typeof l === "string" ? l : (l.name ?? "")));
  const raw = i.body ?? "";
  const note = readNote(raw, i.author_association);
  const form = parseForm(raw);
  const kind = note?.kind ?? kindFromLabels(labels) ?? form.kind;
  if (!kind) return null;
  const status: Status = labels.includes("review: accepted") ? "accepted" : labels.includes("review: changes") ? "changes" : labels.includes("review: reading") ? "review" : "open";
  return {
    id: String(i.number), kind, topic: note?.topic ?? form.topic, title: i.title, body: form.body, images: form.images.map(proxied),
    author: note?.author ?? author(i.user?.login), createdAt: i.created_at, updatedAt: i.updated_at, replyCount: i.comments, status, url: i.html_url,
  };
}

export const githubStore: CommunityStore = {
  id: "github",
  get canWrite() { return Boolean(token()); },
  canUpload: false,
  async list() {
    const data = await call("/issues?state=all&sort=updated&per_page=100");
    if (data === null) throw new Error("The repository could not be read.");
    return z.array(issueSchema).parse(data).map(toThread).filter((t) => t !== null);
  },
  async get(id) {
    if (!/^\d{1,9}$/.test(id)) return null;
    const data = await call(`/issues/${id}`);
    const thread = data && toThread(issueSchema.parse(data));
    if (!thread) return null;
    const comments = z.array(commentSchema).parse((await call(`/issues/${id}/comments?per_page=100`)) ?? []);
    const replies = comments.map((c): Reply => ({ id: String(c.id), author: readNote(c.body ?? "", c.author_association)?.author ?? author(c.user?.login), body: takeImages(c.body ?? "").text, createdAt: c.created_at }));
    return { thread, replies };
  },
  async create({ kind, topic, title, body }: NewThread, who) {
    const data = await call("/issues", { method: "POST", body: JSON.stringify({ title, labels: [`community: ${kind}`], body: withNote(body, { author: who, kind, topic }) }) });
    return String(z.object({ number: z.number() }).parse(data).number);
  },
  async reply(id, body, who) {
    await call(`/issues/${Number(id)}/comments`, { method: "POST", body: JSON.stringify({ body: withNote(body, { author: who }) }) });
  },
  async remove(id, replyId) {
    if (replyId) await call(`/issues/comments/${Number(replyId)}`, { method: "DELETE" });
    else await call(`/issues/${Number(id)}`, { method: "PATCH", body: JSON.stringify({ state: "closed", state_reason: "not_planned" }) });
  },
  async setStatus(id, status) {
    const current = issueSchema.parse(await call(`/issues/${Number(id)}`)).labels.map((l) => (typeof l === "string" ? l : (l.name ?? "")));
    const label = { open: null, review: "review: reading", changes: "review: changes", accepted: "review: accepted" }[status];
    await call(`/issues/${Number(id)}/labels`, { method: "PUT", body: JSON.stringify({ labels: [...current.filter((l) => !l.startsWith("review: ")), ...(label ? [label] : [])] }) });
  },
};

/** The form on GitHub, with everything filled in that we already know. */
export function githubFormUrl(kind: Thread["kind"], topic?: string, title?: string) {
  const q = new URLSearchParams({ template: `${kind}.yml` });
  if (title) q.set("title", title);
  if (topic) q.set("topic", topic);
  return `${repoUrl}/issues/new?${q}`;
}
