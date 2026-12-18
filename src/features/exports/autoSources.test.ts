import { describe, expect, it, vi } from "vitest";
import { autoPickAssets } from "./autoSources";

const assets = [
  { id: "a1", title: "AR automation one-pager", tags: ["ar"], library: "product" },
  { id: "a2", title: "Hiring plan", tags: [], library: "people" },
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
});
