import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { briefsFor } from "../../lib/intelligence/sourced.ts";
import {
  streamEmptyCopy,
  streamHeading,
  streamHref,
  streamLead,
  streamPath,
  streamRoleHeading,
  streamFromWant,
  wantFromStream,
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

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

test("importer and supplier streams are separate routes keyed by country X as from", () => {
  assert.equal(streamPath("import"), "/import");
  assert.equal(streamPath("supply"), "/supply");
  assert.equal(
    streamHref("import", "Ghana", "0702 — Tomatoes"),
    "/import?from=Ghana&product=0702+%E2%80%94+Tomatoes",
  );
  assert.equal(
    streamHref("supply", "Ghana", "0702 — Tomatoes"),
    "/supply?from=Ghana&product=0702+%E2%80%94+Tomatoes",
  );
  assert.equal(streamFromWant("buy"), "import");
  assert.equal(streamFromWant("sell"), "supply");
  assert.equal(wantFromStream("import"), "buy");
  assert.equal(wantFromStream("supply"), "sell");
});

test("importer heading does not use supplier copy and vice versa", () => {
  const importer = streamHeading("import", "Ghana", "0702 — Tomatoes");
  const supplier = streamHeading("supply", "Ghana", "0702 — Tomatoes");
  assert.equal(importer, "You come here to learn what Ghana imports from where in Africa");
  assert.equal(supplier, "I am a supplier from Ghana");
  assert.notEqual(importer, supplier);
  assert.doesNotMatch(importer, /I am a supplier/i);
  assert.doesNotMatch(supplier, /I am an importer/i);
  assert.equal(streamLead("Ghana"), importer);
  assert.equal(
    streamLead("Kenya"),
    "You come here to learn what Kenya imports from where in Africa",
  );
  assert.notEqual(streamLead("Kenya"), streamLead("Ghana"));
  assert.equal(streamRoleHeading("import", "Ghana"), "What Ghana imports from Africa");
  assert.equal(streamRoleHeading("supply", "Ghana"), supplier);
});

test("Ghana tomatoes importer stream is inbound origins, not the supplier heading", () => {
  const buy = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "0702 — Tomatoes"),
  );
  const sell = briefsFor("Ghana").filter(
    (card) => card.stance === "sell" && cardMatchesCommodity(card, "0702 — Tomatoes"),
  );
  assert.ok(buy.length > 0, "Ghana tomato importer stream has sourced origins");
  assert.notDeepEqual(
    buy.map((card) => card.id),
    sell.map((card) => card.id),
  );
  assert.doesNotMatch(streamHeading("import", "Ghana", "0702 — Tomatoes"), /supplier/i);
  assert.doesNotMatch(streamHeading("supply", "Ghana", "0702 — Tomatoes"), /importer/i);
});

test("unsourced Ghana rice stays empty on both streams", () => {
  const rice = briefsFor("Ghana").filter(
    (card) => (card.stance === "buy" || card.stance === "sell") && cardMatchesCommodity(card, "1006 — Rice"),
  );
  assert.equal(rice.length, 0);
  const importerEmpty = streamEmptyCopy("import", "Ghana", "1006 — Rice");
  const supplierEmpty = streamEmptyCopy("supply", "Ghana", "1006 — Rice");
  assert.match(importerEmpty.title, /No sourced African origins of Rice into Ghana/);
  assert.match(supplierEmpty.title, /No sourced offtake for Rice from Ghana/);
  assert.match(importerEmpty.body, /We do not have which African countries send Rice into Ghana/);
  assert.doesNotMatch(importerEmpty.body, /invent a supplier/i);
  assert.match(supplierEmpty.body, /will not invent a buyer/i);
});

test("home sends each CTA to its own stream, not a tabbed report", () => {
  const home = read("app/page.tsx");
  const report = read("app/components/CountryReport.tsx");
  const importerPage = read("app/import/page.tsx");
  const supplierPage = read("app/supply/page.tsx");
  assert.match(home, /streamHref\("import"/);
  assert.match(home, /streamHref\("supply"/);
  assert.match(home, /streamLead\(/);
  assert.match(home, /streamRoleHeading\("import"/);
  assert.match(home, /streamRoleHeading\("supply"/);
  assert.doesNotMatch(home, /I am an importer from/);
  assert.doesNotMatch(home, /want=buy|want=sell/);
  assert.doesNotMatch(home, /\/report\?/);
  assert.doesNotMatch(report, /intent-tabs/);
  assert.doesNotMatch(report, /Find suppliers/);
  assert.match(report, /origin-list/);
  assert.match(report, /groupAfricanOrigins/);
  assert.match(importerPage, /stream="import"/);
  assert.doesNotMatch(importerPage, /stream="supply"/);
  assert.match(supplierPage, /stream="supply"/);
  assert.doesNotMatch(supplierPage, /stream="import"/);
});
