# Lesson-transfer matrix

Each row: prior lesson → Atlas control that exists today → gap → test that would fail the gap. Status is for **this workspace** (`laptop-snapshot`) unless noted.

Legend: **FAIL** = violation present; **PARTIAL** = some control, incomplete; **PASS** = control exists and is not currently violated; **N/A** = not applicable until the capability exists; **DID NOT RUN**.

## S01–S14 (directive §2)

| ID | Lesson | Control today | Status | Test / gate |
|---|---|---|---|---|
| S01 | Canonical domain records; shared calculation | `assembleOpportunities`, `buildDesk`, `assembleLane`, deal-room arithmetic are **four independent calculators**. `OpportunityPack` has no `version`. | FAIL | `tests/constitution/canonical-records.test.ts` |
| S02 | Evaluate rendered journeys | No axe, no screenshot suite on this tree. `tests/rendered-html.test.mjs` is post-build HTML, not a browser. | DID NOT RUN | L14 in `docs/LAUNCH_ACCEPTANCE.md` |
| S03 | Validators must actually run | `isCompleteBrief` **is** called (`sourced.ts:848`). Matching completeness is **not** a real validator — it always adds 10. | FAIL | `scoring.test.ts`; constitution `ATLAS-HONEST-001` |
| S04 | Preserve approved assumptions through exports | No snapshot/version on quotes or reports. Quote accept copies `requirements` JSON once (`quotes/route.ts:174`). | FAIL | `canonical-records.test.ts` |
| S05 | Never claim unused capability | SKU copy: not escrow, checkout not live (`sku.ts:8–35`). TimesFM labeled only after success (`labels.ts`). Stripe unwired. | PARTIAL | `data-honesty.test.ts` (forecast); Stripe N/A |
| S06 | Test deployed configuration, not experimental flags | This tree ≠ live Worker. `origin/main` CI deploys `tradesafe-africa`. TimesFM comments describe a Worker that may not exist. | FAIL | `deploy-safety.test.ts`; do not merge |
| S07 | Coherent end-to-end journeys (Galileo III whole-page lesson, not a transplant) | Country-report journey is one page. Marketplace / quotes / deal room are separate products with duplicated scoring. | PARTIAL | Journey suite in test plan — DID NOT RUN |
| S08 | Human vs model disagreement; independent review | No blind rating log. Constitution tests are deterministic (good). No domain-expert review recorded. | DID NOT RUN | `atlas-evaluation.mdc` |
| S09 | Requirements by commodity, jurisdiction, role, stage | `isCompleteBrief` is one global completeness rule. No HS/jurisdiction matrix. | PARTIAL | `data-honesty.test.ts` complete-brief case |
| S10 | Knowledge states; never infer into public claims | `ClaimStatus` is `quote \| official_print \| research_calendar \| partner_share` — **not** the six states. Parser fills product from paste; lanes invent USD. | FAIL | `knowledge-states.test.ts`; `ATLAS-KNOW-001` |
| S11 | Budgets before calls; retries; fail-closed | TimesFM POST with no reserve (`timesfm.ts:242`). Any `https:` is allowed (`env.ts:42`). | FAIL | `data-honesty.test.ts` URL test; `ATLAS-FIN-001/002` |
| S12 | Release readiness ≠ feature completeness | `docs/LAUNCH_ACCEPTANCE.md` exists and is red. Gate script exists. | PARTIAL | `test:gate` exits 1 |
| S13 | Software quality ≠ paying demand | L12 unmeasured. No trader-completed-report metric. | FAIL | Launch L12 |
| S14 | Tie recommendations to supplied facts; allow corrections | Desk `why` cites sources. Worksheet edits stay local React state; they do not update price pack or deal room. | PARTIAL | Cross-view test — FAIL |

## Forge C-001–C-005 (CREATIVE_INTELLIGENCE.md)

| ID | Lesson | Atlas analogue | Status |
|---|---|---|---|
| C-001 | Three generation paths, no shared truth | Desk / price-pack / deal-room / marketplace scorer | FAIL (S01) |
| C-002 | Visual evaluation absent | No browser capture | DID NOT RUN (S02) |
| C-003 | Critique API never called | Completeness always +10; parsers don’t block | FAIL (S03) |
| C-004 | Paid delivery bypassed approved preview | Checkout not live (good). If Stripe is wired without version pinning, this returns. | N/A pending Stripe |
| C-005 | Imagery never generated but UI implied it | TimesFM/Stripe honestly labeled. Price pack still **displays invented USD** as if sourced. | FAIL (lanes) |

## Galileo G-001–G-018

| ID | Applicable? | Atlas response | Status |
|---|---|---|---|
| G-001 | Yes (journeys, not site-gen) | Prefer coherent country-report page over fragmented calculators | PARTIAL |
| G-002 | Yes if AI text is validated | No LLM fact-check in Atlas (good). Do not add exact-string claim checks as the sole gate. | PASS (no brittle LLM gate) |
| G-003 / P21 | Yes | Targeted repair only; this audit does **not** rewrite the app | PASS (process) |
| G-004 | Yes | Deterministic constitution tests, not an LLM judge | PASS (process) |
| G-005 | Yes (TimesFM) | Reservation **missing** | FAIL |
| G-006 | Yes | No spend ledger at all | FAIL |
| G-007 | When paid APIs exist | No provider-reported cost capture | N/A (path must stay off) |
| G-008 | Forecasts / reports | `usedTimesfm` requires forecast values; HTML completeness N/A | PARTIAL |
| G-009 | Rejected historically | Do not freeze a model choice without blind ratings | N/A (superseded) |
| G-010 | If models added | Cost per successful outcome, not per call | N/A until authorized |
| G-011 | Yes (UI shell) | Shared header/report CSS untested in axe | DID NOT RUN |
| G-012 | If generation embeds URLs | Desk sources use authored URLs | PASS in code |
| G-013 | Yes | Gate prints DID NOT RUN; launch bar uses it | PARTIAL (L14 still DID NOT RUN) |
| G-014 | Yes | Header auth, no Turnstile, quotes leak — classic fail-open / missing check | FAIL |
| G-015 | Yes | Constitution check **not** in `prebuild`; `origin/main` CI deploys on push | FAIL |
| G-016 | When Stripe exists | Not wired; enabling without amount/currency/SKU checks is FAIL | N/A |
| G-017 | Yes | This audit is not a human rating of UX | DID NOT RUN |
| G-018 | Yes | Do not turn on TimesFM before a paying commitment / cap | FAIL if URL set |

## Galileo articles A–L (applicability)

| Article | Applies now? | Finding |
|---|---|---|
| A1–A9 Money | A1–A4, A8 yes (TimesFM); A5–A7, A9 when a ledger exists | **No breaker**. A1 violated by design of `requestTimesfmForecast`. |
| B1–B3 Free users | Yes for public report | Public `/report` is free and does not call TimesFM unless env set. Worksheet is client-side. **B1 dollar cap: none.** |
| C1–C2 Paid AI output | TimesFM GET-on-report would be C2 | Import-intelligence route can attempt TimesFM. Cache: not verified as keyed on inputs. |
| D1–D5 Payment | Stripe not live | D1 N/A; do not take payment. |
| E1–E6 Quality/truth | E5/E6 yes | Invented lane USD (E5). Completeness of desks (E6.1) better than prices. Knowledge states (E6.3) missing. |
| F1–F4 Evidence | Yes | Constitution tests are provenance-clear. No rating provenance log. |
| G1–G7 Founder outcomes | Yes, product | Worksheet asks the trader to supply facts (G3/G4 good). Parser still fabricates (G5 fail). |
| H1–H6 Release | Yes | H2: merging `laptop-snapshot` would deploy via origin CI. H5: this document uses evidence classes. |
| I1–I5 Free vs paid | Planned $79 SKU | Free report is the product today. Paid PDF not live. |
| J1–J6 Fulfilment | Stripe/TimesFM | J4: TimesFM cost treated as zero if URL unset (honest). If URL set, unmetered. J5: Cloudflare account `9acb487ba7dffb5bdf65c0aabfd3bcb9` shared; D1 ids differ by tree. |
| K1–K6 Ecosystem | Yes | K4: copy mostly matches (not escrow). Price pack does **not**. K3: inventory this audit. |
| L1–L5 Success | Yes | L3: worksheet is the right pattern; lanes violate it. |

## origin/main gaps (do not merge to “fix”)

Production is **ahead** on Turnstile, session-only auth, landed-cost unknown-exclusion tests, and a real unit suite. It is **behind** this tree on TimesFM honesty labels and the constitution gate. A merge in either direction is a release, not a sync.
