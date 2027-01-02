// ---- Globe view: magnifies the middle of either map, fits it in a circle and lets it be rolled ----
(()=>{
const box=document.getElementById('journey-map'),NS='http://www.w3.org/2000/svg';
let worldView=null;
// Kept out here so zoom survives the map being redrawn.
const ZOOMS=[.4,.56,.75,1,1.5,2,3];
// The starting zoom shows every move, about 5 km across. The globe squeezes its rim, so it starts a little closer.
const fit=()=>flat?.56:.75;
let zoom=null,level=1,stopZoom=()=>{};
// Every map uses the zoom you chose, or the starting one until you choose.
let chosen=null,legKey=null;
const clamp=z=>Math.min(ZOOMS.at(-1),Math.max(ZOOMS[0],z));
// Calls step with 0..1 (eased) over 250ms, and returns a way to stop it.
function tween(step){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,start=performance.now();
 let frame=requestAnimationFrame(function tick(now){
  const t=still?1:Math.min(1,Math.max(0,(now-start)/250));step(t*(2-t));
  if(t<1)frame=requestAnimationFrame(tick);
 });
 return()=>cancelAnimationFrame(frame);
}
const R=200,D=1.8,SEA=195,F=SEA*Math.sqrt(D*D-1);
// The flat map choice is remembered separately from the game save.
const FLAT_KEY='deadReckoningMapFlat';
let flat=false;
try{flat=localStorage.getItem(FLAT_KEY)==='1';}catch(e){}
function globe(svg){
 if(svg.dataset.globe)return;svg.dataset.globe=1;
 stopZoom();
 const leg=svg.dataset.leg&&svg.dataset.leg+':'+svg.dataset.span;
 if(leg&&leg!==legKey){worldView=null;legKey=leg;}
 level=chosen??fit();
 zoom??=level;
 // Each new walk starts centred on you, even if you dragged the map while stopped.
 if(svg.dataset.walking)worldView=null;
 const setLevel=z=>{level=chosen=clamp(z);};
 const world=svg.dataset.scale!==undefined,[x0,y0,w,h]=svg.getAttribute('viewBox').split(' ').map(Number),cx=x0+w/2,cy=world?y0+h/2:155;
 svg.setAttribute('viewBox',`${cx-200} ${cy-200} 400 400`);
 const el=(tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);return n;};
 const num=(n,k)=>+n.getAttribute(k)||0;
 const at=n=>{const t=/translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(n.getAttribute('transform')||'');if(t)return[+t[1],+t[2]];
  const c=n.matches('circle,text')?n:n.querySelector('circle,text');if(!c)return[cx,cy];
  return c.tagName==='circle'?[num(c,'cx'),num(c,'cy')]:[num(c,'x'),num(c,'y')-(world?0:3)];};
 svg.querySelectorAll(':scope>rect').forEach(n=>n.remove());
 const paths=[],points=[],found=[],areas=[],rivers=[];
 for(const n of[...svg.children]){
  if(n.matches('defs,title,desc,style'))continue;
  if(n.matches('path.biome')){
   // Shaded areas: keep each hexagon separate, with extra points so edges can curve.
   const shapes=n.getAttribute('d').split('M').filter(Boolean).map(s=>{
    const v=s.match(/-?\d*\.?\d+/g).map(Number),pts=[];
    for(let i=2;i<v.length;i+=2)for(let k=0;k<3;k++)pts.push([v[i-2]+(v[i]-v[i-2])*k/3,v[i-1]+(v[i+1]-v[i-1])*k/3]);
    const mid=a=>pts.reduce((t,p)=>t+p[a],0)/pts.length;
    return{pts,x:mid(0),y:mid(1),size:Math.hypot(pts[0][0]-mid(0),pts[0][1]-mid(1))};
   });
   areas.push({p:n,shapes});
  }else if(n.matches('path.river')){
   // Each river piece and ford is its own short line.
   const parts=n.getAttribute('d').split('M').filter(Boolean).map(s=>{
    const[a,b,c,d]=s.match(/-?\d*\.?\d+/g).map(Number);return Array.from({length:5},(_,k)=>[a+(c-a)*k/4,b+(d-b)*k/4]);
   });
   rivers.push({p:n,parts});
  }else if(n.matches('path,line')){
   let p=n;if(n.tagName==='line'){p=el('path',{d:`M${num(n,'x1')} ${num(n,'y1')}L${num(n,'x2')} ${num(n,'y2')}`});for(const a of n.attributes)if(!/^(x1|y1|x2|y2)$/.test(a.name))p.setAttribute(a.name,a.value);n.replaceWith(p);}
   const v=(p.getAttribute('d').match(/-?\d*\.?\d+/g)||[]).map(Number),flat=[[v[0],v[1]]];
   for(let i=2;i<v.length;i+=2){
    const ax=v[i-2],ay=v[i-1],dx=v[i]-ax,dy=v[i+1]-ay,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
    for(let k=1;k<=steps;k++)flat.push([ax+dx*k/steps,ay+dy*k/steps]);
   }
   found.push({p,flat});
  }else{
   const g=el('g',{}),a=at(n);n.replaceWith(g);g.append(n);
   // A danger badge is drawn as part of its place.
   const badge=!world&&n.tagName==='g'&&!n.matches('.corner,.spot,.here');
   // The flat map draws its badge 9 above the place.
   const worldBadge=world&&n.querySelector('circle[stroke="#c0261d"]');
   points.push({g,n,anchor:badge?[a[0]-10,a[1]+9]:worldBadge?[a[0],a[1]+9]:a});
  }
 }
 const me=points.find(o=>o.n.id==='journey-traveller')||(world?points.find(o=>o.n.classList.contains('here')):null);
 const O=me?at(me.n):[cx,cy],key=O.map(Math.round).join();
 // A flat map slides under a sphere-shaped fish-eye. Only the distance from the
 // middle of the screen is bent, so the map has no underside and never turns.
 const HORIZON=R*Math.acos(1/D);
 const lens=(dx,dy)=>{const d=Math.hypot(dx,dy),t=d/R,c=Math.cos(t),rho=F*Math.sin(t)/(D-c),k=d?rho/d:F/(D-1)/R;
  // Flat: the same magnification everywhere, matching the middle of the globe.
  if(flat){const m=F/(D-1)/R;return{x:cx+dx*m,y:cy+dy*m,seen:d<HORIZON,across:m,along:m};}
  return{x:cx+dx*k,y:cy+dy*k,seen:d<HORIZON,across:k,along:Math.max(0,F*(D*c-1)/((D-c)*(D-c))/R)};};
 for(const f of found)paths.push({p:f.p,pts:f.flat});
 const grid=el('path',{fill:'none',stroke:'#8ba18b','stroke-width':.6,opacity:.35});
 svg.prepend(grid);
 const round=el('circle',{cx,cy,r:SEA,fill:'var(--land)',stroke:'#8ba18b','stroke-width':2});
 const square=el('rect',{x:cx-200,y:cy-200,width:400,height:400,fill:'var(--land)'});
 svg.prepend(square,round);
 let dragged=world&&worldView?.key===key,pan=dragged?worldView.pan:[cx-O[0],cy-O[1]];
 const trace=pts=>{let d='',pen=false;for(const[x,y]of pts){const v=lens((x+pan[0]-cx)*zoom,(y+pan[1]-cy)*zoom);if(v.seen){d+=`${pen?'L':'M'}${v.x.toFixed(1)} ${v.y.toFixed(1)}`;pen=true;}else pen=false;}return d;};
 // Points past the horizon are pulled back to it, so edge shapes stay closed.
 const area=({pts,x,y,size})=>{
  if(Math.hypot(x+pan[0]-cx,y+pan[1]-cy)*zoom>HORIZON+size*zoom)return'';
  return'M'+pts.map(([a,b])=>{let dx=(a+pan[0]-cx)*zoom,dy=(b+pan[1]-cy)*zoom;const k=Math.min(1,HORIZON*.999/(Math.hypot(dx,dy)||1)),v=lens(dx*k,dy*k);return`${v.x.toFixed(1)} ${v.y.toFixed(1)}`;}).join('L')+'Z';
 };
 function draw(){
  square.style.display=flat?'':'none';round.style.display=flat?'none':'';
  if(me&&!dragged){const[x,y]=at(me.n);pan=[cx-x,cy-y];}
  // square grid that repeats for ever in every direction
  const STEP=25,wrap=v=>((v%STEP)+STEP)%STEP,x0=cx-pan[0],y0=cy-pan[1];
  let lines='';
  const far=Math.ceil(200/Math.min(1,zoom)/STEP)*STEP;
  for(let v=-far;v<=far;v+=STEP){
   const x=x0+v-wrap(x0),y=y0+v-wrap(y0),run=Array.from({length:far/5+1},(_,i)=>i*10-far);
   lines+=trace(run.map(u=>[x,y0+u]))+trace(run.map(u=>[x0+u,y]));
  }
  grid.setAttribute('d',lines||'M0 0');
  for(const{p,shapes}of areas)p.setAttribute('d',shapes.map(area).join('')||'M0 0');
  for(const{p,parts}of rivers)p.setAttribute('d',parts.map(trace).join('')||'M0 0');
  for(const{p,pts}of paths)p.setAttribute('d',trace(pts)||'M0 0');
  for(const o of points){
   const{g,n}=o,a=o===me?at(n):o.anchor,v=lens((a[0]+pan[0]-cx)*zoom,(a[1]+pan[1]-cy)*zoom);
   // detours from earlier legs fade between 1.5x and 1x
   const fade=n.classList.contains('old-detour')?Math.min(1,Math.max(0,(zoom-1)/.5)):1;
   g.style.opacity=fade;g.style.display=v.seen&&fade?'':'none';
   // markers shrink towards the rim but always stay round and upright
   // and a little smaller when zoomed out, so neighbours stay apart
   const k=Math.pow(v.along,.7)*Math.pow(v.across,.3)*Math.min(1,Math.sqrt(zoom));
   g.setAttribute('transform',`translate(${v.x} ${v.y}) scale(${k}) translate(${-a[0]} ${-a[1]})`);
  }
 }
 let queued=0;
 const queue=()=>{queued||=requestAnimationFrame(()=>{queued=0;draw();});};
 const limit=Math.max(0,...points.map(o=>Math.hypot(o.anchor[0]-O[0],o.anchor[1]-O[1])));
let stopPan=()=>{};
 function recentre(){
  stopPan();if(world)worldView=null;
  const from=pan;dragged=true;
  stopPan=tween(e=>{
   const[x,y]=me?at(me.n):O;pan=[from[0]+(cx-x-from[0])*e,from[1]+(cy-y-from[1])*e];
   if(e===1)dragged=false;
   draw();
  });
 }
 const roll=(dx,dy)=>{stopPan();const mag=F/(D-1)/R*zoom,next=[pan[0]+dx/mag,pan[1]+dy/mag];
  // stop once the middle of the screen has passed the furthest place
  if(Math.hypot(cx-next[0]-O[0],cy-next[1]-O[1])>limit)return;
  pan=next;dragged=true;if(world)worldView={key,pan};queue();};
 const pointers=new Map();let pinch=null,moved=0;
 const gap=()=>{const[a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1;};
 // Pinch and wheel follow the fingers directly, with no transition.
 const zoomTo=z=>{stopZoom();setLevel(z);zoom=level;controls.sync();queue();};
 svg.onpointerdown=e=>{
  if(e.isPrimary){pointers.clear();pinch=null;moved=0;}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){pinch={gap:gap(),zoom};moved=99;for(const id of pointers.keys())svg.setPointerCapture(id);}
 };
 svg.onpointermove=e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  // after a pinch, the finger left behind does not drag
  if(pinch){if(pointers.size>1)zoomTo(pinch.zoom*gap()/pinch.gap);return;}
  const dx=e.clientX-last[0],dy=e.clientY-last[1];moved+=Math.hypot(dx,dy);
  if(moved>8){svg.setPointerCapture(e.pointerId);const r=svg.getBoundingClientRect(),u=400/Math.min(r.width,r.height);roll(dx*u,dy*u);}
 };
 svg.onpointerup=svg.onpointercancel=e=>{pointers.delete(e.pointerId);};
 // Mouse wheel, and trackpad pinch (which arrives as a wheel with ctrlKey).
 svg.addEventListener('wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*(e.deltaMode?16:1)*(e.ctrlKey?.01:.002)));},{passive:false});
 svg.addEventListener('click',e=>{if(moved>8){e.stopPropagation();e.preventDefault();}moved=0;},true);
 svg.tabIndex=0;svg.onkeydown=e=>{const m={ArrowLeft:[30,0],ArrowRight:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(m){e.preventDefault();roll(...m);}};
 if(me)new MutationObserver(queue).observe(me.n,{attributes:true,attributeFilter:['transform']});
 draw();
 // Title, instructions and key live behind the (i) button.
 const info=document.createElement('button'),card=document.createElement('div');
 info.type='button';info.className='map-info';info.textContent='i';info.setAttribute('aria-label','Map key and instructions');info.setAttribute('aria-expanded','false');
 card.className='map-card';card.hidden=true;
 card.append(...[...box.children].filter(c=>c!==svg));
 const msg=document.getElementById('msg').textContent,hint=!world&&msg.startsWith('Tap a highlighted');
 document.getElementById('phone').toggleAttribute('data-map-hint',hint);
 if(hint)card.append(Object.assign(document.createElement('p'),{textContent:msg+' Drag to roll the map.'}));
 info.onclick=()=>{card.hidden=!card.hidden;info.setAttribute('aria-expanded',!card.hidden);};
 const centre=document.createElement('button');
 centre.type='button';centre.className='map-centre';centre.setAttribute('aria-label','Recentre map');centre.title='Recentre map';
 centre.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
 centre.onclick=recentre;
 const shape=document.createElement('button');
 shape.type='button';shape.className='map-shape';shape.setAttribute('aria-label','Globe effect');shape.title='Globe effect on or off';
 shape.setAttribute('aria-pressed',!flat);
 shape.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>';
 shape.onclick=()=>{flat=!flat;try{localStorage.setItem(FLAT_KEY,flat?'1':'0');}catch(e){}shape.setAttribute('aria-pressed',!flat);if(chosen===null){stopZoom();zoom=level=fit();controls.sync();}draw();};
 const controls=zoomButtons(draw,setLevel);
 box.append(info,centre,shape,controls,card);
 if(zoom!==level){const from=zoom;stopZoom=tween(e=>{zoom=e===1?level:from*(level/from)**e;draw();});}
}
function zoomButtons(draw,setLevel){
 const next=step=>step>0?ZOOMS.find(z=>z>level+.01):ZOOMS.findLast(z=>z<level-.01);
 const wrap=document.createElement('div');wrap.className='map-zoom';
 const buttons=[['+','Zoom in',1],['−','Zoom out',-1]].map(([text,label,step])=>{
  const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);
  b.onclick=()=>{setLevel(next(step)??level);sync();
   const from=zoom;stopZoom();
   stopZoom=tween(e=>{zoom=e===1?level:from*(level/from)**e;draw();});};
  wrap.append(b);return{b,step};
 });
 const sync=()=>buttons.forEach(({b,step})=>b.disabled=next(step)===undefined);
 sync();wrap.sync=sync;return wrap;
}
const check=()=>{const svg=box.querySelector('svg.map-art');if(svg)globe(svg);else document.getElementById('phone').removeAttribute('data-map-hint');};
new MutationObserver(check).observe(box,{childList:true});
check();
})();
