import assert from "node:assert/strict";
import test from "node:test";
import {
  estimateScenarioEconomics,
  moneyLabel,
  parseWorksheetField,
  scheduleTaxHint,
} from "../../lib/landed-cost.ts";
import { localCurrencyForCountry, toMinorUnits } from "../../lib/money.ts";

test("Ghana default local currency is GHS and Kenya follows the selected country", () => {
  assert.equal(localCurrencyForCountry("Ghana"), "GHS");
  assert.equal(localCurrencyForCountry("Kenya"), "KES");
  assert.equal(localCurrencyForCountry("Atlantis"), null);
});

test("empty scenario HOLDs — unknown is not $0 and not 2106/12%", () => {
  const empty = estimateScenarioEconomics({
    kg: parseWorksheetField(""),
    purchase: parseWorksheetField(""),
    freight: parseWorksheetField(""),
    tax: parseWorksheetField(""),
    sell: parseWorksheetField(""),
    spoilage: parseWorksheetField(""),
  });
  assert.equal(empty.landed, null);
  assert.equal(empty.surplus, null);
  assert.equal(empty.breakEven, null);
  assert.equal(empty.decision, "HOLD");
  assert.equal(empty.label, "scenario");
  assert.equal(moneyLabel(empty.landed, "GHS"), "Unknown");
  assert.doesNotMatch(JSON.stringify(empty), /2106/);
});

test("typed GHS scenario uses integer minor units for landed, surplus, break-even", () => {
  const result = estimateScenarioEconomics({
    kg: 20,
    purchase: 100.1,
    freight: 10.2,
    tax: 0,
    sell: 130,
    spoilage: 0,
  });
  assert.equal(result.decision, "SCENARIO");
  assert.equal(result.label, "scenario");
  assert.equal(result.landed, 110.3);
  assert.equal(result.surplus, 19.7);
  assert.equal(result.breakEven, 110.3);
  assert.equal(toMinorUnits(result.landed ?? 0), 11030);
  assert.equal(moneyLabel(result.landed, "GHS"), "GHS 110.3");
});

test("CET/VAT percents hint tax but do not auto-fill when freight is missing", () => {
  const noFreight = scheduleTaxHint({ purchase: 1000, freight: null, cetPct: 10, vatPct: 15 });
  assert.equal(noFreight.duty, 100);
  assert.equal(noFreight.vat, null);
  assert.equal(noFreight.tax, null);
  const complete = scheduleTaxHint({ purchase: 1000, freight: 200, cetPct: 10, vatPct: 15 });
  assert.equal(complete.duty, 100);
  assert.equal(complete.vat, 195);
  assert.equal(complete.tax, 295);
});
