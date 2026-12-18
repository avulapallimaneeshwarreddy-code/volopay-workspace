"use client";
import { useState } from "react";
import type { Library } from "@/contracts";
import { listAssets } from "@/components/lib/client";
import { useAsync } from "@/components/lib/useAsync";
import { useFixtureUser } from "@/components/lib/user";
import { Card, Field, PageHeader, TextInput } from "@/components/ui/primitives";
import { ResultView } from "@/components/ui/ResultView";
import { AssetTable } from "./AssetTable";
import { AssetUpload } from "./AssetUpload";

export function LibraryView({ team, title, subtitle }: { team: Library; title: string; subtitle?: string }) {
  const user = useFixtureUser();
  const [filter, setFilter] = useState("");
  const { loading, data, reload } = useAsync(() => listAssets(team), `${team}-${user.key}`);
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="flex max-w-[1120px] flex-col gap-8">
        <AssetUpload library={team} onUploaded={reload} />
        <Card>
          <div className="mb-5 max-w-xs">
            <Field id="lib-filter" label="Filter by title or tag">
              <TextInput id="lib-filter" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </Field>
          </div>
          <ResultView loading={loading} result={data}>
            {(assets) => {
              const q = filter.trim().toLowerCase();
              const shown = q
                ? assets.filter(
                    (a) => a.title.toLowerCase().includes(q) || a.tags.some((t) => t.toLowerCase().includes(q)),
                  )
                : assets;
              return <AssetTable assets={shown} />;
            }}
          </ResultView>
        </Card>
      </div>
    </>
  );
}
