"use client";

import { useEffect, useState } from "react";
import { indexedBlobs } from "@/lib/storage/browser";

/** Shows a picture that lives in this browser’s own storage. */
export function StoredImage({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let made: string | undefined, live = true;
    indexedBlobs.get<Blob>(id).then((b) => { if (b && live) setUrl((made = URL.createObjectURL(b))); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  // eslint-disable-next-line @next/next/no-img-element -- a blob from this device, nothing to optimize
  return url ? <img src={url} alt={alt} className={className} /> : <span className={`block bg-rule ${className ?? ""}`} />;
}

/** Photos from phones are huge. 1600 pixels are plenty to see your lines. */
export async function shrinkImage(file: Blob, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not read the image"))), "image/jpeg", 0.85));
}
