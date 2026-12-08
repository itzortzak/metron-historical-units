import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { csvCell,toCsv,toJson } from "../app/research-export.mjs";
const en=JSON.parse(await readFile(new URL("../app/english-labels.json",import.meta.url),"utf8"));
const evidence=JSON.parse(await readFile(new URL("../app/unit-evidence.json",import.meta.url),"utf8"));
test("English labels cover all 95 unit IDs",()=>{
  assert.deepEqual(Object.keys(en.units).sort(),Object.keys(evidence.records).sort());
  assert.equal(Object.keys(en.units).length,95);
  for(const name of Object.values(en.units))assert.ok(name.trim());
});
test("CSV handles Unicode, embedded quotes, line breaks, numerical fields and formula protection",()=>{
  assert.equal(csvCell('Πούς "A"'),'"Πούς ""A"""');
  assert.equal(csvCell(-0.296),"-0.296");
  assert.equal(csvCell("=1+1"),'"\'=1+1"');
  assert.equal(csvCell("  @SUM(A1)"),'"\'  @SUM(A1)"');
  assert.equal(csvCell("first\nsecond"),'"first\nsecond"');
  assert.equal(csvCell(null),"");
  assert.throws(()=>csvCell(Infinity));
  assert.equal(toCsv(["id","factor"],[{id:"ποῦς",factor:.296}]),'\uFEFF"id","factor"\r\n"ποῦς",0.296\r\n');
});
test("JSON preserves nested provenance and unrounded values",()=>{
 const data={id:"pous-attic",value:0.296/16,refs:[{scope:"conventional estimate",url:"https://example.org"}]};
 const out=JSON.parse(toJson("catalog",data));
 assert.equal(out.schema_version,1);assert.equal(out.kind,"catalog");assert.deepEqual(out.data,data);
 assert.ok(Number.isFinite(Date.parse(out.generated_at)));
});

import { runInNewContext } from "node:vm";
test("English scholarly translations cover catalogue, evidence and comparison text",async()=>{
 const tr=JSON.parse(await readFile(new URL("../app/english-scholarship.json",import.meta.url),"utf8"));
 const source=await readFile(new URL("../app/page.tsx",import.meta.url),"utf8");
 const literal=source.match(/const categories: Category\[\] = (\[[\s\S]*?\n\]);\s*const numberFormatter/);
 assert.ok(literal);
 const cats=runInNewContext("("+literal[1]+")",Object.create(null),{timeout:1000,contextCodeGeneration:{strings:false,wasm:false}});
 const cases=JSON.parse(await readFile(new URL("../app/comparison-cases.json",import.meta.url),"utf8"));
 const fields=[...cats.flatMap(c=>c.units.flatMap(u=>[u.note,u.relation].filter(Boolean))),...Object.values(evidence.records).flatMap(r=>[r.region,r.period,r.use,r.scope,...r.refs.map(x=>x.scope),...r.alternatives.map(x=>x.label)]),...cases.cases.flatMap(c=>[c.note,c.symbol,...c.rows.flatMap(r=>[r.relation,r.scope])])];
 for(const field of fields)assert.ok(tr[field]?.trim(),"Missing translation: "+field);
});
