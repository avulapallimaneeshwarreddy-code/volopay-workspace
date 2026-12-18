export interface WebPage {
  title: string;
  url: string;
  text: string;
}

/** Live web results for a Volopay question via Tavily. Server-only key; returns [] when unconfigured or on any error. */
export async function searchWeb(
  question: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<WebPage[]> {
  const key = env.TAVILY_API_KEY?.trim();
  if (!key) return [];
  const query = /volopay/i.test(question) ? question : `Volopay ${question}`;
  try {
    const res = await fetchImpl("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ query, search_depth: "basic", max_results: 5 }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const rows = ((await res.json()) as { results?: unknown }).results;
    if (!Array.isArray(rows)) return [];
    const out: WebPage[] = [];
    for (const r of rows as Record<string, unknown>[]) {
      const url = typeof r.url === "string" ? r.url : "";
      const text = typeof r.content === "string" ? r.content.trim() : "";
      if (!/^https:\/\//.test(url) || !text) continue;
      out.push({ title: typeof r.title === "string" && r.title ? r.title : new URL(url).hostname, url, text });
    }
    return out;
  } catch {
    return [];
  }
}
