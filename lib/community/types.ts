export const KINDS = ["talk", "artwork", "lesson"] as const;
export type Kind = (typeof KINDS)[number];

/** Only lesson ideas use the review states. Everything else stays "open". */
export const STATUSES = ["open", "review", "changes", "accepted"] as const;
export type Status = (typeof STATUSES)[number];
export const statusText: Record<Status, string> = { open: "New", review: "Being read", changes: "Needs changes", accepted: "Accepted" };

export interface Author {
  /** Stable id, for example "github:octocat". Decides who may delete a post. */
  id: string;
  name: string;
}

export interface Reply {
  id: string;
  author: Author;
  body: string;
  createdAt: string;
}

export interface Thread {
  id: string;
  kind: Kind;
  /** "lesson:<slug>" or the id of a general topic. */
  topic: string;
  title: string;
  body: string;
  /** Addresses on our own server. The browser never talks to anybody else. */
  images: string[];
  author: Author;
  createdAt: string;
  updatedAt: string;
  replyCount: number;
  status: Status;
  /** Where the post lives, if that is somewhere else. */
  url?: string;
}

export interface NewThread {
  kind: Kind;
  topic: string;
  title: string;
  body: string;
  image?: { bytes: Uint8Array; type: "image/jpeg" | "image/png" | "image/webp" };
}

/** Where posts are kept. Add a database later by writing one more of these. */
export interface CommunityStore {
  readonly id: "file" | "github";
  /** Can this server save posts itself, or does it have to send people to GitHub? */
  readonly canWrite: boolean;
  readonly canUpload: boolean;
  list(): Promise<Thread[]>;
  get(id: string): Promise<{ thread: Thread; replies: Reply[] } | null>;
  create(input: NewThread, author: Author): Promise<string>;
  reply(threadId: string, body: string, author: Author): Promise<void>;
  /** Removes a reply, or the whole thread when no reply is named. */
  remove(threadId: string, replyId?: string): Promise<void>;
  setStatus(threadId: string, status: Status): Promise<void>;
}

export const generalTopics = [
  { id: "practice", title: "Practice and motivation" },
  { id: "tools", title: "Tools and setup" },
  { id: "feedback", title: "Feedback on a drawing" },
  { id: "general", title: "Everything else" },
] as const;
