import type { SearchHit } from "./backends";

export interface LlmPerson {
  name: string;
  title: string;
  hitIndex: number;
}

const URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ");

/**
 * Ask a Groq model to read web pages and list named people with their job titles.
 * Output is never trusted: every name and title must appear verbatim in the cited page text.
 */
export async function extractPeople(
  company: string,
  hits: SearchHit[],
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch,
  signal: AbortSignal,
): Promise<LlmPerson[]> {
  const key = env.GROQ_API_KEY;
  if (!key || hits.length === 0) return [];
  const pages = hits.slice(0, 8).map((h, i) => `[${i}] ${h.title}\n${h.snippet.slice(0, 1200)}`);
  const res = await fetchImpl(URL, {
    method: "POST",
    signal,
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: env.GROQ_MODEL || DEFAULT_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'Extract people who currently work at the given company, only if the page text names them with their job title. Never guess or add anyone not written in the text. Reply as JSON: {"people":[{"name":"","title":"","page":0}]} where title is copied exactly from the text.',
        },
        { role: "user", content: `Company: ${company}\n\n${pages.join("\n\n")}` },
      ],
    }),
  });
  if (!res.ok) return [];
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  let rows: unknown;
  try {
    rows = (JSON.parse(body.choices?.[0]?.message?.content ?? "{}") as { people?: unknown }).people;
  } catch {
    return [];
  }
  if (!Array.isArray(rows)) return [];
  const out: LlmPerson[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    const name = typeof r.name === "string" ? r.name.trim() : "";
    const title = typeof r.title === "string" ? r.title.trim() : "";
    const i = typeof r.page === "number" ? r.page : -1;
    const hit = hits[i];
    if (!name || !title || !hit) continue;
    const text = norm(`${hit.title} ${hit.snippet}`);
    if (text.includes(norm(name)) && text.includes(norm(title))) out.push({ name, title, hitIndex: i });
  }
  return out;
}
