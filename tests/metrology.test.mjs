import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { convertQuantity } from "../app/parse-number.mjs";

// Numeric reference model: historical anchors are conventions, not certified values.
const modern = {
  "mm": 0.001,
  "cm": 0.01,
  "m": 1,
  "km": 1000,
  "inch": 0.0254,
  "foot": 0.3048,
  "yard": 0.9144000000000001,
  "mile": 1609.344,
  "cm2": 0.0001,
  "m2": 1,
  "stremma": 1000,
  "hectare": 10000,
  "km2": 1000000,
  "sqft": 0.09290304,
  "sqyard": 0.83612736,
  "acre": 4046.8564224,
  "mg": 0.001,
  "g": 1,
  "kg": 1000,
  "tonne": 1000000,
  "ounce": 28.349523125,
  "pound": 453.59237,
  "ml": 0.001,
  "l": 1,
  "m3": 1000,
  "tsp-us": 0.00492892159375,
  "cup-us": 0.2365882365,
  "pint-us": 0.473176473,
  "gallon-us": 3.785411784,
  "pint-imperial": 0.56826125,
  "gallon-imperial": 4.54609
};
const historical = {
  "daktylos-attic": 0.0185,
  "palaiste-attic": 0.074,
  "pous-attic": 0.296,
  "pous-long": 0.327,
  "pechys-attic": 0.44399999999999995,
  "orgyia-attic": 1.7759999999999998,
  "plethron-linear": 29.599999999999998,
  "stadion-attic": 177.6,
  "pes-roman": 0.296,
  "passus-roman": 1.48,
  "mille-roman": 1480,
  "pous-square": 0.08761599999999999,
  "akaina-square": 8.7616,
  "plethron-square": 876.1599999999999,
  "obol-attic": 0.7266666666666667,
  "drachma-attic": 4.36,
  "mina-attic": 436.00000000000006,
  "mina-solonian": 457.8,
  "mina-commercial": 601.6800000000001,
  "talent-attic": 26160.000000000004,
  "obol-aeginetan": 1.0333333333333334,
  "drachma-aeginetan": 6.2,
  "stater-aeginetan": 12.4,
  "uncia-roman": 27.287499999999998,
  "libra-roman": 327.45,
  "kochliarion-attic": 0.00455,
  "kyathos-attic": 0.045500000000000006,
  "oxybaphon-attic": 0.06825,
  "kotyle-attic": 0.273,
  "xestes-attic": 0.546,
  "chous-attic": 3.2760000000000002,
  "metretes-attic": 39.312000000000005,
  "choinix-attic": 1.092,
  "hemiekton-attic": 4.368,
  "hekteus-attic": 8.736,
  "medimnos-attic": 52.416000000000004,
  "cyathus-roman": 0.045500000000000006,
  "hemina-roman": 0.273,
  "sextarius-roman": 0.546,
  "congius-roman": 3.2760000000000002,
  "amphora-roman": 26.208000000000002,
  "modius-roman": 8.736,
  "ligne-fr": 1/443.296,
  "pouce-fr": 12/443.296,
  "pied-fr": 144/443.296,
  "toise-fr": 864/443.296,
  "piede-veneto": 1738.674/5000,
  "passo-veneto": 1738.674/1000,
  "cavezzo-veneto": 1738.674*6/5000,
  "miglio-veneto": 1738.674,
  "mimar-arsini": .758,
  "kadem-ottoman": .379,
  "parmak-ottoman": .03159,
  "cuhaci-arsini": .68,
  "rub-ottoman": .085,
  "pous-byzantine": .3123,
  "pous-gortyn-mavropapa": .294,
  "pous-gortyn-baptistery": .315,
  "actus-roman": 120*.296,
  "actus-quadratus": 14400*.296**2,
  "iugerum-roman": 28800*.296**2,
  "okka-sphakia": 1280,
  "mouzouri-sphakia": 18.44,
  "mistaton-oil-sphakia": 12
};
const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const literal = page.match(/const categories: Category\[\] = (\[[\s\S]*?\n\]);\s*const numberFormatter/);
assert.ok(literal, "catalog literal must exist");
const categories = runInNewContext("(" + literal[1] + ")", Object.create(null), { timeout: 1000, contextCodeGeneration: { strings: false, wasm: false } });
const near = (a,b) => assert.ok(Number.isFinite(a) && Math.abs(a-b) <= 1e-12*Math.max(Math.abs(a),Math.abs(b)), a+" != "+b);
test("all 95 catalog identifiers, kinds and factors match the reference model", () => {
  const seen = new Set();
  for (const cat of categories) {
    for (const u of cat.units) {
      assert.ok(!seen.has(u.id), u.id);
      seen.add(u.id);
      assert.ok(u.kind === "modern" || u.kind === "historical");
      const expected = (u.kind === "modern" ? modern : historical)[u.id];
      assert.ok(expected > 0, u.id);
      near(u.toBase, expected);
    }
    const ids = new Set(cat.units.map(u=>u.id));
    for (const id of cat.defaults) assert.ok(ids.has(id));
    for (const example of cat.examples) assert.ok(ids.has(example.from) && ids.has(example.to));
  }
  assert.equal(seen.size, 95);
});
test("all 2573 same-dimension ordered pairs round trip", () => {
  let count=0;
  for (const cat of categories) for (const a of cat.units) for (const b of cat.units) {
    const forward=convertQuantity(1,a.toBase,b.toBase);
    assert.ok(forward>0);
    near(convertQuantity(forward,b.toBase,a.toBase),1);
    count++;
  }
  assert.equal(count,2573);
});
