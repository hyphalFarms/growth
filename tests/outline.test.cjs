const test = require('node:test');
const assert = require('node:assert/strict');
const { suggestOutline } = require('../outline.js');

function run(mask, x, y, fg = 20, bg = 225) {
  const w = 96, h = 72, pixels = new Uint8ClampedArray(4*w*h);
  for (let i=0; i<w*h; i++) {
    pixels.fill(mask(i%w, Math.floor(i/w)) ? fg : bg, 4*i, 4*i+3);
    pixels[4*i+3] = 255;
  }
  return suggestOutline(pixels,w,h,x,y);
}
function area(points) {
  return points.reduce((a, p, i) => {
    const q = points[(i+1)%points.length];
    return a + p.x*q.y - q.x*p.y;
  }, 0) / 2;
}
const rect = (x, y) => 11<=x && x<61 && 5<=y && y<35;
test('rectangle has exact pixel-edge corners for either polarity', () => {
  for (const [fg,bg] of [[20,225],[225,20]]) {
    const out = run(rect, 20, 16, fg, bg);
    assert.deepEqual(out.points,[{x:11,y:5},{x:61,y:5},{x:61,y:35},{x:11,y:35}]);
    assert.equal(area(out.points),1500);
    assert.equal(out.warning,'');
  }
});
test('only the tapped component is traced', () => {
  const pair = (x,y) => rect(x,y) || (x>=66 && x<86 && y>=5 && y<25);
  assert.equal(area(run(pair,80,15).points),400);
  assert.equal(area(run(pair,20,15).points),1500);
});
test('retains the inside corner of an L shape', () => {
  const out = run((x,y) => rect(x,y) && (x<21 || y>=25), 15, 15);
  assert.equal(area(out.points),700);
  assert.ok(out.points.some(p=>p.x===21 && p.y===25));
});
test('rejects background tap, edge, tiny region and no contrast', () => {
  assert.throws(()=>run(rect,62,10), /frame/);
  assert.throws(()=>run((x,y)=>x<11 && y>10,6,20), /frame/);
  assert.throws(()=>run((x,y)=>x===25&&y===15,25,15), /small/);
  assert.throws(()=>run(rect,20,15,112,115), /contrast/);
  assert.throws(()=>run(()=>true,20,15), /contrast/);
});
test('omits interior holes with a review warning', () => {
  const out = run((x,y) => rect(x,y) && !(x>=30 && x<50 && y>=10 && y<25), 20, 15);
  assert.equal(area(out.points),1500);
  assert.match(out.warning,/holes/);
});
test('round object has a limited number of handles', () => {
  const out = run((x,y)=>(x-48)**2+(y-36)**2<=27**2,48,36);
  assert.ok(out.points.length>=8 && out.points.length<=22);
  assert.ok(Math.abs(area(out.points)/(Math.PI*27**2)-1)<0.05);
});
