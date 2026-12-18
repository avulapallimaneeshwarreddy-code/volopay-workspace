import type { AuthContext } from "@/contracts";
import { canWriteLibrary, listAssets, uploadAsset } from "@/features/knowledge";
import { classifyPath, fileSupport } from "./policy";
import { FOLDER_MIME, type DriveClient, type DriveItem, type PlannedFile } from "./types";

const MAX_DEPTH = 6;
const MAX_FILES = 300;
const idTag = (id: string) => `drive:${id}`;
const revTag = (t: string) => `drive-rev:${t}`;

interface Found {
  item: DriveItem;
  path: string[];
}

async function walk(client: DriveClient, roots: { id: string; name: string }[]): Promise<Found[]> {
  const out: Found[] = [];
  const seen = new Set<string>();
  const queue = roots.map((r) => ({ id: r.id, path: [r.name] }));
  while (queue.length && out.length < MAX_FILES) {
    const { id, path } = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const item of await client.list(id)) {
      if (item.mimeType === FOLDER_MIME) {
        if (path.length < MAX_DEPTH) queue.push({ id: item.id, path: [...path, item.name] });
      } else out.push({ item, path });
    }
  }
  return out;
}

/** Decides, without fetching any file content, what an import would do. */
export async function planImport(
  ctx: AuthContext,
  client: DriveClient,
  rootIds: string[],
): Promise<{ files: PlannedFile[]; found: Found[] }> {
  const roots = await Promise.all(rootIds.map((id) => client.folder(id)));
  const found = await walk(client, roots);
  const existing = await listAssets(ctx);
  const tags = new Set(existing.ok ? existing.data.flatMap((a) => a.tags) : []);
  const files = found.map(({ item, path }): PlannedFile => {
    const base = { id: item.id, path: path.join(" / "), name: item.name };
    const decision = classifyPath([...path, item.name]);
    if ("skip" in decision) return { ...base, action: "skip", reason: decision.skip };
    const unsupported = fileSupport(item);
    if (unsupported) return { ...base, action: "skip", reason: unsupported };
    if (!canWriteLibrary(ctx, decision.library))
      return { ...base, action: "skip", reason: `you are not in the ${decision.library} team` };
    if (tags.has(idTag(item.id)))
      return {
        ...base,
        action: "skip",
        reason: tags.has(revTag(item.modifiedTime))
          ? "already imported"
          : "changed since it was imported (updating an imported file is not built yet)",
      };
    return { ...base, action: "import", library: decision.library, reason: "partnership or product collateral" };
  });
  return { files, found };
}

/**
 * Imports the planned files as "planned" (not live) assets, so a library owner reviews each one
 * before colleagues outside the team see it. Never marks anything approved for external use.
 */
export async function runImport(
  ctx: AuthContext,
  client: DriveClient,
  rootIds: string[],
  dryRun: boolean,
): Promise<{ source: string; files: PlannedFile[]; imported: number }> {
  const { files, found } = await planImport(ctx, client, rootIds);
  if (dryRun) return { source: client.label, files, imported: 0 };
  let imported = 0;
  for (const f of files) {
    if (f.action !== "import" || !f.library) continue;
    const { item } = found.find((x) => x.item.id === f.id)!;
    try {
      const file = await client.fetch(item);
      const res = await uploadAsset(ctx, file, {
        title: item.name.replace(/\.(pdf|docx|md|txt)$/i, ""),
        library: f.library,
        publishState: "planned",
        tags: ["drive-import", idTag(item.id), revTag(item.modifiedTime)],
        approvedForExternal: false,
      });
      if (res.ok) {
        imported++;
        f.reason = "imported as planned (review before publishing)";
      } else Object.assign(f, { action: "skip", reason: `not imported: ${res.error.message}` });
    } catch (e) {
      Object.assign(f, { action: "skip", reason: `download failed: ${(e as Error).message}` });
    }
  }
  return { source: client.label, files, imported };
}
