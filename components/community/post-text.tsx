import { Fragment, type ReactNode } from "react";

/**
 * Shows what people wrote. A tiny subset of Markdown and never any HTML, so a
 * post can’t do anything except be read.
 */
const INLINE = /(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"'])/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).filter(Boolean).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const md = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part);
    const href = md?.[2] ?? (/^https?:\/\//.test(part) ? part : null);
    return href ? <a key={i} className="link break-words" href={href} rel="nofollow ugc noopener noreferrer" target="_blank">{md?.[1] ?? part}</a> : <Fragment key={i}>{part}</Fragment>;
  });
}

export function PostText({ children }: { children: string }) {
  return (
    <div className="grid max-w-[68ch] gap-3 break-words">
      {children.split(/\n{2,}/).filter((b) => b.trim()).map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*[-*] /.test(l))) return <ul key={i} className="grid list-disc gap-1 pl-5">{lines.map((l, n) => <li key={n}>{inline(l.replace(/^\s*[-*] /, ""))}</li>)}</ul>;
        if (lines.every((l) => l.startsWith(">"))) return <blockquote key={i} className="border-l-4 border-rule pl-4 text-soft">{inline(lines.map((l) => l.replace(/^> ?/, "")).join(" "))}</blockquote>;
        return <p key={i}>{lines.map((l, n) => <Fragment key={n}>{n > 0 && <br />}{inline(l.replace(/^#{1,6} /, ""))}</Fragment>)}</p>;
      })}
    </div>
  );
}
