import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Small signed values for cookies and post markers. In development a random
 * secret is enough. In production signing is off until AUTH_SECRET is set.
 */
const store = globalThis as { __dgSecret?: string };
function secret(): string | null {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") return null;
  return (store.__dgSecret ??= randomBytes(32).toString("hex"));
}

export const canSign = () => secret() !== null;

const mac = (text: string, key: string) => createHmac("sha256", key).update(text).digest("base64url");

export function sign(value: unknown): string {
  const key = secret();
  if (!key) throw new Error("AUTH_SECRET is not set");
  const text = Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${text}.${mac(text, key)}`;
}

export function verify(token: string | undefined): unknown {
  const key = secret();
  if (!key || !token) return null;
  const [text, given] = token.split(".");
  if (!text || !given) return null;
  const a = Buffer.from(mac(text, key)), b = Buffer.from(given);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(text, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}
