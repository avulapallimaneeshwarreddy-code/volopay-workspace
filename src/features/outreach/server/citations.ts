import type { Asset, AuthContext } from "@/contracts";
import { getAssetCatalog } from "./assets";

export interface DraftSource {
  assetId: string;
  title: string;
  excerpt: string;
}
export interface CitedFacts {
  sentences: string[];
  sources: DraftSource[];
}

const ROW = /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/;
const MARKETS = /\*{0,2}Live markets:\*{0,2}\s*([^(\n.]+)/i;
const MARKET_ALIASES: Record<string, string[]> = {
  US: ["united states", "usa", "america"],
  UK: ["united kingdom", "britain", "england"],
  UAE: ["emirates", "dubai", "abu dhabi"],
};

interface Found {
  customers?: { text: string; src: DraftSource };
  payments?: { text: string; src: DraftSource };
  markets?: { list: string[]; src: DraftSource };
}

function scan(asset: Asset, texts: string[], found: Found) {
  for (const text of texts) {
    for (const line of text.split("\n")) {
      const row = ROW.exec(line.trim());
      if (row) {
        const [, key, value, label] = row;
        const src = { assetId: asset.id, title: asset.title, excerpt: line.trim() };
        if (/^customers$/i.test(key) && !found.customers) found.customers = { text: `${value} ${label}`, src };
        if (/^payments processed$/i.test(key) && !found.payments) found.payments = { text: `${value} ${label}`, src };
      }
    }
    const m = MARKETS.exec(text);
    if (m && !found.markets) {
      const list = m[1]
        .split(/,|\band\b/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length)
        found.markets = {
          list,
          src: { assetId: asset.id, title: asset.title, excerpt: m[0].replace(/\*/g, "").trim() },
        };
    }
  }
}

const matchesLive = (market: string, list: string[]) => {
  const m = market.toLowerCase();
  return list.some((l) => {
    const k = l.toLowerCase();
    return m.includes(k) || (MARKET_ALIASES[l]?.some((a) => m.includes(a)) ?? false);
  });
};

/**
 * Builds at most two sentences ONLY from facts found in approved-for-external, live assets
 * (confirmed company facts table). Anything not found is simply omitted; nothing is invented.
 */
export async function citeFacts(ctx: AuthContext, assets: Asset[], market: string): Promise<CitedFacts> {
  const catalog = getAssetCatalog();
  if (!catalog.chunks) return { sentences: [], sources: [] };
  const found: Found = {};
  for (const a of assets) {
    if (!a.approvedForExternal || a.publishState !== "live") continue;
    const chunks = await catalog.chunks(ctx, a.id);
    scan(
      a,
      chunks.map((c) => c.text),
      found,
    );
  }
  const sentences: string[] = [];
  const sources: DraftSource[] = [];
  const parts = [found.customers, found.payments].filter((x): x is NonNullable<typeof x> => !!x);
  if (parts.length) {
    sentences.push(`For context, ${parts.map((p) => p.text).join(", with ")}.`);
    sources.push(...parts.map((p) => p.src));
  }
  if (found.markets && (!market.trim() || matchesLive(market, found.markets.list))) {
    const l = found.markets.list;
    sentences.push(`We are live in ${l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0]}.`);
    sources.push(found.markets.src);
  }
  return { sentences, sources };
}
