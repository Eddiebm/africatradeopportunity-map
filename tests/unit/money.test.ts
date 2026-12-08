import assert from "node:assert/strict";
import test from "node:test";
import { goodsTotalFromQuote, localCurrencyForCountry, parseMoneyMajor, parsePositiveQuantity, toMinorUnits } from "../../lib/money.ts";

test("blank money and quantity stay unknown, not 0", () => {
  assert.equal(parseMoneyMajor(""), null);
  assert.equal(parseMoneyMajor(undefined), null);
  assert.equal(parseMoneyMajor("  "), null);
  assert.equal(parsePositiveQuantity(""), null);
  assert.equal(parsePositiveQuantity(0), null);
  assert.equal(goodsTotalFromQuote(undefined, undefined).status, "unknown");
});

test("known quote total is integer minor units, not an IEEE product", () => {
  const total = goodsTotalFromQuote("19.99", "3");
  assert.equal(total.status, "known");
  if (total.status !== "known") return;
  assert.equal(toMinorUnits(19.99), 1999);
  assert.equal(total.minor, 5997);
  assert.equal(total.major, 59.97);
});

test("local currency labels Ghana GHS without inventing an FX rate", () => {
  assert.equal(localCurrencyForCountry("Ghana"), "GHS");
  assert.equal(localCurrencyForCountry("Kenya"), "KES");
});
