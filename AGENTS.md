# Africa Trade Atlas

Governing rules: `.cursor/rules/atlas-*.mdc`. Gate: `scripts/constitution-check.mjs`. Launch bar: `docs/LAUNCH_ACCEPTANCE.md`. Audit: `docs/atlas/`.

- No production deploys. No merge of `laptop-snapshot` onto `main`.
- No unauthorized spend. No fabricated buyers, prices, or trade flows.
- No custody of trade funds.
- Imports at top of files. Exhaustive `switch` uses `never` in `default`, never `as never`.
