import Image from "next/image";
import type { ReactNode } from "react";
import type { Picture } from "@/lib/content/schema";

/**
 * A picture with a caption and its maker, as used in lesson MDX:
 * <Pic name="durer-hands">Caption.</Pic>
 * Tall pictures put the caption next to them, so they don't fill the whole screen.
 */
export function PictureFigure({ name, picture, children }: { name: string; picture: Picture; children?: ReactNode }) {
  const [width, height] = picture.size;
  const tall = height > width;
  // Old scans get blurry when they are blown up, and no picture should need scrolling.
  const most = Math.round(Math.min(width * 1.25, (560 * width) / height, 768));
  return (
    <figure className={`not-prose my-7 ${tall ? "gap-6 sm:grid sm:grid-cols-[minmax(0,auto)_minmax(13rem,1fr)] sm:items-end" : ""}`}>
      <Image unoptimized src={`/art/${name}.webp`} width={width} height={height} alt={picture.alt} className="h-auto w-full border bg-white" style={{ maxWidth: most }} />
      <figcaption className="mt-2 max-w-[66ch] text-[0.95rem] text-soft">
        {children}
        {picture.by && picture.book && <span className="mt-1 block text-sm">{picture.by}{picture.title && <>, <cite>{picture.title}</cite></>}. Public domain.</span>}
        {picture.by && !picture.book && picture.title && <span className="mt-1 block text-sm">{picture.title}.</span>}
      </figcaption>
    </figure>
  );
}

/** Two pictures side by side, for comparing. On phones they stack. */
export function Pics({ children }: { children: ReactNode }) {
  return <div className="not-prose my-7 grid items-start gap-6 sm:grid-cols-2 [&>figure]:my-0 [&>figure]:!block">{children}</div>;
}
