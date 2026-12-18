import type { AuthContext } from "@/contracts";
import { getAssetCatalog } from "@/features/outreach/server/assets";

const MAX_CHARS = 3500;

/** Text from live, externally-approved Product library assets the caller can read, best keyword matches first. */
export async function productContext(ctx: AuthContext, topic: string): Promise<string> {
  const cat = getAssetCatalog();
  if (!cat.chunks) return "";
  const words = topic.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const score = (s: string) => words.filter((w) => s.toLowerCase().includes(w)).length;
  const assets = (await cat.list(ctx)).filter((a) => a.library === "product").slice(0, 12);
  const scored: { s: number; text: string }[] = [];
  for (const a of assets) {
    for (const c of await cat.chunks(ctx, a.id))
      scored.push({ s: score(`${a.title} ${c.text}`) + score(a.title), text: `[${a.title}] ${c.text}` });
  }
  scored.sort((x, y) => y.s - x.s);
  let out = "";
  for (const c of scored) {
    if (out.length + c.text.length > MAX_CHARS) break;
    out += `${c.text}\n\n`;
  }
  return out.trim();
}
