import assert from "node:assert/strict";
import test from "node:test";
import {
  africanOriginsFromCards,
  groupAfricanOrigins,
} from "../../lib/intelligence/origins.ts";
import { briefsFor } from "../../lib/intelligence/sourced.ts";
import {
  streamEmptyCopy,
  streamHeading,
  streamLead,
  streamRoleHeading,
} from "../../lib/trade-streams.ts";

function cardMatchesCommodity(card: { product: string; hsCode: string }, selected: string): boolean {
  if (!selected) return true;
  const display = selected.includes(" — ") ? selected.split(" — ")[1] : selected;
  if (card.product === selected || card.product === display) return true;
  if (card.product.toLowerCase() === display.toLowerCase()) return true;
  const hs = selected.match(/^\d{2,6}/)?.[0];
  if (!hs) return false;
  return card.hsCode === hs || card.hsCode.startsWith(hs) || hs.startsWith(card.hsCode);
}

test("Ghana tomatoes list Burkina Faso as the African origin and do not invent extras", () => {
  const tomatoes = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "0702 — Tomatoes"),
  );
  assert.ok(tomatoes.length > 0, "Ghana tomatoes must stay a sourced inbound corridor");
  const origins = africanOriginsFromCards(tomatoes, "Ghana");
  assert.deepEqual(origins, ["Burkina Faso"]);
  assert.ok(!origins.includes("Ghana"), "destination is not an origin");
  assert.ok(!origins.includes("Thailand"));
  assert.ok(!origins.includes("India"));
  const grouped = groupAfricanOrigins(tomatoes, "Ghana");
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0]?.origin, "Burkina Faso");
  assert.ok(grouped[0]?.products.includes("Tomatoes"));
});

test("unsourced Ghana rice has no invented African origin", () => {
  const rice = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "1006 — Rice"),
  );
  assert.equal(rice.length, 0);
  assert.deepEqual(africanOriginsFromCards(rice, "Ghana"), []);
  const empty = streamEmptyCopy("import", "Ghana", "1006 — Rice");
  assert.match(empty.title, /No sourced African origins of Rice into Ghana/);
  assert.match(empty.body, /We do not have which African countries send Rice into Ghana/);
  assert.doesNotMatch(empty.body, /invent a supplier/i);
});

test("importer lead is origins into X, supplier copy stays a distinct stream", () => {
  assert.equal(
    streamLead("Ghana"),
    "You come here to learn what Ghana imports from where in Africa",
  );
  assert.equal(streamHeading("import", "Ghana"), streamLead("Ghana"));
  assert.equal(streamRoleHeading("import", "Ghana"), "What Ghana imports from Africa");
  assert.equal(streamRoleHeading("supply", "Ghana"), "I am a supplier from Ghana");
  assert.doesNotMatch(streamHeading("import", "Ghana"), /I am a supplier/i);
  assert.doesNotMatch(streamHeading("supply", "Ghana"), /imports from where in Africa/i);
});
