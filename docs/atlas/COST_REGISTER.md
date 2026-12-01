# Cost register

Incremental authorized spend: **$0**. Existing Cursor/Cloudflare use is not “free”; it is already committed infrastructure. This file inventories exposure. It does not authorize more.

## Current exposure (this tree)

| Item | Metered? | Cap in code? | Notes |
|---|---|---|---|
| Cloudflare Worker `africatradeopportunity-map` (this tree) | CF account | None in repo | **Do not deploy.** Account `9acb487ba7dffb5bdf65c0aabfd3bcb9` (`wrangler.jsonc:5`) |
| Production Worker `tradesafe-africa` | CF account | N/A here | Live; do not overwrite from this branch |
| D1 `africatradeopportunity-map-db` | CF | — | id `9e16e66b-5260-45e8-9139-281b10a2cad6` |
| KV `DOCS` | CF | — | id `bee00d7241e54b69963d144a1eaffa00` |
| Images binding | CF | — | `wrangler.jsonc` |
| Cron `0 6 * * *` | CF | — | `refreshReferencePrices()` — Comtrade/WITS, not TimesFM |
| TimesFM HTTPS | **No ledger** | **No** | Enabled by any https `TIMESFM_API_URL` (`lib/forecast/env.ts:42`) |
| Hugging Face token | Optional bearer | No | `TIMESFM_HF_TOKEN` documented; does not enable without URL |
| Stripe | Unwired | — | `FIRST_SKU_PRICE_USD = 79` planned |
| Resend / email | Unwired on this tree | — | origin/main has email verification |
| Hugging Face / model hosting | Off | — | Do not add |

## Proposed ceilings (not in force — need owner numbers)

| Limit | Proposed default | Enforcement |
|---|---|---|
| TimesFM per request | Refuse unless reserved | Wrapper before `fetch` |
| TimesFM per day | Owner-stated USD | Persistent counter; fail closed |
| TimesFM per month | Owner-stated USD | Same |
| Stripe | Report SKU only; no shipment | Signature + amount + currency + product |
| New CF resources | $0 unless named | Do not `wrangler` create |

Until those numbers exist in **code that refuses the call**, TimesFM stays off (`TIMESFM_API_URL` unset).

## Recurring vs one-time (estimates only; not invoices)

| Class | What | Estimate |
|---|---|---|
| Recurring | CF Worker + D1 + KV on the live account | Unknown (J4: not verified as $0). Treat as **unknown**, not free. |
| Recurring | TimesFM if enabled | Unbounded today. Galileo III reported $4.19–$4.78 under a $25 cap in a **different** harness — **not** an Atlas forecast. |
| One-time | Stripe setup | Owner-authorized only |
| One-time | Reproducing Galileo experiments | **Do not spend** without approval |

## Shared-account blast radius (J5)

`account_id` `9acb487ba7dffb5bdf65c0aabfd3bcb9` is the same account origin/main documents for `tradesafe-africa`. A same-named D1 on the **wrong** account was a prior Forge/Atlas failure. `wrangler whoami` must match before any future authorized deploy.

## What this audit did not spend

$0. No TimesFM POST, no OpenRouter, no Stripe, no unpack-and-replay of paid Galileo runs.
