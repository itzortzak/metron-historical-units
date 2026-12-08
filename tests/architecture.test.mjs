import test from "node:test";
import assert from "node:assert/strict";
import { analyseDimension, analyseSeries } from "../app/architecture-metrology.mjs";

const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-10, a+" != "+b);
test("exact modular dimensions and zero tolerance", () => {
  const result = analyseDimension(29.6,.296,1,0);
  assert.equal(result.nearest,100);
  near(result.absoluteM,0);
  assert.equal(result.compatible,true);
});
test("nearest positive fractional multiple and signed residual", () => {
  const result = analyseDimension(1.11,.296,4,.001);
  assert.equal(result.nearest,3.75);
  near(result.reconstructedM,1.11);
  near(result.signedM,0);
  const larger = analyseDimension(.31,.296,1,.01);
  near(larger.signedM,.014);
  assert.equal(larger.compatible,false);
  const smaller = analyseDimension(.29,.296,1,.01);
  near(smaller.signedM,-.006);
  assert.equal(smaller.compatible,true);
  assert.equal(analyseDimension(.01,.296,1,0).nearest,1);
});
test("series statistics retain equal weights and absolute residuals", () => {
  const result = analyseSeries([.31,.29],.296,1,.01);
  assert.equal(result.compatibleCount,1);
  near(result.maxAbsoluteM,.014);
  near(result.rmsM,Math.sqrt((.014**2+.006**2)/2));
  near(result.dimensions[0].relativePercent,.014/.31*100);
});
test("invalid inputs, numerical bounds and series limits", () => {
  for (const [l,f,s,t] of [[0,.296,1,.01],[-1,.296,1,.01],[1,0,1,.01],[1,.296,3,.01],[1,.296,1,-1],[Infinity,.296,1,0],[1e100,.296,16,0]]) assert.equal(analyseDimension(l,f,s,t),null);
  assert.equal(analyseSeries([],.296,1,0),null);
  assert.equal(analyseSeries(Array(101).fill(1),.296,1,0),null);
  assert.equal(analyseSeries([1,0],.296,1,0),null);
});
