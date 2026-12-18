/** In-memory 10-minute query cache and per-user hourly rate limit (per server instance). */
const CACHE_MS = 10 * 60_000;
const HOUR = 3_600_000;

const cache = new Map<string, { at: number; value: unknown }>();
const usage = new Map<string, number[]>();

export function cacheGet<T>(key: string, now: number): T | undefined {
  const e = cache.get(key);
  if (!e) return undefined;
  if (now - e.at > CACHE_MS) {
    cache.delete(key);
    return undefined;
  }
  return e.value as T;
}

export function cacheSet(key: string, value: unknown, now: number): void {
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: now, value });
}

export function maxPerHour(env: Record<string, string | undefined> = process.env): number {
  const n = Number.parseInt(env.CONTACT_SEARCH_MAX_PER_HOUR ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

/** Records one lookup for the user; false when over the limit. */
export function takeQuota(userKey: string, limit: number, now: number): boolean {
  const recent = (usage.get(userKey) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= limit) {
    usage.set(userKey, recent);
    return false;
  }
  recent.push(now);
  usage.set(userKey, recent);
  return true;
}

export function resetLiveGuards(): void {
  cache.clear();
  usage.clear();
}
