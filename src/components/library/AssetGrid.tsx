"use client";
import { useState } from "react";
import type { Asset } from "@/contracts";
import { getDownloadUrl } from "@/components/lib/client";
import { Badge, EmptyState, ErrorNote } from "@/components/ui/primitives";
import { driveUrl, noteOf, visibleTags } from "./assetMeta";
import { Thumb } from "./Thumb";

/** Card grid used by the Design library. */
export function AssetGrid({ assets }: { assets: Asset[] }) {
  const [err, setErr] = useState<string>();
  const open = async (a: Asset) => {
    setErr(undefined);
    const res = await getDownloadUrl(a.id);
    if (!res.ok) return setErr(`Download failed: ${res.error.message}`);
    window.open(typeof res.data === "string" ? res.data : res.data.url, "_blank", "noopener,noreferrer");
  };
  if (!assets.length) return <EmptyState title="Nothing here yet">Upload a file or change the filters.</EmptyState>;
  return (
    <div>
      {err ? <ErrorNote message={err} /> : null}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {assets.map((a) => {
          const drive = driveUrl(a);
          const note = noteOf(a);
          return (
            <li key={a.id} className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => (drive ? window.open(drive, "_blank", "noopener,noreferrer") : open(a))}
                aria-label={`Open ${a.title}`}
                className="text-left"
              >
                <Thumb asset={a} />
              </button>
              <div className="text-sm font-medium leading-snug">{a.title}</div>
              {note ? <p className="text-xs text-muted">{note}</p> : null}
              <div className="flex flex-wrap gap-1">
                <Badge tone={a.publishState === "live" ? "green" : "amber"}>{a.publishState}</Badge>
                {visibleTags(a)
                  .slice(0, 3)
                  .map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
