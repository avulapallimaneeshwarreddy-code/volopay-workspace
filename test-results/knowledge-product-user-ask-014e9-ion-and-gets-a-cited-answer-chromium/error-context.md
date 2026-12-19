# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: knowledge.spec.ts >> product user asks a question and gets a cited answer
- Location: tests/e2e/knowledge.spec.ts:6:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('citation').first()
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('citation').first() with timeout 10000ms
  - waiting for getByTestId('citation').first()

```

```yaml
- link "Skip to content":
  - /url: "#main"
- complementary:
  - link "Hercules":
    - /url: /
  - navigation "Primary":
    - paragraph: Outreach
    - link "Requests":
      - /url: /requests
    - link "Mail":
      - /url: /mail
    - paragraph: Knowledge
    - link "Library":
      - /url: /library/product
    - link "Settings":
      - /url: /admin
  - text: "Test mode: email goes to a test sink"
  - combobox:
    - option "Product user" [selected]
    - option "Regular user (sales)"
    - option "Leadership admin"
    - option "Design team"
- main:
  - navigation "Library sections":
    - link "Product Hub":
      - /url: /library/product
    - link "Design Library":
      - /url: /library/design
    - link "Deck Builder":
      - /url: /builder
  - heading "Ask Hercules" [level=1]
  - paragraph: Questions answered from your team's documents, with citations.
  - text: Ask a question
  - textbox "Ask a question" [required]: What is the card controls roadmap status?
  - paragraph: Searches the Library, the Shared Drive and the web. Answers cite their sources.
  - text: Library
  - combobox "Library":
    - option "All accessible libraries" [selected]
    - option "product"
    - option "design"
    - option "leadership"
    - option "engineering"
    - option "sales"
    - option "partnerships"
  - button "Ask"
  - heading "Answer" [level=2]
  - text: "Evidence: none"
  - paragraph: The provided sources do not contain information about the card controls roadmap status.
  - heading "Citations" [level=3]
  - paragraph: No supporting documents found, so treat this answer as unverified.
- button "Ask Hercules": Ask
- alert
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import JSZip from "jszip";
  3  | import { loginAs } from "../helpers/e2e";
  4  | import { listAssets } from "../helpers/api";
  5  | 
  6  | test("product user asks a question and gets a cited answer", async ({ page, context, baseURL }) => {
  7  |   await loginAs(context, "product", baseURL);
  8  |   await page.goto("/ask");
  9  |   await page.locator("main").getByRole("textbox").first().fill("What is the card controls roadmap status?");
  10 |   await page.locator("main").getByRole("button", { name: /^ask/i }).click();
  11 |   const citation = page.getByTestId("citation").first();
> 12 |   await expect(citation).toBeVisible();
     |                          ^ Error: expect(locator).toBeVisible() failed
  13 |   await expect(citation).not.toBeEmpty();
  14 | });
  15 | 
  16 | test.describe("leadership file is invisible to a regular user", () => {
  17 |   let id = "";
  18 |   let title = "";
  19 |   test.beforeAll(async () => {
  20 |     const a = (await listAssets("leadership")).find((x) => x.library === "leadership");
  21 |     expect(a, "seed must include a leadership asset").toBeTruthy();
  22 |     id = a.id;
  23 |     title = a.title;
  24 |   });
  25 | 
  26 |   test("UI: vault and library omit it for a regular user, show it for leadership", async ({
  27 |     page,
  28 |     context,
  29 |     baseURL,
  30 |   }) => {
  31 |     await loginAs(context, "regular", baseURL);
  32 |     for (const path of ["/vault", "/library/leadership", "/library/product"]) {
  33 |       await page.goto(path);
  34 |       await expect(page.getByText(title)).toHaveCount(0);
  35 |     }
  36 |     await loginAs(context, "leadership", baseURL);
  37 |     await page.goto("/vault");
  38 |     await expect(page.getByText(title).first()).toBeVisible();
  39 |   });
  40 | 
  41 |   test("API: assets, ask, exports, download all deny", async ({ context, baseURL }) => {
  42 |     await loginAs(context, "regular", baseURL);
  43 |     const r = context.request;
  44 |     const list = JSON.stringify(await (await r.get("/api/assets")).json());
  45 |     expect(list).not.toContain(id);
  46 |     expect([403, 404]).toContain((await r.get(`/api/assets/${id}/download`)).status());
  47 |     const ask = await r.post("/api/ask", { data: { question: `Summarise ${title}`, library: "leadership" } });
  48 |     expect(JSON.stringify(await ask.json())).not.toContain(id);
  49 |     const exp = await r.post("/api/exports", { data: { audience: "x", purpose: "y", assetIds: [id], format: "pptx" } });
  50 |     expect([403, 404]).toContain(exp.status());
  51 |   });
  52 | 
  53 |   test("leadership user exports a valid pptx with editable text and notes", async ({ context, baseURL }) => {
  54 |     await loginAs(context, "leadership", baseURL);
  55 |     const r = context.request;
  56 |     const res = await r.post("/api/exports", {
  57 |       data: { audience: "Board", purpose: "Strategy", assetIds: [id], format: "pptx" },
  58 |     });
  59 |     expect(res.status()).toBe(200);
  60 |     const art = (await res.json()).data;
  61 |     const dl = await r.get(art.downloadUrl);
  62 |     expect(dl.status()).toBe(200);
  63 |     const zip = await JSZip.loadAsync(await dl.body());
  64 |     const names = Object.keys(zip.files);
  65 |     expect(names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length).toBeGreaterThan(0);
  66 |     expect(await zip.file("ppt/slides/slide1.xml")!.async("string")).toMatch(/<a:t>[^<]+<\/a:t>/);
  67 |     const notes = names.filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n));
  68 |     expect(notes.length).toBeGreaterThan(0);
  69 |     expect(art.restrictedBy).toContain("leadership");
  70 |   });
  71 | });
  72 | 
```