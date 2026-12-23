import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { originOf } from "@/lib/auth/origin";
import { providers, safePath, startSession } from "@/lib/auth/session";
import { verify } from "@/lib/auth/sign";

/** Step two: back from GitHub. We read the name, then throw the token away. */
export async function GET(request: Request) {
  const jar = await cookies();
  const saved = z.object({ state: z.string(), back: z.string() }).safeParse(verify(jar.get("drawguild_oauth")?.value));
  jar.delete({ name: "drawguild_oauth", path: "/api/auth" });
  const q = new URL(request.url).searchParams;
  const origin = originOf(request);
  const back = safePath(saved.data?.back);
  const failed = () => NextResponse.redirect(`${origin}/community?signin=failed`);
  if (!providers().github || !saved.success || q.get("state") !== saved.data.state || !q.get("code")) return failed();

  try {
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code: q.get("code"), redirect_uri: `${origin}/api/auth/github/callback` }),
    });
    const { access_token } = z.object({ access_token: z.string() }).parse(await res.json());
    const user = z.object({ login: z.string() }).parse(await (await fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${access_token}`, "User-Agent": "drawguild" } })).json());
    await startSession({ id: `github:${user.login}`, name: user.login });
    return NextResponse.redirect(`${origin}${back}`);
  } catch {
    return failed();
  }
}
