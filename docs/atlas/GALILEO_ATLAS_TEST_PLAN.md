# Galileo ATLAS test plan

Hypothesis for this generation of tests: **today’s tree ships fabricated lane USD, spoofable auth, and uncapped TimesFM.** Frozen fixtures are source files and integer arithmetic, not live Comtrade.

Cost ceiling for executing this plan: **$0**. No TimesFM, no Hugging Face, no Stripe. Browser passes use local `vite`/`vinext` only.

Evaluator: deterministic Node tests + `scripts/constitution-check.mjs`. Human/domain review is a separate row and stays DID NOT RUN until a person does it.

Do not tune tests on production HTML we have not captured.

| Suite | Baseline | Frozen cases | Expected | Status |
|---|---|---|---|---|
| Financial integrity | origin/main landed-cost: unknown excluded | Tomato seed 11200/17600/1950/12%/350 → 2106; deal `\|\| 0`; quote `unitPrice * quantity` | Tests **fail** until figures are not fallbacks and unknown ≠ 0 | FAIL (this tree) |
| Cross-view consistency | One versioned qty | 18 t tomato seed vs 20 t default `parseShipmentKg` vs 20 t onion seed | Identical versioned inputs → identical figures | FAIL |
| Provenance | Desk `isCompleteBrief` | Brief with empty sources must not ship; lane fallback must not look official | Missing labeled missing | MIXED |
| Opportunity ranking | Matching formula | Empty listing completeness = 0 | No free +10 | FAIL |
| Regulatory | Desk avoid cards | AfCFTA origin papers; no “membership = preference” | DID NOT RUN against dated official sources | DID NOT RUN |
| Counterparty / fraud | Header auth | `oai-authenticated-user-email` must not mint a user | 401 without session | FAIL (would pass if D-AUTH-001 fixed) |
| Customer journeys | `/`, `/report`, `/signin`, `/marketplace` | Empty home, sourced Ghana, unsigned marketplace | Browser + API. Not run this pass | DID NOT RUN |
| Visual / a11y | Galileo G-011 | axe on `/`, `/report`, `/signin`; 375px and 1280px | DID NOT RUN | DID NOT RUN |
| Security | G-014 | Turnstile, tenant quotes, no secret fallbacks, no wildcard CORS | Gate script | FAIL |
| Reliability / cost | G-005 | TimesFM URL evil host; POST without reserve | Enablement false; call refused | FAIL |

## Sample size

Not an arbitrary count. One frozen tomato arithmetic case (reproduces $2,106). One empty-listing score case. One header-auth regex. One TimesFM URL. That is enough to keep the defects from returning. Journey/a11y sample: three routes × two viewports, once an owner authorizes a local browser pass.

## Independence

These tests are regex and integer checks. They are **not** a human quality rating (G-017). Do not cite them as “UX passed.”
