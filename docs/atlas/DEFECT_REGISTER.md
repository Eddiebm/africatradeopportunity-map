# Defect register

Severity: **blocker** (security, money, fabrication) · **high** (integrity, tenancy) · **medium** · **low**. Status is as of 2026-11-30 on `laptop-snapshot` unless noted.

| ID | Sev | Status | Lesson | Evidence | Impact | Remediation (needs owner approval to implement) |
|---|---|---|---|---|---|---|
| D-AUTH-001 | blocker | **fixed** 2026-11-30 | G-014, S4 | Was `app/chatgpt-auth.ts` `getSessionUser() ?? getHeaderUser()`; header at `lib/session.ts` `oai-authenticated-user-email` | Any caller can impersonate a trader on the public Worker | Session cookie only. `getChatGPTUser()` is `getSessionUser()` only. Hosting headers remain unused as auth. |
| D-AUTH-002 | blocker | **fixed** 2026-11-30 | P18 | `app/api/auth/signup/route.ts` and `signin/route.ts` now call `verifyTurnstile` (existing widget site key; fail-closed when secret missing outside development/test). | Open registration/login to bots | Cherry-picked Turnstile **without** merging `main`. Secret is not committed. |
| D-TENANT-001 | blocker | **fixed** 2026-11-30 | S6 | `GET /api/quotes` now loads offers with `inArray(quotes.quoteRequestId, requestIds)` scoped to the caller’s org requests. | Cross-desk quote amounts leak | Scope offers to the caller’s request ids. |
| D-SCORE-001 | high | **fixed** 2026-11-30 | P11, S03 | Was `listingCompleteness: 10` always in `lib/matching.ts` and a duplicate marketplace scorer | Empty listings scored 10; pairs could clear 65 with a free gift | `listingCompleteness` awards 4/3/2/1 only for filled fields. Marketplace imports `scoreListings`. |
| D-PARSE-001 | high | **fixed** 2026-11-30 | P12, S10 | Was confidence floor 40 and `product \|\| text.slice(0, 80)` | Invented goods and a confidence floor | Empty stays empty; confidence starts at 0; `knowledge` is `not-yet-known` / `missing`. |
| D-PRICE-001 | blocker | **fixed** 2026-11-30 | E5, S01, directive §4 | Tomato Burkina→Ghana is sourced-only / empty harvest (no 11200/17600/12%/18 t). `assembleLane` sets `allowFallbackGoods: false`. `parseShipmentKg` unknown volume is 0, not 20 t. | Public price pack fabricates the exact historical discrepancy | Featured lanes must not fallback to invented USD. One versioned qty. |
| D-COST-001 | high | **fixed** 2026-11-30 | A1, directive §4 | Was `(cost?.supplierCost \|\| 0) + (cost?.freight \|\| 0)` on the deal room | Unknown costs displayed as $0 profit | `estimateDealEconomics` excludes uncollected lines (0/null). Profit is null and decision is HOLD until every line is collected. |
| D-COST-002 | medium | **fixed** 2026-11-30 | S10 | Was `CountryReport.tsx` worksheet `useState(0)` | Empty form showed `$0` landed / implied | Fields start empty. `estimateWorksheetEconomics` excludes missing lines; landed/implied stay null and decision is HOLD. |
| D-FIN-001 | blocker | **fixed** 2026-11-30 | G-005, SSRF | `isAllowedTimesfmUrl` allowlists localhost / `*.workers.dev` only. Arbitrary `https:` is rejected. | Any HTTPS host is a TimesFM target | Allowlist `*.workers.dev` + localhost. |
| D-FIN-002 | blocker | **fixed** 2026-11-30 | A1, G-005 | `reserveTimesfmCall` requires `TIMESFM_ENABLED=1`, allowlisted host, and `spendCeilingUsd > 0` before POST. Default ceiling is 0. Path stays off. | Unbounded spend if `TIMESFM_API_URL` is set | Keep unset; then reservation module before any POST. |
| D-TS-001 | medium | **fixed** 2026-11-30 | TS invariant | Was `app/api/quotes/route.ts` `const _exhaustive: never = action as never` with `action` typed `string` | New actions compile without a case | `QuoteAction` union; `const _never: never = action` only. |
| D-MONEY-001 | high | **fixed** 2026-11-30 | directive §4 | Was `goodsTotal: unitPrice * quantity` with `Number(body.unitPrice \|\| 0)` | IEEE float money; missing price/qty became 0 | `lib/money.ts` `goodsTotalFromQuote` uses integer minor units. Missing/non-positive inputs return unknown and 400; no invented total. Quote accept does not seed expectedRevenue from goods+freight. |
| D-ARCH-001 | high | **fixed** 2026-11-30 | S01, S04 | Was `OpportunityPack` with no `version` | Cards/calculators/passports can diverge | `OPPORTUNITY_PACK_VERSION` stamped by `assembleOpportunities`; `isCurrentOpportunityPack` compared on the desk. |
| D-KNOW-001 | high | **fixed** 2026-11-30 | S10, E6.3 | Was `ClaimStatus` only (`quote\|official_print\|…`) | Unknown inferred into print | Six directive states on `KnowledgeState`. Briefs mapped via `knowledgeFromClaim`. Parser uses `missing` / `not-yet-known`. |
| D-DEP-001 | blocker (process) | open | H2, L-30 | This tree must not `wrangler deploy`. `origin/main` CI deploys on push to `main` (`.github/workflows/ci.yml`). | Accidental production overwrite | No merge; no deploy from this tree. |
| D-DEP-002 | high | **fixed** 2026-11-30 (this tree) | G-015 | Was `scripts/build-verified.sh` vinext-only | A green build could ship FAIL constitution | `build-verified.sh` now runs `constitution-check.mjs` before vinext. Still: do not add a GitHub deploy job; do not merge to `main`. |
| D-EVAL-001 | high | open | S02, G-013 | Launch L14 DID NOT RUN | Accessibility unknown | Owner-authorized browser pass. |
| D-DEMAND-001 | high | open | S13 | No measured trader completing a report | Engineering readiness ≠ market | Instrument the country-report outcome. |

## Historical GO + 0/100 safety

Not reproduced in this tree. Deal room (`app/deal/[id]/page.tsx:33`) shows HOLD unless profit > 0 **and** evidence score === 100. Production HTML **DID NOT RUN**.

## origin/main-only notes (not defects of this tree)

- Turnstile + rate limits + session-only auth: **present**.
- Landed-cost: insurance/inspection excluded when not collected (`tests/unit/landed-cost.test.ts`) — **this tree dropped that module**.
- Matching free-+10: **absent** (no `lib/matching.ts`).
- TimesFM: **absent** (no spend hole, no predictions engine).
