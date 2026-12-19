const URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELS_URL = "https://api.groq.com/openai/v1/models";
const CHAT_PREF = ["gpt-oss-120b", "llama-3.3-70b", "gpt-oss-20b", "llama-3.1-70b", "qwen", "llama-3.1-8b", "llama"];
const VISION_PREF = ["qwen3", "llama-4-scout", "llama-4-maverick", "vision"];
const NOT_CHAT = /whisper|guard|tts|embed|playai|orpheus|safeguard/i;
const found = new Map<string, string>();

/** Picks an available model from Groq's own list. Cached per key kind for the life of the instance. */
async function discoverModel(key: string, vision: boolean, fetchImpl: typeof fetch): Promise<string | null> {
  const cached = found.get(vision ? "v" : "c");
  if (cached) return cached;
  try {
    const res = await fetchImpl(MODELS_URL, {
      headers: { authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const ids = ((await res.json()) as { data?: { id?: string }[] }).data?.flatMap((m) => (m.id ? [m.id] : [])) ?? [];
    const pool = ids.filter((id) => !NOT_CHAT.test(id));
    const prefs = vision ? VISION_PREF : CHAT_PREF;
    for (const p of prefs) {
      const hit = pool.find((id) => id.toLowerCase().includes(p));
      if (hit) {
        found.set(vision ? "v" : "c", hit);
        return hit;
      }
    }
  } catch {
    /* fall through */
  }
  return null;
}

/** Keys in priority order: GROQ_API_KEY, then GROQ_API_KEY_2 as a fallback. */
export function groqKeys(env: Record<string, string | undefined> = process.env): string[] {
  return [env.GROQ_API_KEY, env.GROQ_API_KEY_2].map((k) => k?.trim() ?? "").filter(Boolean);
}

export interface GroqResult {
  text: string | null;
  finishReason?: string;
  /** Why the call failed, e.g. "no key set" or "key 1: HTTP 401; key 2: HTTP 429". Never includes a key. */
  error?: string;
}

/** One chat call that tries each key in turn until one succeeds. */
export async function groqComplete(
  body: Record<string, unknown>,
  opts: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<GroqResult> {
  const env = opts.env ?? process.env;
  const keys = groqKeys(env);
  if (!keys.length) return { text: null, error: "no key set" };
  const errs: string[] = [];
  const fetchFn = opts.fetchImpl ?? fetch;
  // A request is a vision request when any message carries an image part (not decided by model name).
  const vision =
    JSON.stringify(body.messages ?? "").includes('"image_url"') ||
    (typeof body.model === "string" && /llama-4|vision|scout|maverick|qwen3/i.test(body.model));
  const call = (key: string, model: string) =>
    fetchFn(URL, {
      method: "POST",
      signal: AbortSignal.timeout(opts.timeoutMs ?? 25_000),
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      // gpt-oss models reason before answering and the hidden tokens count against max_tokens: keep it short.
      body: JSON.stringify({ ...(/gpt-oss/i.test(model) ? { reasoning_effort: "low" } : {}), ...body, model }),
    });
  for (const [i, key] of keys.entries()) {
    try {
      let model =
        found.get(vision ? "v" : "c") ??
        (typeof body.model === "string" ? body.model : env.GROQ_MODEL || "openai/gpt-oss-120b");
      let res = await call(key, model);
      if (res.status === 429 && vision) {
        // Vision has no smaller fallback model: wait out the per-minute token limit once, then retry.
        const wait = /try again in ([\d.]+)s/i.exec(
          await res
            .clone()
            .text()
            .catch(() => ""),
        );
        const ms = Math.min(15_000, Math.ceil(Number(wait?.[1] ?? 8) * 1000) + 500);
        await new Promise((r) => setTimeout(r, ms));
        res = await call(key, model);
      } else if (res.status === 429) {
        // Rate limits are per model: try smaller models before giving up on this key.
        for (const alt of ["openai/gpt-oss-20b", "llama-3.1-8b-instant"]) {
          if (alt === model) continue;
          const r2 = await call(key, alt);
          if (r2.status !== 429) {
            res = r2;
            break;
          }
        }
      }
      if (res.status === 404 || res.status === 400) {
        const alt = await discoverModel(key, vision, fetchFn);
        if (alt && alt !== model) {
          model = alt;
          res = await call(key, model);
        }
      }
      if (res.ok) {
        const j = (await res.json()) as { choices?: { message?: { content?: string }; finish_reason?: string }[] };
        const text = j.choices?.[0]?.message?.content;
        if (text) return { text, finishReason: j.choices?.[0]?.finish_reason };
        errs.push(`key ${i + 1}: empty reply`);
      } else {
        const detail = (await res.text().catch(() => "")).replace(/gsk_\w+/g, "").slice(0, 120);
        errs.push(`key ${i + 1}: HTTP ${res.status} ${detail}`.trim());
      }
    } catch (e) {
      errs.push(`key ${i + 1}: ${e instanceof Error ? e.name : "error"}`);
    }
  }
  return { text: null, error: errs.join("; ") };
}
