function mapPoint(x,y,bounds){
 const {minX,minY,scale,ox,oy}=bounds;
 return {x:ox+(x-minX)*scale,y:oy+(y-minY)*scale};
}
function edgeWorldPoints(edge){
 const aId=Array.isArray(edge)?edge[0]:edge.from,bId=Array.isArray(edge)?edge[1]:edge.to;
 const a=WORLD.nodes.find(n=>n.id===aId),b=WORLD.nodes.find(n=>n.id===bId);
 if(!a||!b)return [];
 if(!Array.isArray(edge)&&edge.kind==='arc'){
  const steps=Math.max(12,Math.ceil(Math.abs(edge.delta)*24));
  return Array.from({length:steps+1},(_,i)=>{const angle=edge.startAngle+edge.delta*i/steps;return{x:edge.radius*Math.cos(angle),y:edge.radius*Math.sin(angle)}});
 }
 return edge.path?[a,...edge.path.slice(1),b]:[a,b];
}
function pathFromPoints(points,bounds){
 return points.map((p,i)=>{const q=mapPoint(p.x,p.y,bounds);return `${i?'L':'M'}${q.x.toFixed(2)} ${q.y.toFixed(2)}`}).join(' ');
}
function worldMapMarkup(t=null){
 if(!WORLD||!WORLD.nodes.length)return '';
 WORLD.detours ||= [];
 const edgePoints=WORLD.edges.map(edgeWorldPoints);
 const pts=WORLD.nodes.map(n=>({x:n.x,y:n.y}));
 const detours=[...WORLD.detours,...(t?.detours||[]).filter(d=>!WORLD.detours.some(w=>w.legId===d.legId&&w.index===d.index))];
 detours.forEach(d=>pts.push({x:d.x,y:d.y}));
 edgePoints.forEach(a=>pts.push(...a));
 // Places you have heard of that are not already on the map as a node.
 startingPlaces();
 const heard=Object.keys(BOARD).filter(k=>k[0]==='k'&&BOARD[k]).map(k=>{const[q,r]=k.slice(1).split(',').map(Number);return{q,r,...cornerXY(q,r)}})
  .filter(c=>ringOf(c.q,c.r)&&!WORLD.nodes.some(n=>Math.hypot(n.x-c.x,n.y-c.y)<.01));
 pts.push(...heard);
 if(WORLD)seedFights(here());
 const dangers=Object.entries(S.danger||{}).map(([k,v])=>[cornerXY(...k.split(',').map(Number)),v]);
 dangers.forEach(([p])=>pts.push(p));
 let previewPoints=[];
 if(t?.toPoint){
  if(t.v===0){const steps=Math.max(12,Math.ceil(Math.abs(t.toBearing-t.fromBearing)*24));previewPoints=Array.from({length:steps+1},(_,i)=>{const angle=t.fromBearing+(t.toBearing-t.fromBearing)*i/steps;return{x:t.from*Math.cos(angle),y:t.from*Math.sin(angle)}})}
  else previewPoints=[t.fromPoint,t.toPoint];
  pts.push(...previewPoints);
 }
 const rawMinX=Math.min(...pts.map(p=>p.x)),rawMaxX=Math.max(...pts.map(p=>p.x));
 const rawMinY=Math.min(...pts.map(p=>p.y)),rawMaxY=Math.max(...pts.map(p=>p.y));
 const rawSpanX=rawMaxX-rawMinX,rawSpanY=rawMaxY-rawMinY;
 // Add breathing room around every route point so Home, detours and the
 // destination never sit against or beyond the edge of the map.
 const pad=Math.max(.12,Math.max(rawSpanX,rawSpanY)*.16);
 const minX=rawMinX-pad,maxX=rawMaxX+pad,minY=rawMinY-pad,maxY=rawMaxY+pad;
 const spanX=maxX-minX,spanY=maxY-minY;
 const scale=78;
 const bounds={minX,minY,scale,ox:(350-spanX*scale)/2,oy:(205-spanY*scale)/2};
 const travellerPoint=t?.travellerPoint||t?.fromPoint||null;
 // Shade far enough past the furthest place to fill the view when rolled there.
 const me=travellerPoint||here(),reach=Math.max(0,...pts.map(p=>Math.hypot(p.x-me.x,p.y-me.y)))+2.8;
 const biomes=biomeLayer(me.x,me.y,reach,(x,y)=>mapPoint(x,y,bounds));
 const edges=WORLD.edges.map((edge,i)=>`<path d="${pathFromPoints(edgePoints[i],bounds)}" class="route-line"/>`).join('');
 const nodes=WORLD.nodes.map(n=>{
  const p=mapPoint(n.x,n.y,bounds),current=!t&&n.id===WORLD.currentId;
  const text=current?'🚶':n.id===0?'🏠':TYPE_ICON[n.type]||n.id;
  return `<g${current?' class="here"':''}><circle cx="${p.x}" cy="${p.y}" r="8" fill="${current?'#e3ad3c':'#f8faf6'}" stroke="#a34d32" stroke-width="2"/><text x="${p.x}" y="${p.y+3}" text-anchor="middle" fill="#20372e" font-size="9" font-weight="700">${text}</text></g>`;
 }).join('');
 const heardMarks=heard.map(c=>{
  const p=mapPoint(c.x,c.y,bounds),type=typeAt(c.q,c.r);
  return `<g><circle cx="${p.x}" cy="${p.y}" r="7.5" fill="#f8faf6" stroke="#60736a" stroke-width="1.5" stroke-dasharray="3 2"/><text x="${p.x}" y="${p.y+3}" text-anchor="middle" font-size="8">${TYPE_ICON[type]}</text><title>${type}</title></g>`;
 }).join('');
 const detourMarks=detours.map(d=>{
  const p=mapPoint(d.x,d.y,bounds),visited=d.status==='visited',skipped=d.status==='skipped',active=t&&d.legId===t.legId&&d.index===t.targetIndex;
  const fill=visited?'#3d8060':skipped?'#f4efe3':active?'#f3c95b':'#f8faf6';
  const stroke=visited?'#24553d':skipped?'#8b8174':active?'#8d5b12':'#a34d32';
  const ink=skipped?'#6f665b':visited?'#fff':'#6f432c';
  return `<g${t&&d.legId===t.legId?'':' class="old-detour"'}><circle cx="${p.x}" cy="${p.y}" r="${active?9:7.5}" fill="${fill}" stroke="${stroke}" stroke-width="${active?2.8:2}" ${skipped?'stroke-dasharray="2.5 1.8"':''}/><text x="${p.x}" y="${p.y+2.6}" text-anchor="middle" fill="${ink}" font-size="7.5" font-weight="800">${d.index+1}</text></g>`;
 }).join('');
 let preview='',target='';
 if(t?.toPoint){const d=pathFromPoints(previewPoints,bounds),b=mapPoint(t.toPoint.x,t.toPoint.y,bounds);preview=`<path d="${d}" class="route-halo"/><path d="${d}" class="route-line"/><circle cx="${b.x}" cy="${b.y}" r="6" fill="#fff" stroke="#a34d32" stroke-width="2" stroke-dasharray="3 2"/>`;target=`<circle cx="${b.x}" cy="${b.y}" r="10" fill="none" stroke="#a34d32" stroke-width="2.5" stroke-dasharray="3 2"/>`}
 const traveller=travellerPoint?(()=>{const p=mapPoint(travellerPoint.x,travellerPoint.y,bounds);return `<g id="journey-traveller" class="traveller" transform="translate(${p.x} ${p.y})"><circle r="12" fill="#e3ad3c" stroke="#a34d32" stroke-width="2.2"/><text y="1" font-size="14" text-anchor="middle" dominant-baseline="middle">🚶</text></g>`})():'';
 const locationCount=WORLD.nodes.length-1+heard.length;
 const pending=t?`<span class="map-count">${t.k} · ring ${ringOf(t.q,t.r)}</span>`:`<span class="map-count">${locationCount} place${locationCount===1?'':'s'} · ${detours.length} detour${detours.length===1?'':'s'}</span>`;
 return `<div class="map-heading"><div><strong>Journey map</strong><span class="map-subtitle">Origin: Home</span></div>${pending}</div>
 <svg class="map-art" viewBox="0 0 350 205" data-min-x="${minX}" data-min-y="${minY}" data-scale="${scale}" data-ox="${bounds.ox}" data-oy="${bounds.oy}"${t?.toPoint?` data-leg="${t.legId}"${String(t.phase).startsWith('moving')?' data-walking="1"':''} data-span="${Math.hypot(t.toPoint.x-t.fromPoint.x,t.toPoint.y-t.fromPoint.y)*scale}"`:''} role="img" aria-label="Journey map showing Home, discovered locations, numbered detours and the player's position">
 <defs><pattern id="mapGrid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#8ba18b" stroke-width=".6" opacity=".3"/></pattern></defs>
 <rect width="350" height="205" rx="10" fill="var(--land)"/><rect width="350" height="205" fill="url(#mapGrid)"/>

 ${biomes}${edges}${preview}${detourMarks}${heardMarks}${nodes}${target}${dangers.map(([w,v])=>{const p=mapPoint(w.x,w.y,bounds);return dangerBadge(p.x,p.y-9,v)}).join('')}${traveller}
 <text x="11" y="195" fill="#395347" font-size="9">N ↑</text>
 </svg>
 <div class="world-map-key"><span><i class="map-dot home"></i>You</span><span><i class="map-dot detour"></i>Detour</span><span><i class="map-dot skipped"></i>Skipped</span>${biomeKey()}</div>`;
}
// The map stays tucked under the From Home tile, and opens by itself while travelling.
let mapOpen=false;
function syncMap(){
 if(TRIP)mapOpen=false;
 const map=$('journey-map'),open=!!(TRIP||mapOpen);
 map.hidden=!open||!map.firstElementChild;
 $('map-tile').setAttribute('aria-expanded',!map.hidden);
 $('map-hint').textContent=TRIP?'Travelling':'Map';
}
$('map-tile').onclick=()=>{setView('');if(TRIP)return;mapOpen=!mapOpen;if(mapOpen)renderWorldMap();syncMap();};
function renderWorldMap(t=null){
 const map=$('journey-map'),saved=WORLD;
 // With no journey yet, draw a Home-only world without keeping it in the game state.
 if(!WORLD||!WORLD.nodes.length)WORLD=newWorld();
 try{map.innerHTML=worldMapMarkup(t);}finally{WORLD=saved;}
 syncMap();
}
// Board: triangular grid, 500 m sides, axial corners (q,r). Home is 0,0.
const LENGTHS=['500 m','1 km','1.5 km','2 km'];
const blocked=(q,r)=>isLake(q,r);
const newWorld=()=>({nodes:[{id:0,q:0,r:0,x:0,y:0,label:'Home',type:'Home'}],edges:[],currentId:0});
const here=()=>WORLD.nodes.find(n=>n.id===WORLD.currentId);
// Location types and what you know of them. Kept across journeys in BOARD.
const TYPES=['Hunting ground','Forage site','Water Way'],TYPE_ICON={'Hunting ground':'🦌','Forage site':'🌿','Water Way':'💧'},COMPASS=['east','north-east','north-west','west','south-west','south-east'];
function startingPlaces(){
 if(BOARD.started)return;BOARD.started=1;
 // Up to two water ways, only beside water; the rest hunting and foraging.
 const wet=DIRS.filter(([q,r])=>nextToWater(q,r)).sort(()=>R()-.5).slice(0,2);
 const pool=Array.from({length:6-wet.length},(_,i)=>TYPES[i%2]);
 for(const d of DIRS){const[q,r]=d;BOARD['t'+q+','+r]=wet.includes(d)?TYPES[2]:pool.splice(R()*pool.length|0,1)[0];BOARD['k'+q+','+r]=1;}
}
function typeAt(q,r){startingPlaces();return BOARD['t'+q+','+r]??=nextToWater(q,r)&&ch(.5)?TYPES[2]:TYPES[R()*2|0];}
const known=(q,r)=>!!BOARD['k'+q+','+r];
function reveal(q,r){
 typeAt(q,r);BOARD['k'+q+','+r]=1;
 const hidden=DIRS.map(([a,b],i)=>[q+a,r+b,i]).filter(([a,b])=>ringOf(a,b)&&!blocked(a,b)&&!known(a,b));
 if(!hidden.length)return '';
 const[a,b,i]=pick(hidden),type=typeAt(a,b);BOARD['k'+a+','+b]=1;
 return `\nYou learn of a ${type.toLowerCase()} 500 m to the ${COMPASS[i]}.`;
}
const DANGER={bear:'🐻',bandits:'🗡️'};
function markDanger(key,kind){(S.danger||={})[key]=kind;}
const dangerBadge=(x,y,kind)=>`<g><circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#c0261d" stroke-width="2.5"/><text x="${x}" y="${y+3}" text-anchor="middle" font-size="8">${DANGER[kind]}</text></g>`;
function pickerMarkup(via){
 startingPlaces();
 seedFights(via?via.c:here());
 const c=via?via.c:here(),mid=cornerXY(c.q,c.r),px=(q,r)=>{const p=cornerXY(q,r);return{x:175+(p.x-mid.x)*78,y:155+(p.y-mid.y)*78}};
 let lines='',dots='',marks='';
 for(const[dq,dr]of via?[]:DIRS){const e=px(c.q+dq*4,c.r+dr*4);lines+=`<path d="M175 155L${e.x} ${e.y}" class="route-line"/>`;}
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){
  if(ringOf(q,r)>4)continue;
  const Q=c.q+q,Rr=c.r+r,p=px(Q,Rr),n=ringOf(q,r),lined=via?via.keys.has(Q+','+Rr):n&&(!q||!r||!(q+r)),off=blocked(Q,Rr),ring=ringOf(Q,Rr);
  if(off)continue;
  const why=lined?routeBlock(via?via.pos:mid,cornerXY(Q,Rr)):null,target=lined&&!why;
  const icon=known(Q,Rr)?TYPE_ICON[typeAt(Q,Rr)]:'';
  const danger=S.danger?.[Q+','+Rr];if(danger)marks+=dangerBadge(p.x+10,p.y-9,danger);
  const me=!n&&!via,text=me?'🚶':ring?icon:'🏠';
  const hit=`<circle cx="${p.x}" cy="${p.y}" r="15" fill="transparent"/>`;
  if(target)dots+=`<g class="corner" role="button" tabindex="0" data-q="${Q}" data-r="${Rr}" aria-label="${ring?'Ring '+ring:'Home'}, ${via?'redirect':LENGTHS[n-1]+' away'}${danger?', '+danger:''}" style="cursor:pointer">${hit}<circle class="dot" cx="${p.x}" cy="${p.y}" r="10" fill="#fff" stroke="#a34d32" stroke-width="2"/><text x="${p.x}" y="${p.y+3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#20372e">${text}</text></g>`;
  else dots+=`<g class="spot" role="button" tabindex="0" data-q="${Q}" data-r="${Rr}" ${why?`data-why="${why}" `:''}aria-label="${ring?'Ring '+ring:'Home'}${why?`, ${why} in the way`:''}" style="cursor:pointer">${hit}<circle class="dot" cx="${p.x}" cy="${p.y}" r="10" fill="${me?'#e3ad3c':'#b9c4bb'}" stroke="${me||why?'#a34d32':'none'}" stroke-width="2"${why?' stroke-dasharray="3 3"':''}/><text x="${p.x}" y="${p.y+3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#20372e">${text}</text></g>`;
 }
 return `<div class="map-heading"><div><strong>Choose a corner</strong><span class="map-subtitle">🦌 hunt · 🌿 forage · 💧 water · red ring danger</span></div></div><svg class="map-art" viewBox="0 0 350 310" role="group" aria-label="Board">${biomeLayer(mid.x,mid.y,4.8,(x,y)=>({x:175+(x-mid.x)*78,y:155+(y-mid.y)*78}))}${lines}${dots}${marks}${via?`<g class="here"><circle cx="${175+(via.pos.x-mid.x)*78}" cy="${155+(via.pos.y-mid.y)*78}" r="15" fill="#e3ad3c" stroke="#a34d32" stroke-width="2"/><text x="${175+(via.pos.x-mid.x)*78}" y="${160+(via.pos.y-mid.y)*78}" text-anchor="middle" font-size="14">🚶</text></g>`:''}</svg><div class="world-map-key">${biomeKey()}</div>`;
}
function showPicker(markup,pick,describe){
 const map=$('journey-map');map.innerHTML=markup;map.hidden=false;
 const corners=map.querySelectorAll('.corner,.spot');
 let confirm;
 corners.forEach(el=>{
  const q=+el.dataset.q,r=+el.dataset.r;
  const select=()=>{
   corners.forEach(c=>{c.classList.toggle('selected',c===el);c.setAttribute('aria-pressed',c===el);});
   // Made on first use, after the globe has set up the map.
   if(!confirm){confirm=document.createElement('button');confirm.type='button';confirm.className='map-go';map.append(confirm);}
   const reach=el.classList.contains('corner'),ring=ringOf(q,r),where=ring?'Ring '+ring:'Home',land=ring?' · '+biomeAt(q,r):'';
   confirm.disabled=!reach;
   const why=el.dataset.why,reason=why==='river'?'a river is in the way: cross at a ford':why?'a lake is in the way':'out of reach from here';
   confirm.textContent=reach?describe(q,r)+(ring?' · '+where+land:''):where+land+' · '+reason;
   confirm.onclick=reach?()=>pick(q,r):null;
  };
  el.onclick=select;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}};
 });
}
