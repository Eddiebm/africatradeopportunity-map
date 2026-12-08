import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  DESK_EMPTY,
  DESK_PRIMARY_IDS,
  EMAIL_UNVERIFIED_COPY,
  deskPrimaryNav,
  reportHref,
  resolveHomeCountry,
} from "../../lib/desk-hub.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

test("resolveHomeCountry maps known homes and leaves unknown for the picker", () => {
  assert.equal(resolveHomeCountry("Ghana"), "Ghana");
  assert.equal(resolveHomeCountry("ivory coast"), "Côte d’Ivoire");
  assert.equal(resolveHomeCountry("Cote d'Ivoire"), "Côte d’Ivoire");
  assert.equal(resolveHomeCountry("United States"), null);
  assert.equal(resolveHomeCountry(""), null);
});

test("signed-in primary nav lists importer and supplier desks as separate streams", () => {
  const nav = deskPrimaryNav("Ghana");
  assert.deepEqual(
    nav.map((link) => link.id),
    [...DESK_PRIMARY_IDS],
  );
  assert.deepEqual(
    nav.map((link) => link.label),
    ["Home", "Importer", "Supplier", "Markets", "Costs", "Predictions", "Intelligence", "Account"],
  );
  assert.equal(nav.find((link) => link.id === "home")?.href, "/");
  assert.match(nav.find((link) => link.id === "import")?.href || "", /\/dashboard\/import\?from=Ghana/);
  assert.match(nav.find((link) => link.id === "supply")?.href || "", /\/dashboard\/supply\?from=Ghana/);
  assert.match(nav.find((link) => link.id === "markets")?.href || "", /\/dashboard\?from=Ghana#markets/);
  assert.match(nav.find((link) => link.id === "costs")?.href || "", /#costs/);
  assert.match(nav.find((link) => link.id === "predictions")?.href || "", /#predictions/);
  assert.match(nav.find((link) => link.id === "intelligence")?.href || "", /#intelligence/);
  assert.equal(nav.find((link) => link.id === "account")?.href, "/account");
});

test("report intent links open separate importer and supplier streams", () => {
  assert.equal(
    reportHref("Ghana", "buy", "0702 — Tomatoes"),
    "/import?from=Ghana&product=0702+%E2%80%94+Tomatoes",
  );
  assert.equal(reportHref("", "sell"), "/supply");
});

test("logged-in header is a wrapping nav, not a Menu phones miss", () => {
  const src = read("app/components/SiteHeader.tsx");
  assert.match(src, /signed-in-nav/);
  assert.match(src, /deskPrimaryNav/);
  assert.match(src, /Sign out/);
  assert.doesNotMatch(
    src,
    /user \? \(\s*<>[\s\S]*nav-menu/,
    "Signed-in destinations must not live only inside details.nav-menu",
  );
});

test("dashboard hub lists every surface and keeps unknown money unknown", () => {
  const hub = read("app/components/DeskHub.tsx");
  const stack = read("app/components/CostStack.tsx");
  const dash = read("app/dashboard/page.tsx");
  assert.match(dash, /DeskShell/);
  assert.match(hub, /id="origins"/);
  assert.match(hub, /id="markets"/);
  assert.match(hub, /groupAfricanOrigins/);
  assert.match(hub, /id="costs"/);
  assert.match(hub, /id="predictions"/);
  assert.match(hub, /id="intelligence"/);
  assert.match(hub, /EMAIL_UNVERIFIED_COPY/);
  assert.match(hub, /OurPrediction/);
  assert.match(hub, /CostStack/);
  assert.match(hub, /costOffersForSelection/);
  assert.match(hub, /collectPhysicalPlaces/);
  assert.match(stack, /estimateScenarioEconomics/);
  assert.match(stack, /placeholder="Unknown"/);
  assert.match(stack, /Scenario, not a quote, not TradeSafe profit/);
  assert.doesNotMatch(hub, /useState\(0\)/);
  assert.doesNotMatch(hub, /KYC complete/i);
  assert.match(hub, /not a completed KYC check/i);
  assert.doesNotMatch(hub, /escrow agent/i);
  assert.match(hub, /does not hold trade funds/i);
  assert.match(hub, /TimesFM is off/);
  assert.match(hub, /\/marketplace/);
  assert.match(hub, /\/opportunities/);
  assert.match(hub, /\/account/);
  assert.match(hub, /SIGNED-IN IMPORTER DESK/);
  assert.match(hub, /SIGNED-IN SUPPLIER DESK/);
  assert.match(hub, /deskStreamHref\("import"/);
  assert.match(hub, /deskStreamHref\("supply"/);
});

test("account page is honest about unverified email and is not fake KYC", () => {
  const src = read("app/account/page.tsx");
  assert.match(src, /EMAIL_UNVERIFIED_COPY/);
  assert.match(src, /Unverified/);
  assert.match(src, /not a completed KYC check/i);
  assert.match(src, /does not hold trade funds/i);
  assert.doesNotMatch(src, /email verified/i);
  assert.doesNotMatch(src, /KYC complete/i);
});

test("unverified and empty copy stay empty, not invented counterparties", () => {
  assert.match(EMAIL_UNVERIFIED_COPY, /not verified/i);
  assert.match(EMAIL_UNVERIFIED_COPY, /not a completed KYC/i);
  assert.match(DESK_EMPTY.markets, /will not invent a market/i);
  assert.match(DESK_EMPTY.costs, /not \$0/);
  assert.match(DESK_EMPTY.predictions, /not TimesFM/);
  assert.match(DESK_EMPTY.deals, /does not hold trade funds/i);
  assert.doesNotMatch(DESK_EMPTY.quotes, /live buyers/i);
});
