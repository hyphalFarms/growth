'use strict';
const $=id=>document.getElementById(id);
const icons={
 clock:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 6v6l4 2',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4',
 help:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2M12 17v.1',
 folder:'M3 6q0-2 2-2h5l2 3h8q1 0 1 2v10H3zM3 10h18', save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',upload:'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
 edit:'M4 3l16 8-7 2-2 7zM14 14l6 6',auto:'M3 19 15 7l3 3L6 22zM11 11l3 3M6 2v6M3 5h6M20 1v4M18 3h4M19 15v6M16 18h6',
 poly:'M3 4h4v4H3zM17 2h4v4h-4zM13 16h4v4h-4zM7 5l10-1M19 6l-3 10M5 8l8 10',oval:'M22 12a10 8 0 1 1-20 0 10 8 0 1 1 20 0',box:'M3 4h18v16H3z',
 target:'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16M12 11v2',
 undo:'M9 5 3 11l6 6m-6-6h11q7 0 7 8',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 swap:'M8 20V4L4 8m12-4v16l4-4',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3'
};
document.querySelectorAll('[data-i]').forEach(el=>{
 if(!el.hasAttribute('aria-label')&&el.textContent)el.setAttribute('aria-label',el.textContent);
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24"><path d="'+icons[el.dataset.i]+'"/></svg>');
});
let plan,frames,active,mode,sel,dirty=false,example,study,drag=null,undo=[],draft=false,warning='',zoom=1,pan,view,noticeTimer;
const canvas=$('surface'),ctx=canvas.getContext('2d'),colors=['#c45712','#006c5a'];
const cur=()=>frames[active],other=()=>frames[1-active],fit=()=>{zoom=1;pan={x:0,y:0}};
const coords=()=>mode==='align'?cur().refs:cur().p;
const clone=o=>JSON.parse(JSON.stringify(o));
const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
const limit=p=>({x:clip(p.x,0,cur().img.width),y:clip(p.y,0,cur().img.height)});
const screen=p=>({x:p.x*view.s+view.x,y:p.y*view.s+view.y});
const real=q=>({x:(q.x-view.x)/view.s,y:(q.y-view.y)/view.s});
const inside=p=>p.x>=0&&p.y>=0&&p.x<=cur().img.width&&p.y<=cur().img.height;
const valid=p=>p.length>=3&&G.simple(p);
const pretty=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'Undated';
function notify(s){clearTimeout(noticeTimer);$('toast').textContent=s;$('toast').hidden=false;noticeTimer=setTimeout(()=>$('toast').hidden=true,3400)}
function changeMode(m){mode=m;sel=-1;draft=false;drag=null;warning='';$('glass').hidden=true}
function choose(i,m='edit'){active=i;changeMode(m);fit();update()}
const single=()=>!frames[1].img;
function thumbnails(){
 frames.forEach((f,i)=>{
   const tag=$('f'+i).querySelector('img');
   if(f.img)tag.src=f.img.toDataURL('image/jpeg',.7);
   else tag.removeAttribute('src');
 });
}
function load(fs,title,sample,settings){
 if(fs.length===1)fs.push({img:null,date:'',p:[],refs:[],approved:false});
 plan=Review.restore(settings,fs);
 Review.sync(plan.when);
 frames=fs;study=title;example=sample;undo=[];dirty=false;
 $('name').textContent=title;
 $('eyebrow').textContent=sample?'Synthetic example':single()?'First observation':'Local photo pair';
 $('ghost').checked=true;
 for(const id of ['f1','swap','top1','pairOptions','goAnalysis','analyzer'])$(id).hidden=single();
 $('addLater').hidden=!single();
 $('saveLabel').textContent=single()?'Save baseline':'Save pair';
 $('save').setAttribute('aria-label',$('saveLabel').textContent);
 $('pairTitle').textContent=single()?'Baseline':'Photo pair';
 $('schedule').classList.toggle('solo',single());
 thumbnails();
 choose(single()?0:1);
}
function sample(){load([specimen(0),specimen(1)],'Leaf study',true,{target:{low:15,high:25}})}
function saveStep(){
 undo.push({target:plan.target,prior:plan.prior,frames:frames.map(f=>({...f,p:clone(f.p),refs:clone(f.refs)})),active,mode,sel,draft,warning});
 if(undo.length>32)undo.shift();
 dirty=true;
}
$('undo').onclick=()=>{
 const z=undo.pop();if(!z)return;
 if(active!==z.active)fit();
 plan.target=z.target;plan.prior=z.prior;
 ({frames,active,mode,sel,draft,warning}=z);
 thumbnails();dirty=true;update();
};
function line(p,color,dash=false,closed=true){
 if(!p.length)return;
 ctx.beginPath();
 p.map(screen).forEach(({x,y})=>ctx.lineTo(x,y));if(closed)ctx.closePath();
 ctx.setLineDash(dash?[8,5]:[]);ctx.lineJoin='round';
 if(!dash&&closed){ctx.fillStyle=color+'0a';ctx.fill()}
 ctx.lineWidth=4;ctx.strokeStyle='#ffffffaa';ctx.stroke();
 ctx.lineWidth=2.25;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
}
function dot(p,i,color,label){
 const {x,y}=screen(p);let r=label?12:5;
 if(i===sel){ctx.fillStyle='#f3c04e';ctx.beginPath();ctx.arc(x,y,r+4,0,7);ctx.fill()}
 ctx.beginPath();ctx.arc(x,y,r,0,7);
 ctx.fillStyle=label?color:'white';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=label?'white':color;ctx.stroke();
 if(label){ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 13px sans-serif';ctx.fillText(String(i+1),x,y+4.5)}
}
function paint(){
 if(!frames)return;
 const {width:w,height:h}=canvas.getBoundingClientRect();if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2.5),f=cur(),im=f.img;
 const cw=Math.round(w*d),ch=Math.round(h*d);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const s=Math.min(w/im.width,h/im.height)*zoom,iw=s*im.width,ih=s*im.height;
 for(const [axis,span,total] of [['x',iw,w],['y',ih,h]]){
   const room=Math.max(0,(span-total)/2)+(zoom>1?72:0);
   pan[axis]=clip(pan[axis],-room,room);
 }
 view={x:(w-iw)/2+pan.x,y:(h-ih)/2+pan.y,s,w,h,d};
 ctx.drawImage(im,view.x,view.y,iw,ih);
 ctx.save();ctx.beginPath();ctx.rect(view.x,view.y,iw,ih);ctx.clip();
 const t=G.align(other().refs,f.refs);
 if(mode!=='align'&&$('ghost').checked&&t.ok&&other().approved)line(other().p.map(t.map),colors[1-active],true);
 if(mode!=='align')line(f.p,colors[active],false,!draft);
 ctx.restore();
 if(mode==='edit'||draft||mode==='align')coords().forEach((p,i)=>dot(p,i,mode==='align'?'#25453e':colors[active],mode==='align'));
 $('fit').textContent=Number(zoom.toFixed(1))+'×';$('minus').disabled=zoom<=1;$('plus').disabled=zoom>=8;
}
function loupe(p){
 const el=$('glass'),g=el.getContext('2d'),p0=screen(p);
 el.hidden=false;
 el.style.left=(p0.x<view.w/2?view.w-124:8)+'px';
 el.style.top=(p0.y<view.h/2?view.h-123:8)+'px';
 const w=45/view.s;
 g.fillStyle='#e7e7dc';g.fillRect(0,0,240,240);
 g.drawImage(cur().img,p.x-w/2,p.y-w/2,w,w,0,0,240,240);
 g.beginPath();g.moveTo(0,120);g.lineTo(240,120);g.moveTo(120,0);g.lineTo(120,240);
 g.strokeStyle='white';g.lineWidth=5;g.stroke();g.strokeStyle='#12382e';g.lineWidth=2;g.stroke();
}
function update(){
 const f=cur(),t=G.align(other().refs,f.refs),r=G.change(frames);
 document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===mode));
 for(let i=0;i<2;i++){
  const row=$('f'+i),z=frames[i];row.setAttribute('aria-pressed',i===active);$('top'+i).setAttribute('aria-pressed',i===active);
  row.querySelector('small').textContent=pretty(z.date);row.querySelector('i').textContent=z.approved?'Approved':z.p.length?'Draft':'Unmarked';
 }
 $('undo').disabled=!undo.length;
 $('ghost').disabled=!t.ok||!other().approved||mode==='align';
 $('copy').disabled=$('ghost').disabled;
 $('summary').hidden=r===null||mode!=='edit'||sel>=0;
 $('summary').textContent=r===null?'':'Area '+(r>0?'+':'')+r.toFixed(1)+'% ↓';
 $('reading').className=r===null?'pending':'';
 $('reading').textContent=r===null?'Awaiting review':(r>0?'+':'')+r.toFixed(1)+'%';
 $('detail').textContent=r!==null?(example?'Simulated change in projected area.':'Later vs. earlier, adjusted for image scale.'):!t.ok?'Match three landmarks before comparing.':'Approve both outlines for a relative area.';
 $('alignstatus').textContent=t.ok?'Third mark offset '+(t.error*100).toFixed(1)+'% of reference span. '+(example?'Demo landmarks preset.':'Check lighting and viewpoint by eye.'):t.reason;
 $('check').textContent=mode==='align'?'Back to outline':t.ok?'Check alignment':'Match landmarks';
 if(single()){
   $('reading').textContent='First photo';
   $('detail').textContent='Add the next photo to compare the same outline.';
   $('alignstatus').textContent=f.refs.length+' of 3 landmarks placed. Save this baseline before leaving.';
   $('check').textContent=mode==='align'?'Back to outline':'Edit landmarks';
 } else Review.render(r,frames,plan,example);
 const ok=valid(f.p);
 let msg='',act='';
 if(mode==='align'){
   msg=f.refs.length<3?'Tap fixed landmark '+(f.refs.length+1)+' of 3. Match the same order on both photos.':'Drag marks to refine. '+(t.ok?'Landmarks agree.':t.reason);
   if(f.refs.length===3)act=single()||other().refs.length===3?'Done':'Next photo';
   if(single()&&f.refs.length===3)msg='Baseline landmarks placed. Drag a point to refine it.';
 }else if(mode==='auto')msg='Tap inside one light or dark shape against a plain background.';
 else if(mode==='oval'||mode==='box')msg='Drag a '+(mode==='box'?'box':'bounding box for the oval')+'. Then refine its points.';
 else if(mode==='polygon'){
   msg=draft?'Tap along the edge. '+(f.p.length<3?'Add at least three points.':ok?'Finish to review.':'Untangle crossed lines.'):'Tap the first point of a new outline.';
   if(draft&&ok)act='Finish';
 }else{
   msg=sel>=0?'Point '+(sel+1)+' of '+f.p.length+'. Nudge one working pixel.':f.p.length?warning||'Drag a dot to refine the edge. Tap a line to add a point.':'Try Suggest, trace points or drop a shape.';
   if(f.p.length&&!ok)msg='Separate overlapping points and untangle crossed edges.';
   if(ok&&!f.approved)act='Approve';
   else if(f.approved&&single())act='Plan check-in';
   else if(f.approved&&(!other().approved||example))act='View '+(active?'earlier':'later');
 }
 $('tune').hidden=sel<0||!coords()[sel]||!['align','edit','polygon'].includes(mode);
 $('action').hidden=!act;$('action').textContent=act;
 $('hint').textContent=msg;paint();
}
$('action').onclick=()=>{
 if(mode==='align'){if(single())return choose(0);if(other().refs.length<3)choose(1-active,'align');else choose(cur().p.length||other().p.length?active:0);return}
 if(mode==='polygon'){changeMode('edit');update();return}
 if(cur().approved){if(single())$('next').click();else choose(1-active);return}
 if(!valid(cur().p))return;
 saveStep();cur().approved=true;sel=-1;warning='';update();notify('Outline approved');
};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{changeMode(b.dataset.tool);update()});
for(let i=0;i<2;i++)for(const id of ['f','top'])$(id+i).onclick=()=>choose(i,mode==='align'?'align':'edit');
$('check').onclick=()=>choose(mode==='align'?active:0,mode==='align'?'edit':'align');
$('ghost').onchange=paint;
$('copy').onclick=()=>{
 const t=G.align(other().refs,cur().refs);if(!t.ok||!other().approved)return;
 const p=other().p.map(t.map);
 if(!p.every(inside)){notify('The copied outline would extend beyond the photo.');return}
 saveStep();cur().p=p;cur().approved=false;changeMode('edit');warning='Copied from the other photo. Adjust to match this edge.';update()
};
$('swap').onclick=()=>{
 saveStep();plan.target=plan.prior=null;frames.reverse();thumbnails();choose(1);
};
function magnify(v){const m=clip(v,1,8);pan.x*=m/zoom;pan.y*=m/zoom;zoom=m;if(zoom===1)fit();paint()}
$('plus').onclick=()=>magnify(zoom*1.6);$('minus').onclick=()=>magnify(zoom/1.6);$('fit').onclick=()=>{fit();paint()};
function nudge(dx,dy){
 if(!coords()[sel])return;
 saveStep();const p=coords()[sel];coords()[sel]=limit({x:p.x+dx,y:p.y+dy});
 if(mode!=='align')cur().approved=false;
 update();loupe(coords()[sel]);clearTimeout(nudge.timer);nudge.timer=setTimeout(()=>$('glass').hidden=true,800);
}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>nudge(...b.dataset.move.split(',').map(Number)));
$('remove').onclick=()=>{
 if(sel<0)return;
 saveStep();coords().splice(sel,1);if(mode!=='align')cur().approved=false;sel=-1;update();
};
document.addEventListener('keydown',e=>{
 if($('dialog').open||e.target.tagName==='INPUT')return;
 if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('undo').click();return}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
 if(d&&sel>=0){e.preventDefault();nudge(...d)}
});
function suggest(p){
 const img=cur().img,tmp=document.createElement('canvas'),s=Math.min(1,480/Math.max(img.width,img.height));
 const w=tmp.width=Math.round(img.width*s),h=tmp.height=Math.round(img.height*s),g=tmp.getContext('2d');
 g.drawImage(img,0,0,w,h);
 try{
  const result=suggestOutline(g.getImageData(0,0,w,h).data,w,h,p.x*w/img.width,p.y*h/img.height);
  saveStep();cur().p=result.points.map(q=>({x:q.x*img.width/w,y:q.y*img.height/h}));cur().approved=false;
  changeMode('edit');warning=result.warning||'Suggested outer edge. Correct any misses before approval.';update()
 }catch(err){notify(err.message)}
}
function edge(q){
 let nearest=10,at=-1,hit=false;const p=cur().p.map(screen);
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],dx=b.x-a.x,dy=b.y-a.y;
  const u=clip(((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  const d=G.dist(q,{x:a.x+u*dx,y:a.y+u*dy});
  if(d<nearest){nearest=d;at=i+1}
  if((a.y>q.y)!==(b.y>q.y)&&q.x<a.x+dx*(q.y-a.y)/dy)hit=!hit;
 }
 return {at,hit};
}
function box(a,b){
 if(mode==='box')return [a,{x:b.x,y:a.y},b,{x:a.x,y:b.y}];
 return Array.from({length:12},(_,i)=>({x:(a.x+b.x+(b.x-a.x)*Math.cos(i*Math.PI/6))/2,y:(a.y+b.y+(b.y-a.y)*Math.sin(i*Math.PI/6))/2}));
}
function where(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
canvas.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 const q=where(e),p=real(q),f=cur();
 const marks=coords();
 let pick=-1,r=e.pointerType==='touch'?20:12;
 if(mode==='edit'||mode==='align'||draft)marks.forEach((v,i)=>{const d=G.dist(q,screen(v));if(d<r){pick=i;r=d}});
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,q,origin:limit(p),pan:{...pan},action:'pan',saved:false};
 if(pick>=0){sel=pick;drag.action='vertex';drag.base={...marks[sel]};loupe(marks[sel]);return}
 sel=-1;
 if(!inside(p))return;
 if(mode==='auto'){drag.action='suggest';return}
 if(mode==='oval'||mode==='box'){drag.action='shape';return}
 if(mode==='align'&&marks.length===3){if(zoom===1)notify('Drag a numbered mark, or select and remove it.');return}
 if(mode==='align'||mode==='polygon'){
   saveStep();drag.saved=true;
   if(mode==='polygon'){
    if(!draft){f.p=[];draft=true}
    f.approved=false;
   }
   if(coords().length>=128){notify('Maximum 128 vertices.');return}
   sel=coords().push(p)-1;drag.action='vertex';drag.base=p;loupe(p);paint();return
 }
 const {at,hit}=edge(q);
 if(at>0&&f.p.length>=2&&f.p.length<128){
    saveStep();drag.saved=true;sel=at;f.p.splice(sel,0,p);f.approved=false;drag.action='vertex';drag.base=p;paint();
 }else if(hit){drag.action='translate';drag.base=clone(f.p)}
};
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const q=where(e),p=limit(real(q)),dx=q.x-drag.q.x,dy=q.y-drag.q.y;
 if(!drag.moved&&Math.hypot(dx,dy)<3)return;
 drag.moved=true;
 if(drag.action==='pan'){pan={x:drag.pan.x+dx,y:drag.pan.y+dy};paint();return}
 if(drag.action==='suggest'){loupe(p);return}
 if(!drag.saved){saveStep();drag.saved=true}
 if(mode!=='align')cur().approved=false;
 if(drag.action==='vertex'){
   const v=coords()[sel]=limit({x:drag.base.x+dx/view.s,y:drag.base.y+dy/view.s});loupe(v);
 }else if(drag.action==='shape'){
   cur().p=box(drag.origin,p);loupe(p)
 }else if(drag.action==='translate'){
   const t=drag.base.map(v=>({x:v.x+dx/view.s,y:v.y+dy/view.s}));if(t.every(inside))cur().p=t;
 }
 paint();
};
function end(e,cancel=false){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;$('glass').hidden=true;
 if(cancel){if(d.saved)$('undo').click();else update();return}
 if(d.action==='suggest')suggest(limit(real(where(e))));
 if(d.action==='shape'){
   if(!d.moved){
     const p=d.origin,r=Math.min(cur().img.width,cur().img.height)*.18/zoom;
     saveStep();cur().p=box(limit({x:p.x-r,y:p.y-r}),limit({x:p.x+r,y:p.y+r}));cur().approved=false;
   }
   changeMode('edit');
 }
 update();
}
canvas.onpointerup=e=>end(e);canvas.onpointercancel=e=>end(e,true);
new ResizeObserver(paint).observe($('stage'));
function modal(id,title){
 for(const key of ['newbody','guide','math','settings'])$(key).hidden=key!==id;
 for(const field of document.querySelectorAll('#form input'))field.disabled=field.closest('[hidden]')!==null;
 if(id==='newbody')carry();
 $('dt').textContent=title;$('err').textContent='';$('dialog').showModal();
}
$('summary').onclick=$('goAnalysis').onclick=()=>$('analyzer').scrollIntoView({block:'center'});
$('next').onclick=()=>$('schedule').scrollIntoView({block:'center'});
$('info').onclick=()=>modal('math','About the comparison');
$('help').onclick=()=>modal('guide','Working with a pair');
$('close').onclick=()=>$('dialog').close();
function safeToLeave(){return !dirty||confirm('Replace this pair? Save a copy first if you want to keep your edits.')}
$('demo').onclick=()=>{if(safeToLeave())sample()};
function carry(){
 const yes=$('carry').checked&&!example;
 $('laterLabel').textContent=yes?'Later photo':'Later photo (optional)';
 $('a0').disabled=$('d0').disabled=yes;
 $('a0').closest('label').hidden=$('d0').closest('label').hidden=yes;
 if(yes&&!$('sname').value)$('sname').value=study;
}
$('carry').onchange=carry;
$('new').onclick=()=>{
 $('carryrow').hidden=example;
 $('carry').checked=single();
 carry();modal('newbody','Start a comparison');
};
$('addLater').onclick=()=>$('new').click();
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
async function decode(src){
 const im=new Image();im.src=src;
 try{await im.decode()}catch{throw Error('Cannot open this photo. Try a JPEG or PNG.')}
 const c=document.createElement('canvas'),k=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight));
 c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
 if(Math.min(c.width,c.height)<24)throw Error('Use a larger photo.');
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return c;
}
async function readPhoto(input){
 const file=input.files[0];
 if(!file)throw Error('Choose a photo in the required field.');
 if(!/^image\/(jpeg|jpg|png|webp|avif|heic|heif|gif|bmp)$/i.test(file.type))throw Error('Choose a raster photo, such as JPEG or PNG.');
 if(file.size>30000000)throw Error('Use photos smaller than 30 MB each.');
 const url=URL.createObjectURL(file);try{return await decode(url)}finally{URL.revokeObjectURL(url)}
}
$('form').onsubmit=async e=>{
 e.preventDefault();
 if(!$('settings').hidden){
  try{applySettings()}catch(error){$('err').textContent=error.message}
  return;
 }
 if($('newbody').hidden)return;
 $('start').disabled=true;
 try{
  const reuse=$('carry').checked&&!example,baseline=frames[single()?0:1];
  const firstDate=reuse?baseline.date:$('d0').value;
  const hasLater=!!$('a1').files[0];
  if(!hasLater&&(reuse||$('d1').value))throw Error('Choose the later photo or start with just the earlier photo and its date.');
  if([firstDate,$('d1').value].some(date=>date && Analysis.day(date)===null))throw Error('Use a valid photo date.');
  if(firstDate&&$('d1').value&&firstDate>$('d1').value)throw Error('Set the earlier date first.');
  const fs=reuse?[baseline]:[];
  for(let i of (reuse?[1]:hasLater?[0,1]:[0]))fs.push({img:await readPhoto($('a'+i)),date:$('d'+i).value,p:[],refs:[],approved:false});
  if(!$('dialog').open||(!(reuse&&single())&&!safeToLeave()))return;
  const prior=reuse?Analysis.carry(G.change(frames),frames[0].date,frames[1].date):null;
  load(fs,$('sname').value.trim()||'Photo study',false,{prior});
  dirty=true;
  choose(reuse&&fs[0].refs.length===3?1:0,'align');
  $('dialog').close();$('form').reset();
  if(single())notify('First photo ready. Set your check-in and save the baseline.');
 }catch(error){$('err').textContent=error.message}finally{$('start').disabled=false}
};
$('save').onclick=()=>{
 const pack={schema:single()?'growth/baseline/1':'growth/1',study,example,plan,frames:frames.filter(f=>f.img).map(f=>({...f,img:f.img.toDataURL('image/png')}))};
 download(JSON.stringify(pack),'application/json','.growth.json');
 dirty=false;notify('Export requested. Keep the JSON private.');
};
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
   if(file.size>48000000)throw Error();
   const data=JSON.parse(await file.text());
   const count=data.schema==='growth/1'?2:data.schema==='growth/baseline/1'?1:0;
   if(!count||!Array.isArray(data.frames)||data.frames.length!==count||typeof data.study!=='string')throw Error();
   const fs=[];
   for(const z of data.frames){
     if(typeof z.img!=='string'||!z.img.startsWith('data:image/png;base64,iVBORw0KGgo')||typeof z.date!=='string'||(z.date&&!/^\d{4}-\d\d-\d\d$/.test(z.date)))throw Error();
     const img=await decode(z.img);
     function points(p,n){
       if(!Array.isArray(p)||p.length>n)throw Error();
       return p.map(({x,y})=>{if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>img.width||y>img.height)throw Error();return {x,y}});
     }
     const p=points(z.p,128);
     fs.push({img,date:z.date,refs:points(z.refs,3),p,approved:z.approved===true&&valid(p)});
   }
   if(fs.some(f=>f.date && Analysis.day(f.date)===null))throw Error();
   if(safeToLeave())load(fs,data.study.slice(0,55),count===2&&data.example===true,data.plan);
 }catch{notify('Choose a valid Growth pair JSON file.')}
};

function download(data,type,suffix){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([data],{type}));
 a.download=(study.replace(/[^a-z0-9]+/gi,'-').slice(0,42)||'growth')+suffix;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('editRange').onclick=()=>{
 $('startDate').value=frames[0].date;
 $('endDate').value=frames[1].date;
 $('lower').value=plan.target?.low??'';
 $('upper').value=plan.target?.high??'';
 modal('settings','Dates & target');
};
function applySettings(){
 const start=$('startDate').value,end=$('endDate').value;
 if([start,end].some(d=>d && Analysis.day(d)===null))throw Error('Choose valid photo dates.');
 const days=Analysis.interval(start,end);
 if(days<0)throw Error('Check the date order.');
 const target=$('lower').value||$('upper').value ?
   Analysis.range($('lower').valueAsNumber,$('upper').valueAsNumber):null;
 if(target&&!(days>0))throw Error('A target needs two distinct dates in order. Clear both percentages to compare undated photos.');
 saveStep();
 if(start!==frames[0].date)plan.prior=null;
 frames[0].date=start;frames[1].date=end;plan.target=target;
 $('dialog').close();update();
}
function setWhen(value){
 try {
   if(value&&Checkin.status(value).state!=='upcoming')throw Error('Choose a future date and time.');
   plan.when=value;dirty=true;Review.sync(value);
   notify(value?'Check-in set. Save your file to keep it.':'Timer cleared. Remove any imported calendar event separately.');
 } catch(error){
   $('timeError').textContent=error.message;
   $('timeError').hidden=false;
 }
}
$('setWhen').onclick=()=>{
 if(!$('when').value){
   $('timeError').textContent='Choose a date and time first.';$('timeError').hidden=false;return;
 }
 setWhen($('when').value);
};
$('clearWhen').onclick=()=>setWhen('');
document.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{
 setWhen(Checkin.after(Review.today(),Number(b.dataset.days)));
});
$('calendar').onclick=()=>{
 if(!plan.when||Checkin.status(plan.when).state!=='upcoming')return Review.tick(plan.when);
 if($('when').value!==plan.when)return notify('Set the edited time before exporting.');
 download(Checkin.ics(plan.when,study),'text/calendar;charset=utf-8','-check.ics');
 notify('Import the event in your calendar and check the alert.');
};
function refreshClock(){if(plan?.when)Review.tick(plan.when)}
setInterval(refreshClock,15000);
document.addEventListener('visibilitychange',refreshClock);
sample();
