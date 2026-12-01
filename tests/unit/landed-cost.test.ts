import assert from "node:assert/strict";
import test from "node:test";
import {
  estimateWorksheetEconomics,
  moneyLabel,
  parseWorksheetField,
} from "../../lib/landed-cost.ts";
import { toMinorUnits } from "../../lib/money.ts";

test("moneyLabel prints Unknown for missing amounts, never $0", () => {
  assert.equal(moneyLabel(null), "Unknown");
  assert.equal(moneyLabel(0), "$0");
  assert.equal(moneyLabel(11600), "$11,600");
});

test("worksheet cents land in integer minor units", () => {
  const result = estimateWorksheetEconomics({
    buy: 100.1,
    sell: 120,
    freight: 10.2,
    border: 0,
    loss: 0,
    finance: 0.05,
  });
  assert.equal(result.decision, "ARITHMETIC");
  assert.equal(result.landed, 110.35);
  assert.equal(result.implied, 9.65);
  assert.equal(toMinorUnits(result.landed ?? 0), 11035);
  assert.equal(toMinorUnits(result.implied ?? 0), 965);
});

test("one typed line still HOLDs profit", () => {
  const partial = estimateWorksheetEconomics({
    buy: parseWorksheetField("10000"),
    sell: parseWorksheetField(""),
    freight: parseWorksheetField(""),
    border: parseWorksheetField(""),
    loss: parseWorksheetField(""),
    finance: parseWorksheetField(""),
  });
  assert.equal(partial.landed, null);
  assert.equal(partial.implied, null);
  assert.equal(partial.decision, "HOLD");
  assert.equal(moneyLabel(partial.implied), "Unknown");
});
