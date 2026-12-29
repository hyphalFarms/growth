// Analytic specimen. Scaling both axes about the stem gives a known area ratio.
function specimen(index){
  const img=document.createElement('canvas'),c=img.getContext('2d');
  img.width=1000;img.height=700;
  const refs=[{x:128,y:125},{x:872,y:125},{x:872,y:575}];
  const g=c.createLinearGradient(140,0,760,690);
  g.addColorStop(0,'#eeeede');g.addColorStop(.5,'#faf8ef');g.addColorStop(1,'#e5e6d9');
  c.fillStyle=g;c.fillRect(0,0,1000,700);
  c.fillStyle='#99977560';
  for(let x=8;x<1000;x+=30)for(let y=5;y<700;y+=30)c.fillRect(x,y,1.7,1.7);
  c.fillStyle='#686c56';for(const {x,y} of refs){c.fillRect(x-12,y-1,24,2);c.fillRect(x-1,y-12,2,24)}
  const k=index?1:.9;
  c.translate(228,546);c.rotate(-.6435);c.scale(k,k);
  const width=t=>178*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.86)*(1.16-.36*t);
  const rib=t=>-26*Math.sin(t*Math.PI);
  function pt(t,side){return [678*t,rib(t)+side*width(t)*(side>0?1:.93)]}
  const shape=new Path2D();
  for(let j=0;j<=180;j++)shape.lineTo(...pt(j/180,1));
  for(let j=180;j>=0;j--)shape.lineTo(...pt(j/180,-1));shape.closePath();
  c.save();c.shadowColor='#2e35185c';c.shadowBlur=23;c.shadowOffsetX=7;c.shadowOffsetY=18;
  c.fillStyle='#345734';c.fill(shape);c.restore();
  c.beginPath();c.moveTo(-86,13);c.quadraticCurveTo(-46,-1,20,-2);c.lineCap='round';c.strokeStyle='#6a7c3d';c.lineWidth=9;c.stroke();
  c.save();c.clip(shape);
  let tone=c.createLinearGradient(100,-175,550,160);
  ['#183d2d','#39682d','#7c9e38','#46793c','#184435'].forEach((v,i)=>tone.addColorStop(i/4,v));
  c.fillStyle=tone;c.fillRect(-1,-250,720,480);
  for(let side of [-1,1]){
    for(let i=0;i<640;i++){
      let t=i/640, b=Math.min(1,t+.19*(Math.sin(Math.PI*t)**.72));
      c.beginPath();c.moveTo(...pt(t,0));c.quadraticCurveTo(678*t+46,rib(t)+side*width(b)*.22,...pt(b,side));
      c.lineWidth=1.5;
      c.strokeStyle=(side===1?'rgba(9,42,21,':'rgba(245,255,150,')+(.13+.085*Math.sin(t*66))+')';c.stroke();
    }
    for(let i=0;i<12;i++){
      let t=(i+.6)/13,b=t+.182*Math.sin(Math.PI*t);
      const [x,y]=pt(Math.min(1,b),side*.987);
      c.beginPath();c.moveTo(...pt(t,0));c.bezierCurveTo(678*t+63,rib(t)+side*22,x-35,y*.94,x,y);
      c.lineWidth=2.3;c.strokeStyle='#e7e58c80';c.stroke();
      c.lineWidth=.9;c.strokeStyle='#f6f4a3b0';c.stroke()
    }
  }
  for(let j=0;j<150;j++){
    c.lineWidth=(1-j/155)*6;c.strokeStyle='#cbd379';
    c.beginPath();c.moveTo(...pt(j/150,0));c.lineTo(...pt((j+1)/150,0));c.stroke();
  }
  c.restore();
  const m=c.getTransform(),p=[];
  for(let i=0;i<16;i++){
    const [x,y]=pt(i<=8?i/8:(16-i)/8,i<=8?1:-1);
    p.push({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
  }
  return {img,p,refs,date:'2026-12-'+(index?'28':'14'),approved:true};
}
