const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../analysis.js');
const start = '2026-03-07', end = '2026-03-09';
test('Date-only intervals reject invalid dates, work across leap days and ignore DST', () => {
  assert.equal(A.interval(start,end),2);
  assert.equal(A.interval('2024-02-28','2024-03-01'),2);
  for (const bad of ['2025-02-29','2025-04-31','','0000-01-01','2026-01','abc',false])
    assert.equal(A.interval(bad,end),null);
});
test('Daily equivalents compound back to actual increases and declines', () => {
  for(const change of [0,-19,21,44,125,0.002]) {
    const r=A.daily(change,2);
    assert.ok(Math.abs(100*((1+r/100)**2-1)-change)<1e-9);
  }
  assert.ok(Math.abs(A.daily(21,2)-10)<1e-8);
});
test('Incomplete measurements, missing or reversed dates cannot issue an assessment', () => {
  for (const [change,a,b] of [[null,start,end],[7,start,start],[0,end,start],[5,'',end],[NaN,start,end],[-100,start,end]]) {
    const result=A.compare(change,a,b,{low:0,high:10},null);
    assert.equal(result.rate,null); assert.equal(result.band,null);assert.equal(A.carry(change,a,b),null);
  }
});
test('The target is the signed total over this interval and bounds are inclusive', () => {
  for (const [change,band] of [[-6,'Below'],[-5,'Within'],[5,'Within'],[5.000000000001,'Within'],[6,'Above']])
    assert.equal(A.compare(change,start,end,A.range(-5,5)).band,band);
  assert.equal(A.compare(0,start,end,A.range(0,0)).band,'Within');
  assert.equal(A.compare(21,start,end).band,null);
  for(const [a,b] of [[-101,0],[4,3],[null,1],[0,Infinity],['',3]]) assert.throws(()=>A.range(a,b));
});
test('Only a consecutive, dated comparison supplies a previous pace', () => {
  const prior=A.carry(10,'2026-03-06',start);
  const result=A.compare(21,start,end,null,prior);
  assert.ok(Math.abs(result.rate-result.previous)<1e-8);
  assert.equal(A.compare(21,'2026-03-08',end,null,prior).previous,null);
  assert.equal(A.compare(null,start,end,null,prior).previous,null);
});
