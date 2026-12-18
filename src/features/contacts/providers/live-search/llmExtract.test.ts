import { describe, expect, it } from "vitest";
import { extractPeople } from "./llmExtract";

const hits = [
  {
    url: "https://www.kpmg.com/team",
    title: "Our team",
    snippet: "Jane Roe, Head of Alliances at KPMG India leads partnerships.",
  },
];
const mk = (people: unknown) =>
  (async () =>
    new Response(
      JSON.stringify({ choices: [{ message: { content: JSON.stringify({ people }) } }] }),
    )) as unknown as typeof fetch;
const run = (people: unknown) =>
  extractPeople("KPMG", hits, { GROQ_API_KEY: "x" }, mk(people), new AbortController().signal);

describe("extractPeople", () => {
  it("keeps people whose name and title are in the page", async () => {
    expect(await run([{ name: "Jane Roe", title: "Head of Alliances", page: 0 }])).toHaveLength(1);
  });
  it("drops invented names, titles and bad indexes", async () => {
    expect(
      await run([
        { name: "John Fake", title: "Head of Alliances", page: 0 },
        { name: "Jane Roe", title: "CEO", page: 0 },
        { name: "Jane Roe", title: "Head of Alliances", page: 3 },
      ]),
    ).toHaveLength(0);
  });
  it("does nothing without a key", async () => {
    expect(await extractPeople("KPMG", hits, {}, mk([]), new AbortController().signal)).toEqual([]);
  });
});
