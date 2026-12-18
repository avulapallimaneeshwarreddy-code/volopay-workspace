# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: knowledge.spec.ts >> product user asks a question and gets a cited answer
- Location: tests/e2e/knowledge.spec.ts:6:1

# Error details

```
Error: locator.click: Error: strict mode violation: getByRole('button', { name: /^ask/i }) resolved to 2 elements:
    1) <button type="submit" class="inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed bg-[#1d1d1f] text-white hover:bg-black active:scale-[0.98] disabled:bg-[#1d1d1f]/30 disabled:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo ">Ask</button> aka getByRole('button', { name: 'Ask', exact: true })
    2) <button type="button" aria-expanded="false" aria-label="Ask Hercules" class="fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-gradient-to-r from-brand-pink to-brand-indigo px-5 text-sm font-semibold text-white shadow-lg transition active:scale-95 md:right-6">…</button> aka getByRole('button', { name: 'Ask Hercules' })

Call log:
  - waiting for getByRole('button', { name: /^ask/i })

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - link "Skip to content" [ref=e3] [cursor=pointer]:
      - /url: "#main"
    - banner [ref=e4]:
      - generic [ref=e5]:
        - link "Hercules" [ref=e6] [cursor=pointer]:
          - /url: /
        - generic [ref=e8]:
          - text: Acting as
          - combobox "Acting as Acting as" [ref=e9]:
            - option "Product user" [selected]
            - option "Regular user (sales)"
            - option "Leadership admin"
            - option "Design team"
      - navigation "Primary" [ref=e11]:
        - generic [ref=e12]:
          - paragraph [ref=e13]: Outreach
          - link "Requests" [ref=e14] [cursor=pointer]:
            - /url: /requests
          - link "Mail" [ref=e15] [cursor=pointer]:
            - /url: /mail
        - generic [ref=e16]:
          - paragraph [ref=e17]: Knowledge
          - link "Library" [ref=e18] [cursor=pointer]:
            - /url: /library/product
        - link "Settings" [ref=e20] [cursor=pointer]:
          - /url: /admin
    - generic [ref=e21]:
      - complementary [ref=e22]:
        - link "Hercules" [ref=e23] [cursor=pointer]:
          - /url: /
        - navigation "Primary" [ref=e25]:
          - generic [ref=e26]:
            - paragraph [ref=e27]: Outreach
            - link "Requests" [ref=e28] [cursor=pointer]:
              - /url: /requests
            - link "Mail" [ref=e29] [cursor=pointer]:
              - /url: /mail
          - generic [ref=e30]:
            - paragraph [ref=e31]: Knowledge
            - link "Library" [ref=e32] [cursor=pointer]:
              - /url: /library/product
          - link "Settings" [ref=e34] [cursor=pointer]:
            - /url: /admin
        - generic [ref=e35]:
          - text: "Test mode: email goes to a test sink"
          - generic [ref=e36]:
            - text: Acting as
            - combobox [ref=e37]:
              - option "Product user" [selected]
              - option "Regular user (sales)"
              - option "Leadership admin"
              - option "Design team"
      - main [ref=e38]:
        - navigation "Library sections" [ref=e39]:
          - link "Product Hub" [ref=e40] [cursor=pointer]:
            - /url: /library/product
          - link "Design Library" [ref=e41] [cursor=pointer]:
            - /url: /library/design
          - link "Deck Builder" [ref=e42] [cursor=pointer]:
            - /url: /builder
        - generic [ref=e44]:
          - heading "Ask Hercules" [level=1] [ref=e45]
          - paragraph [ref=e46]: Questions answered from your team's documents, with citations.
        - generic [ref=e49]:
          - generic [ref=e50]:
            - text: Ask a question
            - textbox "Ask a question" [active] [required] [ref=e51]: What is the card controls roadmap status?
            - paragraph [ref=e52]: Searches the Library, the Shared Drive and the web. Answers cite their sources.
          - generic [ref=e53]:
            - text: Library
            - combobox "Library" [ref=e54]:
              - option "All accessible libraries" [selected]
              - option "product"
              - option "design"
              - option "leadership"
              - option "engineering"
              - option "sales"
              - option "partnerships"
          - button "Ask" [ref=e56]
    - button "Ask Hercules" [ref=e57]: ✦ Ask
  - alert [ref=e58]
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
  9  |   await page.getByRole("textbox").first().fill("What is the card controls roadmap status?");
> 10 |   await page.getByRole("button", { name: /^ask/i }).click();
     |                                                     ^ Error: locator.click: Error: strict mode violation: getByRole('button', { name: /^ask/i }) resolved to 2 elements:
  11 |   const citation = page.getByTestId("citation").first();
  12 |   await expect(citation).toBeVisible();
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