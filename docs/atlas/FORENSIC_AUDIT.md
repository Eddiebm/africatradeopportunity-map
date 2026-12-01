# Forensic audit — Africa Trade Atlas

Date: 2026-11-30. Auditor: Cursor agent. Method: read-only inspection of this workspace (`laptop-snapshot`) and `origin/main` via `git show`. No production writes, no paid APIs, no deploy.

Governing document read in full: `/Users/eddiebannerman-menson/Downloads/SANKOFA_ATLAS_ENGINEERING_DIRECTIVE.md` (copied to `docs/atlas/SANKOFA_ATLAS_ENGINEERING_DIRECTIVE.md`).

Live production Worker named in the owner brief: `tradesafe-africa` at `https://tradesafe-africa.eddiebm.workers.dev`. This tree’s `wrangler.jsonc` `name` is `africatradeopportunity-map`. **Do not deploy this tree.**

## Evidence recovered vs still unverified

| Artifact | Status |
|---|---|
| Directive (this file’s parent) | Recovered; 123 lines; now in-repo |
| Galileo Constitution A–L | Recovered `~/Documents/ideabylunch/galileo3/GALILEO-CONSTITUTION.md` |
| Galileo learning register G-001–G-018 | Recovered `~/Projects/galileo-standards/learning/REGISTER.md` |
| Galileo III L-1–L-25+ | Recovered `~/Documents/ideabylunch/galileo3/LEARNING-REGISTER.md` |
| CREATIVE_INTELLIGENCE.md (Forge C-001–C-005) | Recovered `~/Documents/ideabylunch/CREATIVE_INTELLIGENCE.md` |
| Forge-checks skill | Recovered `~/.claude/skills/forge-checks/SKILL.md` |
| `galileo-blind-pack.zip` | Present in Downloads; **not unpacked this pass** |
| Forge PRs 166–169, original screenshots, spend ledgers | **Not independently inspected** |
| Galileo I/II raw run logs | **Not independently inspected** |
| Live production HTML of tradesafe-africa | **DID NOT RUN** (no network probe of production in this pass) |
| Browser axe / screenshot journeys | **DID NOT RUN** |

Numerical Galileo III scores (whole-page 4.59, section 2.27, template 2.03) are **reported evidence** from the recovered registers, not re-run here.

## Two trees

| Surface | `origin/main` (production) | This workspace (`laptop-snapshot`) |
|---|---|---|
| Worker `name` | `tradesafe-africa` | `africatradeopportunity-map` (`wrangler.jsonc:3`) |
| Auth | Session only (`lib/auth/current-user.ts`); no ChatGPT header fallback | `getSessionUser() ?? getHeaderUser()` (`app/chatgpt-auth.ts:11`) |
| Bot gate | Turnstile on register + login | Signup/signin have **no** Turnstile (`app/api/auth/signup/route.ts`, `signin/route.ts`) |
| Tests | ~30 Vitest unit tests including landed-cost “unknown is excluded, not $0” | Forecast + constitution tests; **dropped** origin/main unit suite |
| CI | `.github/workflows/ci.yml` deploys on push to `main` | No CI workflow (do **not** copy the deploy job here) |
| Landed cost | `lib/landed-cost` + `tests/unit/landed-cost.test.ts` | Deal room `\|\| 0` (`app/deal/[id]/page.tsx:25–27`) |
| TimesFM | Absent | `lib/forecast/*` — host allowlist is any `https:`; POST with no reservation |
| Matching | No `lib/matching.ts` | Duplicate scorers award free +10 completeness |
| Comtrade ranking / deals | Present (do not merge this branch to obtain them) | Partial deal room; no ranking port |

**Do not merge `laptop-snapshot` onto `main`.** Cherry-pick after owner review only.

## Architecture (this tree)

Canonical-ish modules:

- Country desks: `lib/intelligence/{types,desk,sourced,registry,desks/*}` — briefs filtered by `isCompleteBrief`.
- Opportunities pack: `lib/opportunities/assemble.ts` — listings + research windows + boards. **No version field.**
- Prices: `lib/prices/{lanes,assemble,refresh}.ts` — featured lanes carry invented buy/sell/freight.
- Forecasts: `lib/forecast/*` — in-house default; TimesFM if `TIMESFM_API_URL` is any https URL.
- Auth: cookie session in `lib/session.ts` **plus** spoofable `oai-authenticated-user-email`.
- Quotes/deals: `app/api/quotes/route.ts`, `app/deal/[id]/page.tsx`.
- Sellable SKU: `lib/reports/sku.ts` — `$79` planned; checkout **not live**.

There is no single opportunity/quotation/passport record with a stable version that all views read. Cards (desk), calculators (price pack / worksheet / deal room), and listings (marketplace) compute independently.

## Capability inventory

| Capability | Class | Evidence |
|---|---|---|
| Cited country report (import/export/when/pitfalls/newbie) | implemented-unverified | `app/components/CountryReport.tsx`; empty states exist; **no browser pass this audit** |
| Landed-cost worksheet (report) | partial | Starts at `useState(0)` so empty form displays `$0` (`CountryReport.tsx:102–107`) |
| Deal-room landed cost | broken | Missing lines coerced to 0; profit still rendered |
| Live counterparties | partial | Only posted `marketRequests`; parser invents product/confidence (`parse-order.ts:141–157`) |
| Desk briefs | verified-in-code | `isCompleteBrief` used at `sourced.ts:848` |
| Reference prices | demo / fabricated | `REFERENCE_LANES` tomato buy `$11200` sell `$17600` freight `$1950` loss 12% → **profit $2,106 / 12%** |
| TimesFM | implemented-unverified / spend-unsafe | Path exists; **must stay off** until reservation + host allowlist |
| Stripe checkout | missing | `CHECKOUT_STATUS` not live; no charge path |
| Turnstile | missing on this tree | Present on `origin/main` |
| Tenant-scoped quotes GET | broken | Loads every quote row (`quotes/route.ts:39`) |
| Escrow / custody | correctly refused | Copy: does not hold funds |
| Visual/a11y evaluation | missing | DID NOT RUN |
| Demand evidence | missing | L12 unmeasured |

## Confirmed tomato discrepancy (directive §4)

The earlier public-page lead ($2,106 / 12%, 18 t vs 20 t) **reproduces from this tree’s source**, without hitting production:

Tomato seed in `lib/prices/lanes.ts:84–98`:

- unit `18-tonne truck`, `shipmentKg: 18000`
- buy `11200`, sell `17600`, freight `1950`, border `650`, loss `12`, finance `350`

Arithmetic: spoilage = `11200 * 0.12 = 1344`; landed = `11200+1950+650+350+1344 = 15494`; profit = `17600-15494 = 2106`; `2106/17600 ≈ 12.0%`.

`assembleLane` (`lib/prices/assemble.ts:73`) sets `allowFallbackGoods: true`, so those figures ship when Comtrade is missing. Onion seed is a **20-tonne** truck (`lanes.ts:24–25`); `parseShipmentKg` defaults to `20000` kg (`lanes.ts:145`). That is a legitimate unit mismatch across views, not two honest scenarios of one versioned record.

Safety score 0/100 + provisional GO: deal room computes evidence score from verification checks (`deal/[id]/page.tsx:29`) and only shows `REVIEW TO PROCEED` at score 100 **and** profit > 0 (`:33`). A 0/100 score with GO was **not** found in this tree; current copy is HOLD unless 100. Treat the historical GO as **unverified against production HTML**.

## What was actually tested this pass

- Static reads of the files cited above.
- `git show origin/main` for auth, Turnstile, wrangler name, CI, landed-cost tests.
- `node --experimental-strip-types --test tests/constitution/*.test.ts` — **12 pass, 15 fail** (the 15 are today’s violations).
- `node scripts/constitution-check.mjs` — **12 blocking FAIL, 2 advisory FAIL, 21 checks**, exit 1.

Not tested: live Worker, Turnstile against Cloudflare, concurrent TimesFM spend, browser accessibility, production env values, Stripe (not wired).
