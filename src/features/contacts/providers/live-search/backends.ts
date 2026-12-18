/** Pluggable web-search backends. Each returns only what the API returned; nothing is constructed. */
export interface SearchHit {
  url: string;
  title: string;
  snippet: string;
}

export type SearchProviderName = "tavily" | "brave";

export class SearchError extends Error {
  constructor(
    readonly kind: "http" | "timeout" | "network" | "parse" | "rate_limited",
    readonly status?: number,
  ) {
    super(kind + (status ? ` ${status}` : ""));
  }
}

export interface SearchRequest {
  query: string;
  maxResults: number;
  includeDomains?: string[];
}
export interface Backend {
  name: SearchProviderName;
  search(req: SearchRequest, fetchImpl: typeof fetch, signal: AbortSignal): Promise<SearchHit[]>;
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

function hits(rows: unknown, snippetKeys: string[]): SearchHit[] {
  if (!Array.isArray(rows)) throw new SearchError("parse");
  return rows.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as Record<string, unknown>;
    const url = str(o.url);
    if (!url) return [];
    const snippet = snippetKeys.map((k) => str(o[k])).find(Boolean) ?? "";
    return [{ url, title: str(o.title), snippet }];
  });
}

async function readJson(res: Response): Promise<unknown> {
  if (!res.ok) throw new SearchError(res.status === 429 ? "rate_limited" : "http", res.status);
  try {
    return await res.json();
  } catch {
    throw new SearchError("parse");
  }
}

export const tavilyBackend = (apiKey: string): Backend => ({
  name: "tavily",
  async search({ query, maxResults, includeDomains }, fetchImpl, signal) {
    const body: Record<string, unknown> = { query, search_depth: "basic", max_results: maxResults };
    if (includeDomains?.length) body.include_domains = includeDomains;
    const res = await fetchImpl("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal,
    });
    return hits(((await readJson(res)) as { results?: unknown } | null)?.results, ["content"]);
  },
});

export const braveBackend = (apiKey: string): Backend => ({
  name: "brave",
  async search({ query, maxResults, includeDomains }, fetchImpl, signal) {
    const u = new URL("https://api.search.brave.com/res/v1/web/search");
    u.searchParams.set("q", includeDomains?.length ? `${query} site:${includeDomains[0]}` : query);
    u.searchParams.set("count", String(maxResults));
    const res = await fetchImpl(u, {
      headers: { accept: "application/json", "x-subscription-token": apiKey },
      signal,
    });
    return hits(((await readJson(res)) as { web?: { results?: unknown } } | null)?.web?.results, ["description"]);
  },
});

export interface BackendConfig {
  backend: Backend | null;
  /** Human reason when not configured. */
  reason?: string;
}

export function backendFromEnv(env: Record<string, string | undefined> = process.env): BackendConfig {
  const which = env.SEARCH_PROVIDER?.trim().toLowerCase();
  if (which === "tavily") {
    const k = env.TAVILY_API_KEY?.trim();
    return k ? { backend: tavilyBackend(k) } : { backend: null, reason: "TAVILY_API_KEY missing" };
  }
  if (which === "brave") {
    const k = env.BRAVE_API_KEY?.trim();
    return k ? { backend: braveBackend(k) } : { backend: null, reason: "BRAVE_API_KEY missing" };
  }
  return { backend: null, reason: which ? `unknown SEARCH_PROVIDER` : "SEARCH_PROVIDER not set" };
}

export function liveSearchConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return backendFromEnv(env).backend !== null;
}
