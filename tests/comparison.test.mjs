import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { convertQuantity } from "../app/parse-number.mjs";
const data = JSON.parse(await readFile(new URL("../app/comparison-cases.json", import.meta.url), "utf8"));
const near = (a,b) => assert.ok(Math.abs(a-b) <= 1e-10*Math.max(1,Math.abs(b)), a+" != "+b);
test("comparison cases have unique IDs, finite positive factors and scoped references", () => {
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.cases.length, 4);
  assert.equal(new Set(data.cases.map(c=>c.id)).size,4);
  for (const source of Object.values(data.sources)) assert.equal(new URL(source.url).protocol,"https:");
  for (const c of data.cases) {
    assert.ok(c.note && c.symbol && c.rows.length>=2);
    for(const row of c.rows) {
      assert.ok(row.scope && row.relation && Number.isFinite(row.factor) && row.factor>0);
      assert.ok(row.source===null || data.sources[row.source]);
      near(convertQuantity(2,row.factor,1),2*row.factor);
    }
  }
});
test("source-specific dry ratios and volumes remain distinct", () => {
  const cases=Object.fromEntries(data.cases.map(c=>[c.id,c.rows.map(r=>r.factor)]));
  assert.deepEqual(cases.dry,[48*3,48*3,48*4]);
  near(cases["dry-volume"][0],52.416);
  near(cases["dry-volume"][1],2387.376*0.0254**3*1000);
  near(cases["dry-volume"][2],51.84);
  assert.deepEqual(cases.foot,[0.296,0.327]);
  near(cases.talent[0],26.16);
  near(cases.talent[1],25.992);
});
