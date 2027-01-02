const LEG={'500 m':{km:2,d:[0,1],min:1.5},'1 km':{km:4,d:[1,2],min:3},'1.5 km':{km:6,d:[2,4],min:4.5},'2 km':{km:8,d:[3,5],min:6}};
function showTravel(){
 if(!TRIP)return;
 TRIP.phase='travel';
 TRIP.travellerPoint ||= {...TRIP.fromPoint};
 TRIP.progressFraction ??= 0;
 const message=heading()+'\nYou set out. The route and its detours are marked on your map.';
 noteScreen(message,()=>showTravel());
 renderHud();renderPack();
 $('msg').textContent=message;
 $('opts').replaceChildren();
 renderWorldMap(TRIP);
 saveGame();
 // Travel begins automatically, but the character will stop at the first detour.
 if(!TRIP.n)return animateToDestination();
 moveToDetour(0,'You set off.');
}
function animateTravellerTo(target,targetFraction,onComplete){
 const trip=TRIP;if(!trip)return;
 const svg=$('journey-map').querySelector('svg.map-art');
 const marker=svg?.querySelector('#journey-traveller');
 const start={...(trip.travellerPoint||trip.fromPoint)};
 const startFraction=Number.isFinite(trip.progressFraction)?trip.progressFraction:0;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const duration=reduce?30:1150;
 const now=()=>window.performance?.now?window.performance.now():Date.now();
 const raf=window.requestAnimationFrame?window.requestAnimationFrame.bind(window):(fn)=>window.setTimeout(()=>fn(now()),16);
 const t0=now();
 const bounds=svg?{minX:Number(svg.dataset.minX),minY:Number(svg.dataset.minY),scale:Number(svg.dataset.scale),ox:Number(svg.dataset.ox),oy:Number(svg.dataset.oy)}:null;
 const frame=(stamp)=>{
  if(TRIP!==trip)return;
  const raw=Math.min(1,Math.max(0,(stamp-t0)/duration));
  const eased=raw<.5?4*raw*raw*raw:1-Math.pow(-2*raw+2,3)/2;
  let world;
  if(trip.v===0){
   const fraction=startFraction+(targetFraction-startFraction)*eased;
   const angle=trip.fromBearing+(trip.toBearing-trip.fromBearing)*fraction;
   world={x:trip.from*Math.cos(angle),y:trip.from*Math.sin(angle)};
  }else{
   world={x:start.x+(target.x-start.x)*eased,y:start.y+(target.y-start.y)*eased};
  }
  if(marker&&bounds){const pixel=mapPoint(world.x,world.y,bounds);marker.setAttribute('transform',`translate(${pixel.x} ${pixel.y})`);}
  if(raw<1){raf(frame);return;}
  trip.travellerPoint={x:target.x,y:target.y};
  trip.progressFraction=targetFraction;
  saveGame();
  if(typeof onComplete==='function')onComplete();
 };
 raf(frame);
}
function showDetourPrompt(index,message=''){
 if(!TRIP)return;
 const prefix=message?`${message}\n`:'';
 TRIP.phase='detours';TRIP.targetIndex=index;
 show(`${heading()}\n${prefix}You arrive at detour ${index+1} of ${TRIP.n}: ${detourName(TRIP.detours[index])}. You can stop to investigate or stay on your route.${slowNote()?'\n'+slowNote():''}`,[
  ['Take the detour',()=>reachDetour(true)],
  ['Skip it',()=>reachDetour(false)],
  !TRIP.paid&&['Redirect (1 hour)',()=>redirect(false,()=>showDetourPrompt(index,message))]
 ]);
}
function heading(){return `Heading to: ${TRIP.type==='Home'?'Home':'the wild'}, ${TRIP.k}, ring ${ringOf(TRIP.q,TRIP.r)}.`}
function moveToDetour(index,message=''){
 if(!TRIP)return;
 const trip=TRIP,detour=trip.detours?.[index];
 if(!detour){showDetourResults(message||'You have finished the detours.');return;}
 trip.phase='moving-to-detour';trip.targetIndex=index;
 const movingMessage=[heading(),message,`Walking to detour ${index+1} of ${trip.n}…`,aheadNote(trip,index),slowNote()].filter(Boolean).join('\n');
 noteScreen(movingMessage,()=>moveToDetour(index,'You resume your journey.'));
 renderHud();renderPack();renderWorldMap(trip);
 $('msg').textContent=movingMessage;
 $('opts').replaceChildren();saveGame();
 animateTravellerTo(detour,detour.fraction,()=>{
  if(TRIP!==trip)return;
  showDetourPrompt(index,message);
 });
}
function advanceTrip(msg){
 if(!TRIP)return;
 if(TRIP.i>=TRIP.n){showDetourResults(msg||'You have finished checking the detours.');return;}
 moveToDetour(TRIP.i,msg||'');
}
function showDetourResults(message){
 if(!TRIP)return;
 TRIP.phase='detour-results';TRIP.lastDetourMessage=message||'You have finished checking the detours.';
 show(`${heading()}\n${TRIP.lastDetourMessage}\n\nYou have reached the final detour. Continue on to your destination?`,[
  ['Continue to destination',animateToDestination]
 ]);
}
function animateToDestination(){
 if(!TRIP)return;
 const trip=TRIP;
 trip.phase='moving-to-destination';trip.targetIndex=null;
 const message=heading()+(trip.n?'\nYou leave the final detour and continue along the route to your destination…':'\nYou walk straight to your destination…');
 noteScreen(message,()=>animateToDestination());
 renderHud();renderPack();renderWorldMap(trip);
 $('msg').textContent=message;
 $('opts').replaceChildren();saveGame();
 animateTravellerTo(trip.toPoint,1,()=>{if(TRIP===trip)arrive();});
}
function setOut(backFn){
 const previous=ACTIVE_SCREEN;
 const back=typeof backFn==='function'?backFn:(()=>previous?restoreScreen(previous):(L?moveOn():home('You are at Home.')));
 if(!WORLD)WORLD=newWorld();
 show('Tap a highlighted corner on the map: up to 2 km in a straight line.',[['Back',back]]);
 ACTIVE_SCREEN.resume=()=>setOut(back);
 showPicker(pickerMarkup(),pickCorner,(q,r)=>{
  const c=here();
  return{action:'Set off',distance:LENGTHS[ringOf(q-c.q,r-c.r)-1]};
 });
}
function pickCorner(q,r){leg(q,r,ringOf(q,r)?'Wild':'Home');}
// Diamond: the 500 m grid segment nearest you (just ahead on a tie) and the corner either side.
function diamond(pos,to){
 const dx=to.x-pos.x,dy=to.y-pos.y,len=Math.hypot(dx,dy)||1,at={x:pos.x+dx/len*.001,y:pos.y+dy/len*.001};
 const rr=Math.round(at.y/(.5*Math.sqrt(3)/2)),qq=Math.round(at.x/.5-rr/2);let best;
 for(let q=qq-2;q<=qq+2;q++)for(let r=rr-2;r<=rr+2;r++)DIRS.slice(0,3).forEach(([a,b],i)=>{
  const A=cornerXY(q,r),B=cornerXY(q+a,r+b),vx=B.x-A.x,vy=B.y-A.y,f=Math.max(0,Math.min(1,((at.x-A.x)*vx+(at.y-A.y)*vy)/.25)),d=Math.hypot(at.x-A.x-vx*f,at.y-A.y-vy*f);
  if(!best||d<best.d)best={d,q,r,i};
 });
 const{q,r,i}=best,add=j=>[q+DIRS[j][0],r+DIRS[j][1]];
 return[[q,r],add(i),add((i+1)%6),add((i+5)%6)];
}
function redirect(free,backFn){
 const t=TRIP,pos={...t.travellerPoint};
 const corners=diamond(pos,t.toPoint).filter(([q,r])=>!(q===t.q&&r===t.r)&&!blocked(q,r));
 show(`Tap a corner to redirect to. ${free?'It costs no time.':'It costs 1 hour and is your one paid redirect.'}${t.quarry?.length?' You will lose the tracks you are following.':''}`,[['Back',backFn]]);
 ACTIVE_SCREEN.resume=()=>redirect(free,backFn);
 const c={q:corners[0][0],r:corners[0][1]};
 showPicker(pickerMarkup({c,pos,keys:new Set(corners.map(x=>x.join()))}),(q,r)=>{
  const end=cornerXY(q,r),dist=Math.hypot(end.x-pos.x,end.y-pos.y);
  if(!free)S.t+=1;
  leg(q,r,ringOf(q,r)?'Wild':'Home',{point:pos,dist,paid:t.paid||!free,path:[...(t.path||[t.fromPoint]),pos]});
 },(q,r)=>{const end=cornerXY(q,r);return{action:'Redirect here',distance:`${Math.round(Math.hypot(end.x-pos.x,end.y-pos.y)*1000)} m`};});
}
function leg(q,r,type,via){
 // Leaving the current location is committed only after the destination is chosen.
 if(L){L.fire=false;L=null;}
 const node=here(),dist=via?via.dist:ringOf(q-node.q,r-node.r)*.5,ring=ringOf(q,r);
 // A redirected stretch takes the nearest length's detours, the shorter one when halfway.
 const c=LEG[LENGTHS[Math.max(0,Math.ceil(dist/.5-.5-1e-6)-1)]],k=via?`${Math.round(dist*1000)} m`:LENGTHS[dist*2-1];
 const full=via?4*dist:c.km;
 const from=S.home,to=ring*.5,fromPoint=via?{...via.point}:{x:node.x,y:node.y},toPoint=cornerXY(q,r);
 S.home=to;
 const n=c.d[0]+(R()*(c.d[1]-c.d[0]+1)|0),b=layerAt(ring).bear/100,m=layerAt(ring).bandit/100,x=R();
 const key=q+','+r;S.threats||={};
 // Rolled once per location each journey, day or night. Warnings only work in daylight.
 if(ring&&!(key in S.threats))S.threats[key]=x<b?'bear':x<b+m?'bandits':null;
 const threat=ring?S.threats[key]:null;
 // A threat already marked on your map counts as warned, with no second warning.
 const marked=!!threat&&S.danger?.[key]===threat;
 WORLD.detours ||= [];WORLD.nextLegId=(WORLD.nextLegId||0)+1;const legId=WORLD.nextLegId;const detours=Array.from({length:n},(_,index)=>{const f=(index+1)/(n+1);let point;point={x:fromPoint.x+(toPoint.x-fromPoint.x)*f,y:fromPoint.y+(toPoint.y-fromPoint.y)*f};return{legId,index,fraction:f,x:point.x,y:point.y,status:'pending',...newDetour()};});TRIP={full,min:full*.75,paid:via?.paid,path:via?.path,q,r,k,type,n,from,to,fromPoint,toPoint,threat,i:0,taken:0,warned:marked,elapsed:0,phase:'travel',legId,detours,travellerPoint:{...fromPoint},progressFraction:0};
 showTravel();
}
function showWarning(){
 if(!TRIP)return;
 TRIP.phase='warning';markDanger(TRIP.q+','+TRIP.r,TRIP.threat);
 show(`Warning: signs of ${TRIP.threat} at your destination.`,[
  ['Press on',()=>{TRIP.phase='detours';advanceTrip('You carry on.')}],
  ['Redirect (free)',()=>redirect(true,showWarning)]
 ]);
}
function reachDetour(take){
 const t=TRIP;if(!t)return;
 const j=t.i++,detour=t.detours?.[j];
 if(detour){detour.status=take?'visited':'skipped';WORLD.detours ||= [];const old=WORLD.detours.find(d=>d.legId===detour.legId&&d.index===detour.index);if(old)old.status=detour.status;else WORLD.detours.push({...detour});}
 if(take)t.taken++;
 const step=((t.min??LEG[t.k].min)+(take?(t.full??LEG[t.k].km)-(t.min??LEG[t.k].min):0))/t.n*(1+.25*load());
 t.elapsed+=step;S.t+=step;
 if(take){
  if(!light())return advanceTrip('It is too dark to find anything at this detour.');
  const before={...H},found=visitDetour(detour);
  if(found===null)return showWarning();
  return fit(before,()=>advanceTrip(found),found);
 }
 advanceTrip(!light()?'You keep to the route. It is too dark to find anything.':'You keep to the route.');
}
// ---- Detour types: each happens a third of the time. The type is visible from setting out. ----
const DETOUR_TYPES=['tracks','forage','info'];
// What a forage detour can show: item and amount.
const DETOUR_ITEMS=[['wood',1],['fibre',1],['shoots',1],['flint',1],['fruit',1],['cord',1],['farrows',2],['bait',3]];
const newDetour=()=>{const type=pick(DETOUR_TYPES);if(type!=='forage')return{type};const[item,count]=pick(DETOUR_ITEMS);return{type,item,count};};
const itemName=k=>k==='farrows'?'arrows':k==='bait'?'live bait':ITEM_NAME[k]||k;
const detourName=d=>d.type==='tracks'?'animal tracks':d.type==='forage'?`forage (${itemName(d.item)})`:'information';
const detourIcon=d=>d.type==='tracks'?'🐾':d.type==='forage'?ICON[d.item]:d.type==='info'?'❓':d.index+1;
const aheadNote=(t,from)=>t.detours?.length>from?'Ahead: '+t.detours.slice(from).map(detourName).join(', ')+'.':'';
const randomQuarry=()=>{const x=R();return x<.3?'duck':x<.5?'hare':x<.8?'deer':'boar';};
// Applies a detour's result. Returns null when it should raise the threat warning instead.
function visitDetour(d){
 const t=TRIP;
 if(d.type==='tracks'){
  const quarry=randomQuarry();(t.quarry||=[]).push(quarry);
  return `🐾 ${quarry[0].toUpperCase()+quarry.slice(1)} tracks. They lead to your destination.`;
 }
 if(d.type==='forage'){
  const secret=pick(['wood','fibre','shoots','flint','fruit']);
  H[d.item]+=d.count;H[secret]+=1;
  return `You find ${ICON[d.item]} ${d.count} ${itemName(d.item)} and ${ICON[secret]} 1 ${itemName(secret)}.`;
 }
 if(t.threat&&!t.warned){t.warned=true;return null;}
 return t.threat?`❓ You already know about the ${t.threat} at your destination.`:'❓ No sign of danger at your destination.';
}
function arrive(lastDetourMessage=''){
 const t=TRIP;
 if(!t.n)S.t+=t.min*(1+.25*load());
 if(t.q===0&&t.r===0){TRIP=null;return walkHome();}
 if(WORLD&&t.toPoint){let found=WORLD.nodes.find(n=>Math.hypot(n.x-t.toPoint.x,n.y-t.toPoint.y)<.05);let id;if(found){id=found.id;}else{id=WORLD.nodes.length;WORLD.nodes.push({id,q:t.q,r:t.r,x:t.toPoint.x,y:t.toPoint.y,label:t.type,type:t.type});}if(WORLD.currentId!==id){if(t.v===0)WORLD.edges.push({from:WORLD.currentId,to:id,kind:'arc',radius:t.from,startAngle:t.fromBearing,delta:t.toBearing-t.fromBearing});else WORLD.edges.push({from:WORLD.currentId,to:id,kind:'line',path:t.path});}WORLD.currentId=id;}
 
 const perfect=ch(.25);
 const key=t.q+','+t.r;
 L={key,type:t.type,perfect,threat:t.threat,warned:t.warned,snap:{...H},searches:S.searched?.[key]||0,bhp:3,prey:[],fire:false};
 L.prey=(t.quarry||[]).map(q=>({q,hits:0}));
 L.prey.unshift(...(S.moved?.[key]||[]));
 TRIP=null;
 const arrival=`You arrive in the wild.${perfect?' A perfect arrival.':''}`+`\nForaging gives ${biomeGives(t.q,t.r)}.`+(nextToWater(t.q,t.r)?'\nYou can fish here.':'')+(t.quarry?.length?`\nYou have tracked ${t.quarry.map(q=>'a '+q).join(' and ')} here.`:'');
 if(L.threat&&perfect&&L.warned&&light())return surprise(arrival);
 site(arrival);
}
function abandon(){
 const previous=ACTIVE_SCREEN;
 show('Abandon this journey? Half your food and materials make it Home, and each piece of gear has a 50% chance of being lost.',[
  ['Yes, abandon it',()=>defeat('You abandon the journey. Half your food and materials make it Home.')],
  ['Back',()=>restoreScreen(previous)]
 ]);
}
function walkHome(){bank();stash.meals+=Math.max(0,S.meals-(S.freeMeal||0));U.frame=Math.max(U.frame,S.frame);U.pelt=U.pelt||S.peltBed;const kit={lines:S.lines,iron:S.iron,salt:S.salt,roll:S.roll};for(const k of KIT)kit[k]=H[k];start(kit);home('You are safely Home, rested. Food and materials are in your stash.')}
