import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { OPPORTUNITY_PACK_VERSION, isCurrentOpportunityPack } from "../../lib/opportunities/types.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

test("OpportunityPack carries a version so cards, calculators and exports share one snapshot", () => {
  const src = readFileSync(join(root, "lib/opportunities/types.ts"), "utf8");
  assert.match(
    src,
    /export type OpportunityPack = \{[\s\S]*\bversion:/,
    "S01/S04: OpportunityPack has no version field today",
  );
  assert.equal(isCurrentOpportunityPack({ version: OPPORTUNITY_PACK_VERSION }), true);
  assert.equal(isCurrentOpportunityPack({ version: OPPORTUNITY_PACK_VERSION + 1 }), false);
  const assemble = readFileSync(join(root, "lib/opportunities/assemble.ts"), "utf8");
  assert.match(assemble, /version:\s*OPPORTUNITY_PACK_VERSION/);
});

test("matching completeness is defined once (no duplicate scorer in marketplace)", () => {
  const marketplace = readFileSync(join(root, "app/api/marketplace/route.ts"), "utf8");
  assert.doesNotMatch(
    marketplace,
    /listingCompleteness:10/,
    "S01: marketplace inlined a second score that always gifts +10",
  );
});

test("18-tonne tomato seed and 20-tonne default kg cannot both be unlabeled 'the shipment'", () => {
  const lanes = readFileSync(join(root, "lib/prices/lanes.ts"), "utf8");
  assert.doesNotMatch(
    lanes,
    /unit: "18-tonne truck"/,
    "D-PRICE-001: 18 t tomato vs 20 t onion/default is an unlabeled unit split",
  );
  assert.doesNotMatch(
    lanes,
    /return 20000;/,
    "parseShipmentKg must not silently assume 20 tonnes",
  );
});
