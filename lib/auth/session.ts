import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { canSign, sign, verify } from "./sign";

const COOKIE = "drawguild_session";
const DAYS = 30;

const sessionSchema = z.object({ id: z.string(), name: z.string(), exp: z.number() });
export type Session = Pick<z.infer<typeof sessionSchema>, "id" | "name">;

/**
 * Accounts exist for the community only. They hold a name and nothing else.
 * - GitHub: set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and AUTH_SECRET.
 * - Name only: for local development and private servers (AUTH_ALLOW_NAMES=1).
 * A magic-link provider would be a third entry here plus one route.
 */
export function providers() {
  return {
    github: canSign() && Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    name: canSign() && (process.env.AUTH_ALLOW_NAMES === "1" || process.env.NODE_ENV !== "production"),
  };
}

export async function getSession(): Promise<Session | null> {
  const parsed = sessionSchema.safeParse(verify((await cookies()).get(COOKIE)?.value));
  if (!parsed.success || parsed.data.exp < Date.now()) return null;
  return { id: parsed.data.id, name: parsed.data.name };
}

export async function startSession(session: Session) {
  (await cookies()).set(COOKIE, sign({ ...session, exp: Date.now() + DAYS * 86_400_000 }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Editors review lesson ideas and can remove posts. EDITORS="octocat,hubot" */
export function isEditor(session: Session | null): boolean {
  if (!session) return false;
  const names = (process.env.EDITORS ?? "").split(",").map((n) => n.trim().toLowerCase()).filter(Boolean);
  if (session.id.startsWith("github:")) return names.includes(session.id.slice(7).toLowerCase());
  // Anybody can type any name, so name accounts are only trusted during development.
  return process.env.NODE_ENV === "development" && names.includes(session.name.toLowerCase());
}

/** Only ever send people back to a page of this site. */
export const safePath = (path: unknown, fallback = "/community") =>
  typeof path === "string" && /^\/(?![/\\])[^\s\\]*$/.test(path) ? path : fallback;
