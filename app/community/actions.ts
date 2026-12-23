"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endSession, getSession, isEditor, providers, safePath, startSession, type Session } from "@/lib/auth/session";
import { getCommunity } from "@/lib/community";
import { cleanTopic } from "@/lib/community/parse";
import { KINDS, STATUSES, type NewThread } from "@/lib/community/types";

export interface FormState { error?: string; ok?: number }

const text = (min: number, max: number, what: string) => z.string().trim().min(min, `${what} is too short.`).max(max, `${what} is too long. At most ${max} characters.`);

/** Slows down spam and double clicks. One post every ten seconds per person. */
const last = globalThis as { __dgLast?: Map<string, number> };
function tooFast(s: Session) {
  const seen = (last.__dgLast ??= new Map());
  const wait = Date.now() - (seen.get(s.id) ?? 0) < 10_000;
  if (!wait) seen.set(s.id, Date.now());
  if (seen.size > 5000) seen.clear();
  return wait;
}

async function writer(): Promise<Session | string> {
  if (!getCommunity().canWrite) return "Posting is not set up on this server.";
  const session = await getSession();
  if (!session) return "Please sign in first.";
  return tooFast(session) ? "That was quick. Wait ten seconds and send it again." : session;
}

/** Trust the bytes, not the file name. */
async function readImage(file: FormDataEntryValue | null): Promise<NewThread["image"] | string | undefined> {
  if (!(file instanceof File) || !file.size) return undefined;
  if (file.size > 4 * 1024 * 1024) return "The picture is too big. At most 4 MB.";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = Buffer.from(bytes.subarray(0, 12));
  if (head[0] === 0xff && head[1] === 0xd8) return { bytes, type: "image/jpeg" };
  if (head.subarray(1, 4).toString() === "PNG") return { bytes, type: "image/png" };
  if (head.subarray(0, 4).toString() === "RIFF" && head.subarray(8, 12).toString() === "WEBP") return { bytes, type: "image/webp" };
  return "That isn’t a JPG, PNG or WebP picture.";
}

export async function createThread(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ kind: z.enum(KINDS), topic: z.string(), title: text(4, 120, "The title"), body: text(10, 6000, "The text") }).safeParse(Object.fromEntries(["kind", "topic", "title", "body"].map((k) => [k, form.get(k)])));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const image = await readImage(form.get("image"));
  if (typeof image === "string") return { error: image };
  if (parsed.data.kind === "artwork") {
    if (!image) return { error: "There’s no picture yet. Add one first." };
    if (form.get("own") !== "on") return { error: "Please confirm that you made this picture yourself." };
  }
  const who = await writer();
  if (typeof who === "string") return { error: who };
  let id: string;
  try {
    id = await getCommunity().create({ ...parsed.data, topic: cleanTopic(parsed.data.topic), image }, who);
  } catch {
    return { error: "That couldn’t be saved. Your text is still here, so try again in a minute." };
  }
  updateTag("community");
  redirect(`/community/${id}`);
}

export async function addReply(threadId: string, _: FormState, form: FormData): Promise<FormState> {
  const worked = String(form.get("worked") ?? "").trim(), next = String(form.get("next") ?? "").trim();
  if (form.has("worked") && (!worked || !next)) return { error: "Please fill in both parts. Praise alone helps as little as criticism alone." };
  const body = form.has("worked") ? `**What works**\n${worked}\n\n**What to try next**\n${next}` : String(form.get("body") ?? "");
  const parsed = text(3, 4000, "Your answer").safeParse(body);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const who = await writer();
  if (typeof who === "string") return { error: who };
  try {
    await getCommunity().reply(threadId, parsed.data, who);
  } catch {
    return { error: "That couldn’t be saved. Your text is still here, so try again in a minute." };
  }
  updateTag("community");
  return { ok: Date.now() };
}

export async function removePost(threadId: string, replyId?: string) {
  const session = await getSession();
  const found = await getCommunity().get(threadId);
  const post = replyId ? found?.replies.find((r) => r.id === replyId) : found?.thread;
  if (!session || !post || (post.author.id !== session.id && !isEditor(session))) return;
  await getCommunity().remove(threadId, replyId);
  updateTag("community");
  redirect(replyId ? `/community/${threadId}` : "/community");
}

export async function setStatus(threadId: string, form: FormData) {
  const status = z.enum(STATUSES).safeParse(form.get("status"));
  if (!status.success || !isEditor(await getSession())) return;
  await getCommunity().setStatus(threadId, status.data);
  updateTag("community");
  redirect(`/community/${threadId}`);
}

export async function signInWithName(_: FormState, form: FormData): Promise<FormState> {
  if (!providers().name) return { error: "Signing in with a name is switched off here." };
  const name = z.string().trim().min(2, "At least two characters.").max(40, "At most 40 characters.").regex(/^[\p{L}\p{N} ._-]+$/u, "Letters, numbers, spaces, dots and dashes only.").safeParse(form.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };
  await startSession({ id: `name:${randomUUID()}`, name: name.data });
  redirect(safePath(form.get("back")));
}

export async function signOut() {
  await endSession();
  redirect("/community");
}
