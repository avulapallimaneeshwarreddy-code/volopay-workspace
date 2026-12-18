"use client";
import { useState } from "react";
import type { Asset } from "@/contracts";
import { getDownloadUrl } from "@/components/lib/client";
import { Badge, Button, EmptyState, ErrorNote } from "@/components/ui/primitives";
import { driveUrl, noteOf, visibleTags } from "./assetMeta";

export function AssetTable({ assets }: { assets: Asset[] }) {
  const [err, setErr] = useState<string>();
  const download = async (a: Asset) => {
    setErr(undefined);
    const res = await getDownloadUrl(a.id);
    if (!res.ok) return setErr(`Download failed: ${res.error.message}`);
    const url = typeof res.data === "string" ? res.data : res.data.url;
    window.open(url, "_blank", "noopener,noreferrer");
  };
  if (assets.length === 0)
    return <EmptyState title="No documents yet">Add a document above to get started.</EmptyState>;
  return (
    <div className="overflow-x-auto">
      {err ? <ErrorNote message={err} /> : null}
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">Assets</caption>
        <thead className="text-xs font-medium uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Type
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Tags
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              State
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              External
            </th>
            <th scope="col" className="px-4 py-4">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {assets.map((a) => (
            <tr key={a.id} className="border-t border-hairline transition-colors hover:bg-black/[0.02]">
              <td className="px-4 py-4 font-medium">
                {a.title} <span className="text-xs font-normal text-muted">rev {a.revision}</span>
                {noteOf(a) ? <div className="text-xs font-normal text-muted">{noteOf(a)}</div> : null}
              </td>
              <td className="px-4 py-3 font-medium">{a.fileType}</td>
              <td className="px-4 py-3 font-medium">
                <span className="flex flex-wrap gap-1">
                  {visibleTags(a).map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </span>
              </td>
              <td className="px-4 py-3 font-medium">
                <Badge tone={a.publishState === "live" ? "green" : "amber"}>{a.publishState}</Badge>
              </td>
              <td className="px-4 py-3 font-medium">
                <Badge tone={a.approvedForExternal ? "green" : "slate"}>
                  {a.approvedForExternal ? "Approved" : "Internal only"}
                </Badge>
              </td>
              <td className="px-4 py-4">
                {driveUrl(a) ? (
                  <a
                    href={driveUrl(a)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${a.title} in Drive`}
                    className="text-sm font-medium text-brand-indigo underline decoration-black/20 underline-offset-4 hover:decoration-current"
                  >
                    Open in Drive
                  </a>
                ) : (
                  <Button variant="ghost" onClick={() => download(a)} aria-label={`Download ${a.title}`}>
                    Download
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
