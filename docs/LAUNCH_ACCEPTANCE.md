# First paying customer — pass/fail

A launch cannot be called commercially ready until every row is **PASS**. **DID NOT RUN** is a fail. Estimates are not passes.

| ID | Criterion | Pass if | Status on this tree (2026-11-30) |
|---|---|---|---|
| L1 | Auth is a signed session, not a spoofable header | `getChatGPTUser` does not fall back to `oai-authenticated-user-email` | FAIL (`app/chatgpt-auth.ts:11`) |
| L2 | Signup and login are bot-gated | Turnstile verified inside both handlers (as on `origin/main`) | FAIL (this tree); PASS on `origin/main` — do not merge |
| L3 | Tenant isolation | Quotes, deals, documents, and matches are scoped to the caller | FAIL (`app/api/quotes/route.ts:39`) |
| L4 | Scores are earned | Matching completeness is 0 when fields are empty | FAIL (`lib/matching.ts:24`) |
| L5 | No fabricated counterparties | Live listings come only from posted rows; desks require `isCompleteBrief` | MIXED (desks sourced; parser invents product/confidence) |
| L6 | Forecasts are honest | TimesFM label only after a real forecast; public copy is TradeSafe Predictions | PASS (`tests/forecast-provider.test.ts`) |
| L7 | TimesFM spend is capped | Host allowlist + reservation before POST, or path stays off | FAIL (`lib/forecast/env.ts`, `timesfm.ts`) |
| L8 | No custody | Copy and code do not hold trade funds; Stripe, if any, is report-SKU only | PASS (copy); checkout not live |
| L9 | Payments | If Stripe is on: signature, amount, currency, product verified; webhook fail-loud | N/A (not wired) — enabling without this is FAIL |
| L10 | Independent verification | `npm run test:constitution` and `scripts/constitution-check.mjs` are green | FAIL (this gate is red by design until blockers are repaired) |
| L11 | Deploy | Owner-authorized; correct Cloudflare account; Worker `tradesafe-africa`; schema first | FAIL until explicitly authorized — currently **forbidden** |
| L12 | Evidence of demand | At least one real trader completed the country-report outcome, measured not asserted | FAIL (not measured) |
| L13 | Price is one source of truth | Planned SKU `$79` matches checkout; missing env does not silently change price | PASS for planned SKU; checkout not live |
| L14 | Accessibility | Browser axe-core on `/`, `/report`, `/signin` — or DID NOT RUN | DID NOT RUN on this pass |
| L15 | No merge of `laptop-snapshot` onto `main` | Production stays `origin/main` until a reviewed cherry-pick | PASS (constraint); still required |
| L16 | Knowledge states | Facts typed as confirmed / supplied-unverified / missing / not-yet-known / not-applicable / withheld | FAIL (`lib/intelligence/types.ts:4`) |
| L17 | Cross-view version | Identical versioned inputs yield identical figures on card, calculator, deal, export | FAIL (no `OpportunityPack.version`; tomato 18 t vs 20 t default) |
| L18 | Unknown costs | Missing freight/duty/insurance/revenue do not display as `$0` profit | FAIL (`app/deal/[id]/page.tsx:25–27`; worksheet `useState(0)`) |
| L19 | No invented lane USD | `allowFallbackGoods` is false; tomato seed cannot print $2,106 / 12% | FAIL (`lib/prices/assemble.ts:73`, `lanes.ts:84–98`) |
| L20 | Security/financial defects | No unresolved blocker in `docs/atlas/DEFECT_REGISTER.md` | FAIL (D-AUTH-001/002, D-TENANT-001, D-PRICE-001, D-FIN-001/002) |

**Blocked on owner authorization:** any TimesFM spend, Stripe, production deploy, merge to `main`, cherry-pick of `origin/main` Turnstile/landed-cost onto this branch, or a rewrite that ports production onto `laptop-snapshot`.

These gates certify engineering readiness only. They do not certify market demand.
