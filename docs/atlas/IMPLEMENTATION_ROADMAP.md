# Implementation roadmap

No step below is authorized by this document. The owner must approve spend, production changes, and any cherry-pick from `origin/main`.

## Now (enforcement only — this audit)

- Cursor rules in `.cursor/rules/atlas-*.mdc`
- Failing constitution tests + `scripts/constitution-check.mjs`
- `docs/LAUNCH_ACCEPTANCE.md` and `docs/atlas/*`
- Canvas: constitution audit

**Do not** fix product code in the same change as the gate unless the owner says so (P21: repair the failing part after approval).

## Milestone 0 — Stop the bleeding (effort: small; cost: $0)

Dependencies: none. Approval: “fix D-AUTH-001, D-TENANT-001, D-FIN-001 on this branch; keep TimesFM off.”

1. Session-only `getChatGPTUser`.
2. Scope quotes GET.
3. Host-allowlist TimesFM; refuse if no reservation module (leave URL unset).
4. Stop `allowFallbackGoods: true` for featured lanes **or** drop hardcoded buy/sell.

Launch blockers cleared: D-AUTH-001, D-TENANT-001, D-FIN-001, D-PRICE-001.

## Milestone 1 — Production parity without a merge (effort: medium; cost: $0)

Approval: “cherry-pick Turnstile + landed-cost unknown-exclusion tests from origin/main, do not merge.”

1. Turnstile on signup/signin (D-AUTH-002).
2. Unknown costs excluded (D-COST-001) using origin/main’s test as the spec.
3. Parser: no invented product/confidence (D-PARSE-001).
4. Matching: earned completeness only; one scorer (D-SCORE-001).

Do **not** copy `.github/workflows/ci.yml` deploy job onto this branch.

## Milestone 2 — Canonical records (effort: medium–large; cost: $0)

Approval required: this is the first change that can look like a rewrite. Keep it to shared functions + a version field, not a new app.

1. `OpportunityPack.version` + shared `landedCost()`.
2. Six knowledge states on facts (D-KNOW-001).
3. Integer money on quotes (D-MONEY-001).
4. Exhaustive switch without `as never` (D-TS-001).

## Milestone 3 — First paying customer bar

See `docs/LAUNCH_ACCEPTANCE.md`. Still required and **unapproved**:

- Stripe (amount, currency, SKU, webhook fail-loud) — **ask first**, name a cap.
- TimesFM reservation ledger — **ask first**, name daily/monthly USD.
- Production deploy of **this** tree — **forbidden** until explicit. Production remains `origin/main` / `tradesafe-africa`.
- Independent human review of `/report`.
- Measured demand (one real trader completing the report).
- Privacy/terms/support already partially present; billing entitlements not operational.

## Decisions the owner must make

1. Is the first SKU still the $79 Ghana country report (`lib/reports/sku.ts`)?
2. May TimesFM ever be called, at what USD cap, for what period?
3. Cherry-pick vs keep two trees until a reviewed cut?
4. Browser a11y pass: local only, which routes?

Effort ranges are relative (hours vs days vs a week), not quotes.
