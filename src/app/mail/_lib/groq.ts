import { groqComplete } from "@/lib/groq";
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
  const r = await groqComplete(
    {
      ...(opts.model ? { model: opts.model } : {}),
      temperature: opts.temperature ?? 0.3,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      messages,
    },
    { fetchImpl, timeoutMs: 30_000 },
  );
  return r.text;
}
