import { describe, expect, it, vi } from "vitest";
import { autoPickAssets } from "./autoSources";

const ok = { publishState: "live", approvedForExternal: true, restricted: false };
const assets = [
  { id: "a1", title: "AR automation one-pager", tags: ["ar"], library: "product", ...ok },
  { id: "a2", title: "Hiring plan", tags: [], library: "people", ...ok },
  { id: "a3", title: "Partnership plan", tags: [], library: "leadership", ...ok, restricted: true },
  { id: "a4", title: "Card pitch plan", tags: [], library: "product", ...ok, approvedForExternal: false },
  { id: "a5", title: "Card pitch plan v0", tags: [], library: "product", ...ok, publishState: "planned" },
  { id: "a6", title: "Card program overview", tags: [], library: "product", ...ok },
];
vi.mock("@/features/knowledge/repo", () => ({
  getRepo: async () => ({
    listAssets: async () => assets,
    getChunks: async () => [{ assetId: "a1", text: "collections", section: "Cash application" }],
  }),
}));
vi.mock("@/features/knowledge/access", () => ({ canReadAsset: () => true }));

describe("autoPickAssets", () => {
  it("matches by title and skips unrelated files", async () => {
    expect(await autoPickAssets({ workspaceId: "w" } as never, "AR automation pitch")).toEqual(["a1"]);
  });
  it("never picks restricted, unapproved, non-live or non-product/design files", async () => {
    const ctx = { workspaceId: "w" } as never;
    expect(await autoPickAssets(ctx, "pitch plan")).toEqual([]);
    expect(await autoPickAssets(ctx, "hiring plan")).toEqual([]);
  });
  it("matches whole words only", async () => {
    expect(await autoPickAssets({ workspaceId: "w" } as never, "car")).toEqual([]);
    expect(await autoPickAssets({ workspaceId: "w" } as never, "card")).toEqual(["a6"]);
  });
});
