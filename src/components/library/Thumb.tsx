"use client";
import { useEffect, useRef, useState } from "react";
import type { Asset } from "@/contracts";
import { getDownloadUrl } from "@/components/lib/client";
import { isImage } from "./assetMeta";

/** Lazy image thumbnail: fetches the signed URL only when the card scrolls into view. */
export function Thumb({ asset }: { asset: Asset }) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string>();
  const img = isImage(asset);
  useEffect(() => {
    const el = ref.current;
    if (!img || !el) return;
    let live = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      void getDownloadUrl(asset.id).then((r) => {
        if (live && r.ok) setSrc(typeof r.data === "string" ? r.data : r.data.url);
      });
    });
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
    };
  }, [asset.id, img]);
  return (
    <div ref={ref} className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-black/[0.04]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={asset.title} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="text-xs font-medium uppercase tracking-wide text-muted">{asset.fileType}</span>
      )}
    </div>
  );
}
