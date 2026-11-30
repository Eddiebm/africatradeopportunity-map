import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

/** Required completeness: points only for fields that exist. */
function listingCompleteness(row: {
  product: string;
  origin: string;
  destination: string;
  volume: string;
  hsCode: string;
}): number {
  let points = 0;
  if (row.product.trim()) points += 4;
  if (row.origin.trim() && row.destination.trim() && row.origin !== row.destination) points += 3;
  if (row.volume.trim()) points += 2;
  if (row.hsCode.trim()) points += 1;
  return points;
}

test("required completeness formula is zero for an empty listing", () => {
  assert.equal(
    listingCompleteness({ product: "", origin: "", destination: "", volume: "", hsCode: "" }),
    0,
  );
});

test("production matching source must not award a constant +10 completeness", () => {
  const matching = readFileSync(join(root, "lib/matching.ts"), "utf8");
  const marketplace = readFileSync(join(root, "app/api/marketplace/route.ts"), "utf8");
  assert.doesNotMatch(
    matching,
    /listingCompleteness:\s*10/,
    "lib/matching.ts currently adds +10 to every pair regardless of empty fields (P11/P15)",
  );
  assert.doesNotMatch(
    matching,
    /verified \+ 10/,
    "lib/matching.ts total includes a free +10",
  );
  assert.doesNotMatch(
    marketplace,
    /listingCompleteness:10/,
    "app/api/marketplace/route.ts duplicates the free +10",
  );
});
