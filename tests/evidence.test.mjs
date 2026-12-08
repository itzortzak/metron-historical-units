import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
const evidence = JSON.parse(await readFile(new URL("../app/unit-evidence.json", import.meta.url), "utf8"));
const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const literal = page.match(/const categories: Category\[\] = (\[[\s\S]*?\n\]);\s*const numberFormatter/);
assert.ok(literal);
const units = runInNewContext("(" + literal[1] + ")", Object.create(null), { timeout: 1000, contextCodeGeneration: { strings: false, wasm: false } }).flatMap(c => c.units);
test("each catalog unit has exactly one evidence dossier and valid source links", () => {
  assert.equal(evidence.schemaVersion, 1);
  assert.equal(Object.keys(evidence.records).length, units.length);
  assert.equal(units.length, 95);
  for (const [id, source] of Object.entries(evidence.sources)) {
    assert.ok(source.label.trim(), id);
    assert.equal(new URL(source.url).protocol, "https:");
  }
  for (const unit of units) {
    const record = evidence.records[unit.id];
    assert.ok(record, unit.id);
    for (const key of ["region", "period", "use", "scope"]) assert.ok(record[key]?.trim(), unit.id + " " + key);
    assert.ok(["defined","partial","pending"].includes(record.status), unit.id);
    assert.equal(record.status === "defined", unit.kind === "modern", unit.id);
    if (record.status !== "pending") assert.ok(record.refs.length, unit.id);
    for (const ref of record.refs) {
      assert.ok(evidence.sources[ref.source], unit.id);
      assert.ok(ref.scope.trim(), unit.id);
    }
    for (const alt of record.alternatives) {
      assert.ok(evidence.sources[alt.source] && alt.label.trim(), unit.id);
      if ("value" in alt) assert.ok(Number.isFinite(alt.value) && alt.value > 0);
      else assert.ok(Number.isFinite(alt.min) && Number.isFinite(alt.max) && alt.min > 0 && alt.min <= alt.max);
    }
  }
});
