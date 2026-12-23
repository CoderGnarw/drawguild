import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { providers, safePath } from "@/lib/auth/session";
import { sign } from "@/lib/auth/sign";
import { originOf } from "@/lib/auth/origin";

/** Step one: off to GitHub. We ask for no permissions at all, only who you are. */
export async function GET(request: Request) {
  if (!providers().github) return new NextResponse("Sign-in is not set up on this server.", { status: 404 });
  const url = new URL(request.url);
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("drawguild_oauth", sign({ state, back: safePath(url.searchParams.get("back")) }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth", maxAge: 600 });
  const to = new URL("https://github.com/login/oauth/authorize");
  to.search = new URLSearchParams({ client_id: process.env.GITHUB_CLIENT_ID!, redirect_uri: `${originOf(request)}/api/auth/github/callback`, state }).toString();
  return NextResponse.redirect(to);
}
