"use client";
import { useState } from "react";
import type { Library } from "@/contracts";
import { listAssets } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Button, Card, Pill, PageHeader, TextInput } from "@/components/ui/primitives";
import { ResultView } from "@/components/ui/ResultView";
import { AssetGrid } from "./AssetGrid";
import { AssetTable } from "./AssetTable";
import { AssetUpload } from "./AssetUpload";
import { TYPE_GROUPS, noteOf, typeGroup, visibleTags } from "./assetMeta";

export function LibraryView({ team, title, subtitle }: { team: Library; title: string; subtitle?: string }) {
  const user = useFixtureUser();
  const [q, setQ] = useState("");
  const [type, setType] = useState("All");
  const [showUpload, setShowUpload] = useState(false);
  const [grid, setGrid] = useState(team === "design");
  const { loading, data, reload } = useAsync(() => listAssets(team), `${team}-${user.key}`);
  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Button onClick={() => setShowUpload((v) => !v)} aria-expanded={showUpload}>
            {showUpload ? "Close" : "Upload"}
          </Button>
        }
      />
      <div className="flex max-w-[1120px] flex-col gap-6">
        {showUpload ? (
          <AssetUpload
            library={team}
            onUploaded={() => {
              reload();
              setShowUpload(false);
            }}
          />
        ) : null}
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="min-w-[220px] flex-1">
              <TextInput
                id="lib-search"
                type="search"
                aria-label="Search this library"
                placeholder="Search titles, tags and notes"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Button variant="ghost" onClick={() => setGrid((g) => !g)} aria-pressed={grid}>
              {grid ? "Show list" : "Show grid"}
            </Button>
          </div>
          <ResultView loading={loading} result={data}>
            {(assets) => {
              const present = new Set(assets.map(typeGroup));
              const groups = ["All", ...TYPE_GROUPS.filter((g) => present.has(g))];
              const term = q.trim().toLowerCase();
              const shown = assets.filter(
                (a) =>
                  (type === "All" || typeGroup(a) === type) &&
                  (!term || [a.title, noteOf(a), ...visibleTags(a)].some((s) => s.toLowerCase().includes(term))),
              );
              return (
                <>
                  <div role="group" aria-label="File type" className="mb-4 flex flex-wrap gap-2">
                    {groups.map((g) => (
                      <button key={g} type="button" onClick={() => setType(g)} aria-pressed={type === g}>
                        <Pill active={type === g}>{g}</Pill>
                      </button>
                    ))}
                  </div>
                  <p className="mb-3 text-xs text-muted" aria-live="polite">
                    {shown.length} of {assets.length} files
                  </p>
                  {grid ? <AssetGrid assets={shown} /> : <AssetTable assets={shown} />}
                </>
              );
            }}
          </ResultView>
        </Card>
      </div>
    </>
  );
}
