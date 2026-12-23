"use client";

import { useActionState } from "react";
import { signInWithName, type FormState } from "@/app/community/actions";

export function SignIn({ github, name, back }: { github: boolean; name: boolean; back: string }) {
  const [state, action, busy] = useActionState<FormState, FormData>(signInWithName, {});
  if (!github && !name) return <p className="mt-6 text-soft">Signing in isn&rsquo;t set up on this server.</p>;
  return (
    <div className="sheet mt-6 max-w-xl p-6">
      <h2 className="text-2xl">Sign in to post</h2>
      <p className="mt-2 text-soft">Free, and only needed for the community. We store your name and nothing else. Lessons and progress never need an account.</p>
      {/* A plain link on purpose: this leaves the app for GitHub. */}
      {github && <p className="mt-5"><a className="btn" href={`/api/auth/github?back=${encodeURIComponent(back)}`}>Sign in with GitHub</a></p>}
      {name && (
        <form action={action} className="mt-5">
          <input type="hidden" name="back" value={back} />
          <label htmlFor="signin-name" className="font-semibold">Your name</label>
          <div className="mt-1.5 flex flex-wrap gap-3"><input id="signin-name" name="name" className="field !w-64" autoComplete="nickname" required minLength={2} maxLength={40} /><button className="btn" disabled={busy}>Sign in</button></div>
          {state.error && <p role="alert" className="mt-2 text-red">{state.error}</p>}
          <p className="mt-2 text-[0.95rem] text-soft">You can only edit your posts from this browser. If you clear it, they stay online.</p>
        </form>
      )}
    </div>
  );
}
