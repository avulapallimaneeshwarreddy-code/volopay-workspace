import { describe, expect, it, vi } from "vitest";
import { autoPickAssets } from "./autoSources";

const assets = [
  {
    id: "a1",
    title: "AR automation one-pager",
    tags: ["ar"],
    library: "product",
    restricted: false,
    publishState: "live",
    approvedForExternal: true,
  },
  {
    id: "a2",
    title: "Hiring plan",
    tags: [],
    library: "partnerships",
    restricted: false,
    publishState: "live",
    approvedForExternal: false,
  },
  {
    id: "a3",
    title: "Board AR numbers",
    tags: ["ar"],
    library: "leadership",
    restricted: true,
    publishState: "live",
    approvedForExternal: false,
  },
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
    expect(await autoPickAssets({ workspaceId: "w" } as never, "AR automation pitch")).toMatchObject([{ id: "a1" }]);
  });
  it("never picks restricted files or matches on loose substrings", async () => {
    const r = await autoPickAssets({ workspaceId: "w" } as never, "AR pitch plan");
    expect(r.map((x) => x.id)).toEqual(["a1"]);
  });
});
