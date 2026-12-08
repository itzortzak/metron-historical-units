import assert from "node:assert/strict";
import test from "node:test";
import { parseLocalizedNumber, convertQuantity, normalizeSearch } from "../app/parse-number.mjs";

const inputs = [
  ["1.000", 1000], ["1.234,56", 1234.56], ["1,234.56", 1234.56],
  ["0.001", 0.001], ["− 2,5", -2.5], ["1.23.4", null],
  ["0x10", null], ["1 2", null], ["12.34,56", null], ["1,23.45", null],
  ["1 234,56", 1234.56], ["1\u202f234.56", 1234.56], ["1,234", 1.234],
  ["1,234,567", 1234567], ["1,25e-8", 1.25e-8], ["1.234e3", 1234],
  ["1e309", null], ["1e-999", null], ["0", 0], [".5", 0.5], [",5", 0.5],
  ["", null], ["1 000 000", 1000000], ["1,2,3", null],
  ["1.000.000", 1000000], ["1 234.567", 1234.567]
];
for (const [input, expected] of inputs) {
  test("parse " + JSON.stringify(input), () => assert.equal(parseLocalizedNumber(input), expected));
}

test("conversion guards and representative relationships", () => {
  assert.equal(convertQuantity(1, 1000, 1), 1000);
  assert.equal(convertQuantity(1, 0.296 * 600, 1), 177.6);
  assert.ok(Math.abs(convertQuantity(1, 4.36 * 6000, 1000) - 26.16) < 1e-10);
  assert.equal(convertQuantity(1e308, 1000, 1), null);
  assert.equal(convertQuantity(Number.MIN_VALUE, 0.001, 1), null);
  assert.equal(convertQuantity(1e308, 1000, 1000), 1e308);
  assert.equal(convertQuantity(null, 1, 1), null);
  assert.equal(convertQuantity(1, 1, 0), null);
  assert.equal(convertQuantity(0, 1000, 1), 0);
});

test("Greek search ignores case, accents, breathings and final sigma", () => {
  assert.equal(normalizeSearch("Πῆχυς"), normalizeSearch("ΠΗΧΥΣ"));
  assert.equal(normalizeSearch("Ὀβολός"), normalizeSearch("οβολος"));
  assert.equal(normalizeSearch("Στάδιον"), normalizeSearch("σταδιον"));
});
