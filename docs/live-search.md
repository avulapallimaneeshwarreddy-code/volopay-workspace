# Live contact search

The contact finder can look up any company typed into a request on the live web. Without a search key it stays off and the UI says "Live web search is not configured (add SEARCH_PROVIDER and key)".

## Setup (Tavily, recommended)

1. Create a free account at https://tavily.com (free tier, no card needed) and copy the API key.
2. In Vercel: Project > Settings > Environment Variables, add `SEARCH_PROVIDER=tavily` and `TAVILY_API_KEY=<key>` (Production and Preview), then redeploy.
3. Optional: `SEARCH_PROVIDER=brave` with `BRAVE_API_KEY` (Brave Search API) instead. `CONTACT_SEARCH_MAX_PER_HOUR` (default 30) caps lookups per user.
4. `GET /api/status` reports `contactSource: "live"` only when a provider and its key are set. Keys are server-only; never prefix them with `NEXT_PUBLIC_`.

## Behaviour

- Only companies with no seeded or imported rows are searched (all companies when `CONTACT_SEED_MODE=off`). Queries combine company, role terms for the request type, capability and market. Brand aliases are included via `resolveOrg`.
- Candidates come only from result content: LinkedIn `/in/` profile results parsed from "Name - Title - Company | LinkedIn". Unparseable titles become role-level candidates with no name. URLs, titles and emails are never constructed. The search result page is the evidence.
- Every live candidate is `needs_verification`, labelled "Live web result, verify before outreach", with "Freshness unknown" in the ranking.
- Results are cached for 10 minutes, limited to 5 per company, with an 8 second timeout. Errors show the class (for example `http 401`, `timeout`), never secrets.

## Role targeting

- `roleClusters.ts` / `roleTarget.ts` map (request type, Volopay product detected from product/capability/need/why) to weighted title terms and negative terms (intern, recruiter, HR, talent acquisition, student, admin assistant, SDR/BDR unless direct sales for small companies, software engineer unless technical partnership).
- One query per role cluster, for example `"KPMG" ("alliances" OR "partnerships") India site:linkedin.com/in`, at most `SEARCH_MAX_QUERIES_PER_COMPANY` (default 4) per company. Market and a typed domain are added to disambiguate.
- A profile is kept only if the company is in the headline's company part and the designation matches a relevant term and no negative term. Unparseable headlines are dropped. At most 5 per company, ranked by role-fit first, seniority as tie-breaker.
- Each kept person has "Why this person: matched role terms ...; headline ..." in `fitReason`. `RankResult.searchPlan` lists the planned roles per company.
- If nobody survives: "No people at <company> matched the roles for <goal>. Broaden the roles or import a list."

## Privacy

- Results describe named individuals' professional data (name, title, employer) taken from public pages.
- Only the search query (company, role terms, market) is sent to the search provider; no user or customer data.
- Live results are not stored unless the user saves one to a request; saved contacts follow the request's retention.
- The query cache is in memory only and expires after 10 minutes.
- To remove a person, delete the saved contact or request in the app, and ask the source site to remove the public page.
- Treat contacts as leads to verify; do not bulk-export or contact without a lawful basis.
