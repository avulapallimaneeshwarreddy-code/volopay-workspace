/** AI provider: AI_PROVIDER=none (default) is fully deterministic. `anthropic` is used only if a key is set. */
export function aiProvider(): "none" | "anthropic" {
  return process.env.AI_PROVIDER === "anthropic" && process.env.ANTHROPIC_API_KEY ? "anthropic" : "none";
}
