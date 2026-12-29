// Geometry lives in each photo's own working pixels, never CSS or preview pixels.
const G = (() => {
  const diff = (a,b) => ({x:a.x-b.x, y:a.y-b.y});
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const cross = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const area = p => Math.abs(p.reduce((s,a,i) => s+cross({x:0,y:0},a,p[(i+1)%p.length]),0))/2;
  function intersects(a,b,c,d) {
    for (let k of ['x','y']) if (Math.max(a[k],b[k])<Math.min(c[k],d[k]) || Math.max(c[k],d[k])<Math.min(a[k],b[k])) return false;
    return cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0;
  }
  function simple(p) {
    if(p.length<3 || area(p)<1) return false;
    for(let i=0; i<p.length;i++){
      let b=p[(i+1)%p.length];
      if(dist(b,p[i])<.01) return false;
      for(let j=i+2;j<p.length;j++) {
        if((j+1)%p.length!==i && intersects(p[i],b,p[j],p[(j+1)%p.length]))return false;
      }
    }
    return true;
  }
  // First two marks fix a similarity. The third is an independent consistency check.
  function align(from,to){
    if(from.length!==3 || to.length!==3)return {ok:false, reason:'Place three matching landmarks on each photo.'};
    for(const a of [from,to]){
      const span=dist(a[0],a[1]);
      if(span<10 || Math.abs(cross(...a))<.1*span*span)return {ok:false,reason:'Space the marks out in a wide triangle.'};
    }
    const u=diff(from[1],from[0]),v=diff(to[1],to[0]),d=u.x*u.x+u.y*u.y;
    const a=(v.x*u.x+v.y*u.y)/d, b=(u.x*v.y-u.y*v.x)/d;
    function map(p){
      const q=diff(p,from[0]);
      return {x:to[0].x+a*q.x-b*q.y,y:to[0].y+b*q.x+a*q.y};
    }
    const error=dist(map(from[2]),to[2])/dist(to[0],to[1]);
    return {ok:error<=.02+1e-10,error,map,scale:Math.hypot(a,b),reason:'Third mark misses by '+(100*error).toFixed(1)+'% of the reference span. Check alignment.'};
  }
  function change(frames){
    const [f,h]=frames, t=align(h.refs,f.refs);
    if(!t.ok||!frames.every(x=>x.approved&&simple(x.p)))return null;
    return 100*(area(h.p)*t.scale*t.scale/area(f.p)-1);
  }
  return {area,simple,align,change,dist};
})();
if(typeof module!=='undefined') module.exports=G;
