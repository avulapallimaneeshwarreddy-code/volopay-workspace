import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { loginAs } from "../helpers/e2e";
import { listAssets } from "../helpers/api";

test("product user asks a question and gets a cited answer", async ({ page, context, baseURL }) => {
  await loginAs(context, "product", baseURL);
  await page.goto("/ask");
  await page.locator("main").getByRole("textbox").first().fill("What is the card controls roadmap status?");
  await page.locator("main").getByRole("button", { name: /^ask/i }).click();
  const citation = page.getByTestId("citation").first();
  await expect(citation).toBeVisible();
  await expect(citation).not.toBeEmpty();
});

test.describe("leadership file is invisible to a regular user", () => {
  let id = "";
  let title = "";
  test.beforeAll(async () => {
    const a = (await listAssets("leadership")).find((x) => x.library === "leadership");
    expect(a, "seed must include a leadership asset").toBeTruthy();
    id = a.id;
    title = a.title;
  });

  test("UI: vault and library omit it for a regular user, show it for leadership", async ({
    page,
    context,
    baseURL,
  }) => {
    await loginAs(context, "regular", baseURL);
    for (const path of ["/vault", "/library/leadership", "/library/product"]) {
      await page.goto(path);
      await expect(page.getByText(title)).toHaveCount(0);
    }
    await loginAs(context, "leadership", baseURL);
    await page.goto("/vault");
    await expect(page.getByText(title).first()).toBeVisible();
  });

  test("API: assets, ask, exports, download all deny", async ({ context, baseURL }) => {
    await loginAs(context, "regular", baseURL);
    const r = context.request;
    const list = JSON.stringify(await (await r.get("/api/assets")).json());
    expect(list).not.toContain(id);
    expect([403, 404]).toContain((await r.get(`/api/assets/${id}/download`)).status());
    const ask = await r.post("/api/ask", { data: { question: `Summarise ${title}`, library: "leadership" } });
    expect(JSON.stringify(await ask.json())).not.toContain(id);
    const exp = await r.post("/api/exports", { data: { audience: "x", purpose: "y", assetIds: [id], format: "pptx" } });
    expect([403, 404]).toContain(exp.status());
  });

  test("leadership user exports a valid pptx with editable text and notes", async ({ context, baseURL }) => {
    await loginAs(context, "leadership", baseURL);
    const r = context.request;
    const res = await r.post("/api/exports", {
      data: { audience: "Board", purpose: "Strategy", assetIds: [id], format: "pptx" },
    });
    expect(res.status()).toBe(200);
    const art = (await res.json()).data;
    const dl = await r.get(art.downloadUrl);
    expect(dl.status()).toBe(200);
    const zip = await JSZip.loadAsync(await dl.body());
    const names = Object.keys(zip.files);
    expect(names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length).toBeGreaterThan(0);
    expect(await zip.file("ppt/slides/slide1.xml")!.async("string")).toMatch(/<a:t>[^<]+<\/a:t>/);
    const notes = names.filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n));
    expect(notes.length).toBeGreaterThan(0);
    expect(art.restrictedBy).toContain("leadership");
  });
});
