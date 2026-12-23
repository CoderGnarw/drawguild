import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterAll, describe, expect, it, vi } from "vitest";
import { parse as parseYaml } from "yaml";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "drawguild-"));
vi.stubEnv("COMMUNITY_DIR", dir);
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));

const { fileStore, readUpload } = await import("@/lib/community/file-store");
const { toThread } = await import("@/lib/community/github-store");
const { FORM_LABELS, parseForm, cleanTopic } = await import("@/lib/community/parse");
const { PostText } = await import("@/components/community/post-text");
const { safePath } = await import("@/lib/auth/session");
const { sign, verify } = await import("@/lib/auth/sign");
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

const issue = (over: object) => ({ number: 7, title: "Boxes, day four", body: "", user: { login: "mara" }, labels: [], comments: 2, created_at: "2026-12-01T10:00:00Z", updated_at: "2026-12-02T10:00:00Z", html_url: "https://github.com/x/y/issues/7", ...over });
const artwork = `### Lesson or topic\n\nlesson:boxes\n\n### Your picture\n\n<img width="900" alt="boxes" src="https://github.com/user-attachments/assets/abc-1" />\n\n### What did you try?\n\nTwelve boxes\n\n### What do you want to know?\n\n_No response_`;

describe("posts from GitHub forms", () => {
  it("reads topic, picture and answers", () => {
    const p = parseForm(artwork);
    expect(p).toMatchObject({ kind: "artwork", topic: "lesson:boxes", images: ["https://github.com/user-attachments/assets/abc-1"] });
    expect(p.body).toContain("Twelve boxes");
    expect(p.body).not.toContain("No response");
  });
  it("shows pictures through our own server", () => {
    expect(toThread(issue({ body: artwork }))!.images[0]).toMatch(/^\/api\/community\/image\?url=https%3A/);
  });
  it("ignores bug reports, pull requests and removed posts", () => {
    expect(toThread(issue({ body: "It crashes" }))).toBeNull();
    expect(toThread(issue({ body: artwork, pull_request: {} }))).toBeNull();
    expect(toThread(issue({ body: artwork, state_reason: "not_planned" }))).toBeNull();
  });
  it("only believes a signed name from accounts with write access", () => {
    const body = `Hello there\n\n<!-- drawguild:${sign({ author: { id: "github:lea", name: "lea" }, kind: "talk", topic: "general" })} -->`;
    expect(toThread(issue({ body, author_association: "OWNER" }))!.author.name).toBe("lea");
    expect(toThread(issue({ body, author_association: "NONE", labels: ["community: talk"] }))!.author.name).toBe("mara");
    expect(toThread(issue({ body, author_association: "OWNER" }))!.body).toBe("Hello there");
  });
  it("uses the same words as the issue forms", () => {
    const labels = ["talk", "artwork", "lesson"].flatMap((f) => (parseYaml(fs.readFileSync(`.github/ISSUE_TEMPLATE/${f}.yml`, "utf8")).body as { attributes: { label: string } }[]).map((b) => b.attributes.label));
    for (const l of Object.values(FORM_LABELS)) expect(labels).toContain(l);
  });
  it("falls back to a general topic", () => expect(cleanTopic("<script>")).toBe("general"));
});

describe("file store", () => {
  const lea = { id: "name:1", name: "Lea" };
  it("keeps every post when many arrive at once", async () => {
    await Promise.all(Array.from({ length: 12 }, (_, i) => fileStore.create({ kind: "talk", topic: "general", title: `Post ${i}`, body: "text" }, lea)));
    expect(await fileStore.list()).toHaveLength(12);
  });
  it("saves a picture and deletes it with the post", async () => {
    const id = await fileStore.create({ kind: "artwork", topic: "feedback", title: "Cup", body: "A cup", image: { bytes: new Uint8Array([1, 2, 3]), type: "image/png" } }, lea);
    const file = new URLSearchParams((await fileStore.get(id))!.thread.images[0].split("?")[1]).get("file")!;
    expect((await readUpload(file))!.type).toBe("image/png");
    await fileStore.reply(id, "Nice handle", lea);
    expect((await fileStore.get(id))!.replies).toHaveLength(1);
    await fileStore.remove(id);
    expect(await fileStore.get(id)).toBeNull();
    expect(await readUpload(file)).toBeNull();
  });
  it("never reads outside its folder", async () => expect(await readUpload("../threads.json")).toBeNull());
});

describe("safety", () => {
  it("shows HTML as text", () => {
    const html = renderToStaticMarkup(createElement(PostText, null, "<img src=x onerror=alert(1)> **bold** [a](javascript:alert(1)) https://example.com/a."));
    expect(html).not.toContain("<img");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).not.toContain('href="javascript');
    expect(html).toContain('href="https://example.com/a"');
  });
  it("rejects changed cookies", () => {
    const t = sign({ id: "github:lea" });
    expect(verify(t)).toEqual({ id: "github:lea" });
    expect(verify(`${Buffer.from('{"id":"github:mara"}').toString("base64url")}.${t.split(".")[1]}`)).toBeNull();
  });
  it("only redirects within the site", () => {
    expect(safePath("/community/ask?topic=lesson%3Aboxes")).toBe("/community/ask?topic=lesson%3Aboxes");
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", undefined]) expect(safePath(bad)).toBe("/community");
  });
});
