"use client";
import { useState } from "react";
import type { Asset } from "@/contracts";
import { getDownloadUrl } from "@/components/lib/client";
import { Badge, Button, EmptyState, ErrorNote } from "@/components/ui/primitives";

export function AssetTable({ assets }: { assets: Asset[] }) {
  const [err, setErr] = useState<string>();
  const download = async (a: Asset) => {
    setErr(undefined);
    const res = await getDownloadUrl(a.id);
    if (!res.ok) return setErr(`Download failed: ${res.error.message}`);
    const url = typeof res.data === "string" ? res.data : res.data.url;
    window.open(url, "_blank", "noopener,noreferrer");
  };
  if (assets.length === 0) return <EmptyState title="No assets yet">Upload a file to get started.</EmptyState>;
  return (
    <div className="overflow-x-auto">
      {err ? <ErrorNote message={err} /> : null}
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Assets</caption>
        <thead className="text-slate-600">
          <tr>
            <th scope="col" className="py-2 pr-4">
              Title
            </th>
            <th scope="col" className="py-2 pr-4">
              Type
            </th>
            <th scope="col" className="py-2 pr-4">
              Tags
            </th>
            <th scope="col" className="py-2 pr-4">
              State
            </th>
            <th scope="col" className="py-2 pr-4">
              External
            </th>
            <th scope="col" className="py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {assets.map((a) => (
            <tr key={a.id} className="border-t border-slate-100">
              <td className="py-2 pr-4 font-medium">
                {a.title} <span className="text-xs font-normal text-slate-600">rev {a.revision}</span>
              </td>
              <td className="py-2 pr-4">{a.fileType}</td>
              <td className="py-2 pr-4">
                <span className="flex flex-wrap gap-1">
                  {a.tags.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </span>
              </td>
              <td className="py-2 pr-4">
                <Badge tone={a.publishState === "live" ? "green" : "amber"}>{a.publishState}</Badge>
              </td>
              <td className="py-2 pr-4">
                <Badge tone={a.approvedForExternal ? "green" : "slate"}>
                  {a.approvedForExternal ? "Approved" : "Internal only"}
                </Badge>
              </td>
              <td className="py-2">
                <Button variant="ghost" onClick={() => download(a)} aria-label={`Download ${a.title}`}>
                  Download
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
