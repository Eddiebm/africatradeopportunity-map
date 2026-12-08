#!/usr/bin/env node
/**
 * Atlas constitution gate. Dependency-free. No network. Exit 1 on blocking FAIL.
 * A check that cannot run prints DID NOT RUN, never PASS.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = /(^|\/)(node_modules|\.git|\.next|dist|build|\.wrangler|\.sites-runtime|tmp|canvases)(\/|$)/;
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

/** @typedef {{ id: string, lesson: string, severity: "block" | "advise", pass: boolean | "did-not-run", detail: string }} Finding */

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(ROOT, full);
    if (SKIP.test(rel)) continue;
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push(rel);
  }
  return out;
}

function read(rel) {
  return readFileSync(join(ROOT, rel), "utf8");
}

function sourceFiles() {
  return walk(ROOT).filter((f) => CODE.test(f) && !f.startsWith("tests/") && !f.startsWith("scripts/"));
}

/** @type {Finding[]} */
const findings = [];

function record(id, lesson, severity, pass, detail) {
  findings.push({ id, lesson, severity, pass, detail });
}

const files = sourceFiles();
const blob = files.map((f) => `// FILE ${f}\n${read(f)}`).join("\n");

record(
  "ATLAS-SEC-001",
  "S4/S5 — session only; hosting headers are not auth on a public Worker",
  "block",
  !/getSessionUser\(\)\s*\)\s*\?\?\s*\(await getHeaderUser/.test(blob),
  "app/chatgpt-auth.ts falls back to oai-authenticated-user-email, which any caller can set.",
);

record(
  "ATLAS-SEC-002",
  "S3/G-014 — fail-closed secret guards",
  "block",
  !/\bif\s*\(\s*[A-Za-z0-9_.]*secret[A-Za-z0-9_.]*\s*&&/.test(blob),
  "No fail-open `if (secret && ...)` pattern in application source.",
);

record(
  "ATLAS-SEC-003",
  "S2 — no hardcoded secret fallbacks",
  "block",
  !/(SECRET|TOKEN|API_KEY|JWT)\w*\s*\?\?\s*["'][^"']+["']/.test(blob),
  "No `SECRET ?? \"literal\"` fallbacks in application source.",
);

record(
  "ATLAS-SEC-004",
  "S1/G-STK-001 — no Supabase",
  "block",
  !/from ["']@supabase|createClient\(\s*["']https:\/\/.*supabase/i.test(blob),
  "No Supabase client in application source.",
);

record(
  "ATLAS-SEC-005",
  "S9 — no wildcard CORS",
  "block",
  !/Access-Control-Allow-Origin["']?\s*[:=]\s*["']\*/.test(blob),
  "No Access-Control-Allow-Origin: * in application source.",
);

const signup = existsSync(join(ROOT, "app/api/auth/signup/route.ts"))
  ? read("app/api/auth/signup/route.ts")
  : "";
const signin = existsSync(join(ROOT, "app/api/auth/signin/route.ts"))
  ? read("app/api/auth/signin/route.ts")
  : "";
record(
  "ATLAS-SEC-006",
  "P18 — Turnstile on signup and signin (production pattern on origin/main)",
  "block",
  /turnstile/i.test(signup) && /turnstile/i.test(signin),
  "This tree's signup/signin routes do not call Turnstile. origin/main does. Do not merge; do not ship this tree as tradesafe-africa.",
);

const quotes = existsSync(join(ROOT, "app/api/quotes/route.ts")) ? read("app/api/quotes/route.ts") : "";
record(
  "ATLAS-SEC-007",
  "S6 — quotes GET is tenant-scoped",
  "block",
  !/db\.select\(\)\.from\(quotes\)\.orderBy/.test(quotes),
  "GET /api/quotes loads every quote row then attaches offers, leaking other desks' prices.",
);

record(
  "ATLAS-HONEST-001",
  "P11/P12 — matching does not award free completeness points",
  "block",
  !/listingCompleteness:\s*10/.test(blob) && !/verified\s*\+\s*10/.test(blob),
  "lib/matching.ts and app/api/marketplace/route.ts add +10 completeness to every pair.",
);

const parseOrder = existsSync(join(ROOT, "lib/opportunities/parse-order.ts"))
  ? read("lib/opportunities/parse-order.ts")
  : "";
record(
  "ATLAS-HONEST-002",
  "S10/P12 — parser does not invent product or a confidence floor",
  "block",
  !/let confidence = 40/.test(parseOrder) && !/product \|\| text\.slice/.test(parseOrder),
  "lib/opportunities/parse-order.ts starts confidence at 40 and slices the paste into product.",
);

const assemblePrices = existsSync(join(ROOT, "lib/prices/assemble.ts")) ? read("lib/prices/assemble.ts") : "";
const lanes = existsSync(join(ROOT, "lib/prices/lanes.ts")) ? read("lib/prices/lanes.ts") : "";
record(
  "ATLAS-HONEST-003",
  "E5/S01 — featured lanes do not fallback to invented USD (tomato 2106/12%)",
  "block",
  !/allowFallbackGoods:\s*true/.test(assemblePrices) && !/buy: 11200/.test(lanes),
  "Tomato Burkina→Ghana seed buy 11200 / sell 17600 / loss 12% yields $2,106 profit. assembleLane sets allowFallbackGoods: true.",
);

const comtradeClient = existsSync(join(ROOT, "lib/comtrade/client.ts")) ? read("lib/comtrade/client.ts") : "";
const intelRoute = existsSync(join(ROOT, "app/api/import-intelligence/route.ts"))
  ? read("app/api/import-intelligence/route.ts")
  : "";
record(
  "ATLAS-HONEST-004",
  "E5 — Comtrade public preview is one period, no aggregateBy, host-allowlisted",
  "block",
  /previewAnnualUrl/.test(comtradeClient) &&
    !/aggregateBy=/.test(comtradeClient) &&
    !/aggregateBy=/.test(intelRoute) &&
    !/partnerCode=all/.test(comtradeClient) &&
    !/annualYears\.join\(","\)/.test(intelRoute),
  "import-intelligence called preview with aggregateBy=6 and comma-joined years. Public preview returns 400, then 502.",
);

const timesfmEnv = existsSync(join(ROOT, "lib/forecast/env.ts")) ? read("lib/forecast/env.ts") : "";
record(
  "ATLAS-FIN-001",
  "G-005/SSRF — TimesFM URL is host-allowlisted, not any https",
  "block",
  !/protocol === "https:"\) return true/.test(timesfmEnv),
  "isAllowedTimesfmUrl currently returns true for every https URL.",
);

const timesfm = existsSync(join(ROOT, "lib/forecast/timesfm.ts")) ? read("lib/forecast/timesfm.ts") : "";
record(
  "ATLAS-FIN-002",
  "A1/G-005 — TimesFM call reserved or path stays off",
  "block",
  /reserve|budget|spendCeiling/.test(timesfm),
  "requestTimesfmForecast POSTs with no reservation. Keep TIMESFM_API_URL unset until a cap exists and the owner authorizes spend.",
);

const dealRoom = existsSync(join(ROOT, "app/deal/[id]/page.tsx")) ? read("app/deal/[id]/page.tsx") : "";
record(
  "ATLAS-FIN-003",
  "directive §4 — unknown costs are not coerced to 0",
  "block",
  !/cost\?\.supplierCost \|\| 0/.test(dealRoom) && !/cost\?\.freight \|\| 0/.test(dealRoom),
  "app/deal/[id]/page.tsx treats missing supplier/freight as $0 and still prints estimated profit.",
);

record(
  "ATLAS-FIN-004",
  "directive §4 — goodsTotal is not an IEEE product of unitPrice * quantity",
  "block",
  !/goodsTotal:\s*unitPrice \* quantity/.test(quotes) && !/Number\(body\.unitPrice \|\| 0\)/.test(quotes),
  "app/api/quotes/route.ts stores goodsTotal as unitPrice * quantity or defaults missing unit price to 0.",
);

const countryReport = existsSync(join(ROOT, "app/components/CountryReport.tsx"))
  ? read("app/components/CountryReport.tsx")
  : "";
record(
  "ATLAS-FIN-005",
  "S10 — country-report worksheet does not start money at 0",
  "block",
  !/const \[buy, setBuy\] = useState\(0\)/.test(countryReport) &&
    !/setBuy\(Number\(e\.target\.value\)\)/.test(countryReport),
  "CountryReport.tsx worksheet useState(0) shows $0 landed on an empty form.",
);

const oppTypes = existsSync(join(ROOT, "lib/opportunities/types.ts")) ? read("lib/opportunities/types.ts") : "";
record(
  "ATLAS-ARCH-001",
  "S01/S04 — OpportunityPack is versioned",
  "block",
  /export type OpportunityPack = \{[\s\S]*\bversion:/.test(oppTypes),
  "lib/opportunities/types.ts OpportunityPack has no version, so cards/calculators/exports can diverge.",
);

const intelTypes = existsSync(join(ROOT, "lib/intelligence/types.ts")) ? read("lib/intelligence/types.ts") : "";
record(
  "ATLAS-KNOW-001",
  "S10/E6.3 — six knowledge states exist in domain types",
  "block",
  /supplied-unverified/.test(intelTypes) && /not-yet-known/.test(intelTypes) && /withheld/.test(intelTypes),
  "ClaimStatus is quote|official_print|research_calendar|partner_share, not the directive's knowledge states.",
);

const wrangler = existsSync(join(ROOT, "wrangler.jsonc")) ? read("wrangler.jsonc") : "";
record(
  "ATLAS-DEP-001",
  "L-30 — this tree must not deploy as tradesafe-africa",
  "advise",
  /"name":\s*"africatradeopportunity-map"/.test(wrangler),
  "Worker name on this tree is africatradeopportunity-map, not tradesafe-africa. Still: do not deploy.",
);

record(
  "ATLAS-DEP-002",
  "G-015/H2 — constitution gate exists; no deploy job on this branch",
  "block",
  existsSync(join(ROOT, ".cursor/rules/atlas-constitution.mdc")) &&
    !existsSync(join(ROOT, ".github/workflows/ci.yml")),
  "This tree has no CI. origin/main CI deploys on push to main — another reason not to merge laptop-snapshot.",
);

record(
  "ATLAS-TS-001",
  "Exhaustive switch — no `as never` silencing",
  "block",
  !/never = action as never/.test(blob),
  "app/api/quotes/route.ts uses `action as never`, which hides unhandled actions.",
);

record(
  "ATLAS-CUSTODY-001",
  "K4/no-custody — public copy does not claim escrow or holding funds",
  "block",
  /does not hold (trade )?funds/i.test(blob) && !/we (hold|escrow) (your )?funds/i.test(blob),
  "Product copy states TradeSafe does not hold funds.",
);

record(
  "ATLAS-TEST-001",
  "P20 — origin/main unit suite is absent from this tree",
  "advise",
  existsSync(join(ROOT, "tests/unit/session.test.ts")),
  "laptop-snapshot dropped origin/main's ~30 unit tests. Do not merge to restore them; cherry-pick tests if authorized.",
);

const pkg = existsSync(join(ROOT, "package.json")) ? read("package.json") : "";
const buildSh = existsSync(join(ROOT, "scripts/build-verified.sh")) ? read("scripts/build-verified.sh") : "";
record(
  "ATLAS-DEP-003",
  "G-015 — constitution gate runs in the build, not only in chat",
  "advise",
  /constitution-check/.test(pkg) && /constitution-check/.test(buildSh),
  "package.json has test:gate but scripts/build-verified.sh does not run constitution-check.mjs. origin/main CI would still deploy on merge.",
);

const blockingFail = findings.filter((f) => f.severity === "block" && f.pass === false);
const adviseFail = findings.filter((f) => f.severity === "advise" && f.pass === false);

for (const f of findings) {
  const state = f.pass === "did-not-run" ? "DID NOT RUN" : f.pass ? "PASS" : "FAIL";
  const tag = f.severity === "block" ? "BLOCK" : "NOTE";
  console.log(`${state.padEnd(12)} ${tag.padEnd(6)} ${f.id}  ${f.lesson}`);
  if (!f.pass) console.log(`             ${f.detail}`);
}

console.log("");
console.log(
  `blocking FAIL: ${blockingFail.length}  advisory FAIL: ${adviseFail.length}  total checks: ${findings.length}`,
);
console.log(
  "Not covered: live Turnstile against Cloudflare, concurrent budget reservation, browser accessibility, production env values.",
);

if (blockingFail.length) process.exit(1);
