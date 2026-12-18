const URL = "https://api.groq.com/openai/v1/chat/completions";
export const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export interface GroqMsg {
  role: "system" | "user";
  content: string | Part[];
}

/** One Groq chat call. Returns the message text, or null when no key is set or the call fails. */
export async function groqChat(
  messages: GroqMsg[],
  opts: { json?: boolean; model?: string; temperature?: number } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  try {
    const res = await fetchImpl(URL, {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: opts.model ?? (process.env.GROQ_MODEL || "llama-3.3-70b-versatile"),
        temperature: opts.temperature ?? 0.3,
        ...(opts.json ? { response_format: { type: "json_object" } } : {}),
        messages,
      }),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return j.choices?.[0]?.message?.content ?? null;
  } catch (e) {
    console.warn("mail groq failed", e instanceof Error ? e.message : e);
    return null;
  }
}
