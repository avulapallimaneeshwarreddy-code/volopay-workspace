import { randomUUID } from "node:crypto";
import type { AuthContext, DeckOutline, GeneratedArtifact } from "@/contracts";
import { canReadAsset } from "@/features/knowledge/access";
import { getRepo } from "@/features/knowledge/repo";
import { errR, okR, type Result, type StoredArtifact } from "@/features/knowledge/types";
import { renderDocx } from "./docx";
import { groqOutline } from "./aiOutline";
import { buildOutline as build } from "./outline";
import { searchVolopaySite } from "./siteContext";
import { loadSources } from "./sources";
import { renderPptx } from "./pptx";

export async function buildOutline(ctx: AuthContext, input: unknown): Promise<Result<DeckOutline>> {
  const r = await build(ctx, input);
  return r.ok ? okR(r.data.outline) : r;
}

async function generate(
  ctx: AuthContext,
  input: unknown,
  format: "pptx" | "docx",
  aiRequest?: string,
): Promise<Result<GeneratedArtifact & { ai: boolean }>> {
  const r = await build(ctx, input);
  if (!r.ok) return r;
  const o = r.data;
  let ai = false;
  if (aiRequest) {
    // Sources were already access-checked by build(); the model only sees what the caller may read.
    const src = await loadSources(
      ctx,
      o.assets.map((a) => a.id),
    );
    const web = src.ok ? await searchVolopaySite(aiRequest) : [];
    const gen = src.ok
      ? await groqOutline(aiRequest, src.data.assets, src.data.chunks, undefined, undefined, web)
      : null;
    if (gen) {
      o.outline = { title: gen.title, slides: gen.slides };
      o.rich = gen.rich;
      ai = true;
    }
  }
  const bytes = format === "pptx" ? await renderPptx(o) : await renderDocx(o);
  const id = randomUUID();
  const safe =
    o.purpose
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "export";
  const meta: StoredArtifact = {
    id,
    workspaceId: ctx.workspaceId,
    ownerUserId: ctx.userId,
    name: `${safe}.${format}`,
    format,
    restrictedBy: o.restrictedBy,
    sourceAssetIds: o.assets.map((a) => a.id),
    createdAt: new Date().toISOString(),
  };
  try {
    await (await getRepo()).saveArtifact(meta, bytes);
  } catch {
    // RLS requires the caller to hold every source library; a failed write is a permission failure.
    return errR("forbidden", "You need access to every source library to export these documents");
  }
  return okR({
    id,
    name: meta.name,
    format,
    restrictedBy: meta.restrictedBy,
    downloadUrl: `/api/exports/${id}/download`,
    ai,
  });
}

export const generatePptx = (ctx: AuthContext, input: unknown) => generate(ctx, input, "pptx");
/** Deck from one free-text request: Groq writes the slides from the sources, falling back to the deterministic outline. */
export const generateAiPptx = (ctx: AuthContext, input: unknown, request: string) =>
  generate(ctx, input, "pptx", request);
export const generateDocx = (ctx: AuthContext, input: unknown) => generate(ctx, input, "docx");

/** Download rechecks access to every source AND to each restricting library. Failures are not_found. */
export async function getArtifactDownload(
  ctx: AuthContext,
  id: string,
): Promise<Result<{ name: string; format: "pptx" | "docx"; bytes: Uint8Array }>> {
  const repo = await getRepo();
  const art = await repo.getArtifact(ctx.workspaceId, id);
  if (!art) return errR("not_found", "Export not found");
  const { meta } = art;
  if (meta.restrictedBy.some((l) => !ctx.teams.includes(l as never))) return errR("not_found", "Export not found");
  for (const sid of meta.sourceAssetIds) {
    const a = await repo.getAsset(ctx.workspaceId, sid);
    if (!a || !canReadAsset(ctx, a)) return errR("not_found", "Export not found");
  }
  return okR({ name: meta.name, format: meta.format, bytes: art.bytes });
}
