#!/usr/bin/env node
/**
 * Deployed-URL smoke test. Usage: node scripts/smoke.mjs https://staging.example.app
 * Optional: SMOKE_FIXTURE=1 additionally exercises fixture-user API checks (only valid when AUTH_MODE=fixture,
 * i.e. local/preview; NEVER enable on a real deployment).
 * Exit code 0 = all checks passed.
 */
const base = (process.argv[2] ?? process.env.APP_URL ?? "").replace(/\/$/, "");
if (!base) {
  console.error("usage: node scripts/smoke.mjs <base-url>");
  process.exit(2);
}
const fixture = process.env.SMOKE_FIXTURE === "1";
const results = [];

async function check(name, fn) {
  try {
    await fn();
    results.push([name, true]);
    console.log(`PASS ${name}`);
  } catch (e) {
    results.push([name, false]);
    console.log(`FAIL ${name}: ${e.message}`);
  }
}
const get = (path, init = {}) =>
  fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(15000), ...init });
const assert = (c, m) => {
  if (!c) throw new Error(m);
};

await check("GET /login is 200 html", async () => {
  const r = await get("/login");
  assert(r.status === 200, `status ${r.status}`);
  assert((r.headers.get("content-type") ?? "").includes("text/html"), "not html");
});
await check("GET / without session redirects to /login (or serves login)", async () => {
  const r = await get("/");
  assert([200, 302, 303, 307, 308].includes(r.status), `status ${r.status}`);
  if (r.status !== 200)
    assert((r.headers.get("location") ?? "").includes("/login"), `redirects to ${r.headers.get("location")}`);
});
for (const [m, p] of [
  ["GET", "/api/assets"],
  ["GET", "/api/requests"],
  ["POST", "/api/ask"],
  ["POST", "/api/exports"],
  ["POST", "/api/outreach/send"],
]) {
  await check(`${m} ${p} unauthenticated => 401 envelope`, async () => {
    const r = await get(p, {
      method: m,
      headers: { "content-type": "application/json" },
      body: m === "POST" ? "{}" : undefined,
    });
    assert(r.status === 401, `status ${r.status}`);
    const j = await r.json();
    assert(j.ok === false && j.error?.code === "unauthenticated", "wrong envelope");
  });
}
await check("fixture auth is NOT enabled on this deployment", async () => {
  if (fixture) return;
  const r = await get("/api/assets", { headers: { cookie: "fixture_user=leadership" } });
  assert(r.status === 401, `fixture cookie accepted (status ${r.status}): AUTH_MODE must be supabase`);
});
if (fixture) {
  await check("fixture: regular user cannot see leadership assets", async () => {
    const r = await get("/api/assets", { headers: { cookie: "fixture_user=regular" } });
    const j = await r.json();
    const list = Array.isArray(j.data) ? j.data : (j.data?.assets ?? []);
    assert(
      list.every((a) => a.library !== "leadership"),
      "leadership asset leaked",
    );
  });
}

const failed = results.filter(([, ok]) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} passed against ${base}`);
process.exit(failed ? 1 : 0);
