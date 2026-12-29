const test=require('node:test'),a=require('node:assert/strict'),G=require('../geometry.js');
const pts=arr=>arr.map(([x,y])=>({x,y})),refs=pts([[10,10],[110,10],[110,90]]);
const p=pts([[20,30],[40,30],[40,40],[20,40]]);
const frame={p,refs,approved:true};
test('200 px², winding independent, rejects crossed and degenerate outlines',()=>{
 a.equal(G.area(p),200); a.equal(G.area(p.slice().reverse()),200);
 a.ok(G.simple(p)); a.ok(!G.simple(pts([[0,0],[10,10],[10,2],[0,14]]))); a.ok(!G.simple(p.slice(0,2)));
});
test('a shift, rotation and 2x zoom leave the area ratio unchanged',()=>{
 const tr=({x,y})=>({x:300-2*y,y:20+2*x});
 const other={refs:refs.map(tr),p:p.map(tr),approved:true};
 a.equal(G.change([frame,other]),0); a.equal(G.change([other,frame]),0);
 a.equal(G.change([frame,{...other,p:other.p.map(q=>({...q,x:q.x*1.25}))}]),25);
});
test('unconfirmed, missing and inconsistent pairs produce no percentage',()=>{
 for(const bad of [{approved:false},{refs:[]},{refs:pts([[0,0],[20,20],[30,30]])},{refs:pts([[10,10],[110,10],[110,93]])}]){
 a.equal(G.change([frame,{...frame,...bad}]),null);
 }
 a.equal(G.change([frame,{...frame,refs:pts([[10,10],[110,10],[110,92]])}]),0);
});
