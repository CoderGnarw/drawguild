"use client";

import { useState } from "react";
import { useOnline } from "@/components/layout/offline";
import { Icon } from "@/components/ui/icon";

/**
 * A curated video. Nothing is loaded from YouTube until somebody presses play,
 * and then only from the privacy-enhanced player. Files of our own go in `src`.
 */
export function Video({ id, src, title, by, note }: { id?: string; src?: string; title: string; by: string; note?: string }) {
  const [playing, setPlaying] = useState(false);
  const online = useOnline();
  return (
    <figure className="not-prose my-7">
      <div className="relative aspect-video overflow-hidden rounded-md bg-[#1a2033] text-white">
        {src ? <video src={src} controls preload="none" className="size-full" /> : playing ? (
          <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={`${title}, by ${by}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" disabled={!online} onClick={() => setPlaying(true)} className="group grid size-full overflow-hidden place-items-center p-5 text-center disabled:opacity-80">
            <span className="grid justify-items-center gap-2 sm:gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-white text-[#1a2033] transition-transform group-hover:scale-105"><Icon name="play" className="size-6 translate-x-0.5" /></span>
              <span className="max-w-xl font-display text-xl sm:text-3xl">{title}</span>
              <span className="text-sm opacity-85 sm:text-[0.95rem]">{online ? `${by}. Press play to load it from YouTube.` : "Needs a connection. The steps below work without it."}</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-[0.95rem] text-soft">
        Video by {by}.{note && ` ${note}`} {id && <a className="link" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>}
      </figcaption>
    </figure>
  );
}
