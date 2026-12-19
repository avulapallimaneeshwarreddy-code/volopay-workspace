export interface SitePage {
  title: string;
  url: string;
  text: string;
}

const MAX_PAGES = 6;
const MAX_CHARS = 1500;

/** Public volopay.com product pages relevant to a deck request, via Tavily. [] when unconfigured or on any error. */
export async function searchVolopaySite(
  request: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<SitePage[]> {
  const key = env.TAVILY_API_KEY?.trim();
  if (!key) return [];
  try {
    const res = await fetchImpl("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        query: `Volopay ${request}`.slice(0, 300),
        search_depth: "advanced",
        include_domains: ["volopay.com"],
        max_results: MAX_PAGES,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return [];
    const rows = ((await res.json()) as { results?: unknown }).results;
    if (!Array.isArray(rows)) return [];
    const out: SitePage[] = [];
    for (const r of rows as Record<string, unknown>[]) {
      const url = typeof r.url === "string" ? r.url : "";
      const text = typeof r.content === "string" ? r.content.replace(/\s+/g, " ").trim() : "";
      let host = "";
      try {
        host = new URL(url).hostname;
      } catch {
        continue;
      }
      if (!/(^|\.)volopay\.com$/.test(host) || !text) continue;
      out.push({ title: typeof r.title === "string" && r.title ? r.title : host, url, text: text.slice(0, MAX_CHARS) });
    }
    return out.slice(0, MAX_PAGES);
  } catch {
    return [];
  }
}
