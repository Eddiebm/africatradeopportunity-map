import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { KNOWLEDGE_STATES, knowledgeFromClaim, knowledgeForValue } from "../../lib/intelligence/types.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

test("domain types include the six knowledge states from the directive", () => {
  const src = readFileSync(join(root, "lib/intelligence/types.ts"), "utf8");
  for (const state of [
    "confirmed",
    "supplied-unverified",
    "missing",
    "not-yet-known",
    "not-applicable",
    "withheld",
  ]) {
    assert.match(src, new RegExp(state), `S10: ${state} is not a typed knowledge state`);
  }
  assert.deepEqual([...KNOWLEDGE_STATES], [
    "confirmed",
    "supplied-unverified",
    "missing",
    "not-yet-known",
    "not-applicable",
    "withheld",
  ]);
  assert.equal(knowledgeFromClaim("quote"), "confirmed");
  assert.equal(knowledgeFromClaim("research_calendar"), "supplied-unverified");
  assert.equal(knowledgeForValue(""), "missing");
  assert.equal(knowledgeForValue(null), "not-yet-known");
});

test("country-report worksheet does not start unknown money at 0", () => {
  const src = readFileSync(join(root, "app/components/CountryReport.tsx"), "utf8");
  assert.doesNotMatch(
    src,
    /const \[buy, setBuy\] = useState\(0\)/,
    "D-COST-002: empty fields must not render a $0 landed cost",
  );
  assert.doesNotMatch(src, /useState\(0\)/, "D-COST-002: no worksheet line starts at 0");
  assert.match(src, /useState\(""\)/, "D-COST-002: worksheet fields start empty");
  assert.match(src, /estimateWorksheetEconomics/, "D-COST-002: worksheet uses shared unknown-exclusion arithmetic");
});
