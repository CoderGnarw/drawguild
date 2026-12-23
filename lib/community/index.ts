import "server-only";
import { fileStore } from "./file-store";
import { githubStore } from "./github-store";
import type { CommunityStore } from "./types";

/** Vercel forgets files between requests, so it gets the GitHub store. */
export function getCommunity(): CommunityStore {
  const wanted = process.env.COMMUNITY_STORE ?? (process.env.VERCEL ? "github" : "file");
  return wanted === "github" ? githubStore : fileStore;
}
