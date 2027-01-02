const SAVE_KEY='dead-reckoning-survival-build7';
function saveGame(){
 if(!S)return;
 try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:4,BOARD,S,H,L,stash,U,TRIP,WORLD}));}catch(e){/* Storage may be unavailable in private or restricted browsing. */}
}
function loadGame(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
  const d=JSON.parse(raw);if(![1,2,3,4].includes(d.version)||!d.S||!d.H||!d.stash||!d.U)return false;
  d.H.sword||=0;d.stash.sword||=0;if(d.L?.snap)d.L.snap.sword||=0;
  S=d.S;H=d.H;L=d.L||null;stash=d.stash;Object.assign(U,d.U);TRIP=d.TRIP||null;WORLD=d.WORLD||null;BOARD=d.BOARD||{};
  // Pre-board saves: stash and upgrades stay; a journey in progress ends.
  if(d.version<4){if(TRIP||L||S.home>.001)return false;WORLD=null;}
  if(WORLD)WORLD.detours ||= [];
  // Forage sites, hunting grounds and water ways from older saves are now plain wild places.
  const wild=o=>{if(o&&['Forage site','Hunting ground','Water Way'].includes(o.type))o.type='Wild';};
  [L,TRIP,...(WORLD?.nodes||[])].forEach(wild);
  if(d.version<3){S.t*=4;if(TRIP)TRIP.elapsed*=4;store();}
  // Bring forward saved journeys made by earlier prototype builds.
  if(TRIP&&TRIP.fromPoint&&TRIP.toPoint){
   if(!Array.isArray(TRIP.detours)||!TRIP.detours.length){
    TRIP.detours=Array.from({length:TRIP.n||0},(_,index)=>{
     const fraction=(index+1)/((TRIP.n||0)+1);let point;
     if(TRIP.v===0){const angle=TRIP.fromBearing+(TRIP.toBearing-TRIP.fromBearing)*fraction;point={x:TRIP.from*Math.cos(angle),y:TRIP.from*Math.sin(angle)};}
     else point={x:TRIP.fromPoint.x+(TRIP.toPoint.x-TRIP.fromPoint.x)*fraction,y:TRIP.fromPoint.y+(TRIP.toPoint.y-TRIP.fromPoint.y)*fraction};
     return{legId:TRIP.legId||0,index,fraction,x:point.x,y:point.y,status:'pending'};
    });
   }else TRIP.detours.forEach((detour,index)=>{if(!Number.isFinite(detour.fraction))detour.fraction=(index+1)/((TRIP.n||TRIP.detours.length)+1);});
   const previous=TRIP.i>0?TRIP.detours[Math.min(TRIP.i-1,TRIP.detours.length-1)]:null;
   if(!TRIP.travellerPoint)TRIP.travellerPoint=previous?{x:previous.x,y:previous.y}:{...TRIP.fromPoint};
   if(!Number.isFinite(TRIP.progressFraction))TRIP.progressFraction=previous?.fraction??0;
   if(TRIP.phase==='moving-to-detour'&&!Number.isInteger(TRIP.targetIndex))TRIP.targetIndex=TRIP.i;
  }
  // Detours on a journey saved before they had types are given one.
  TRIP?.detours?.forEach(d=>{if(!d.type)Object.assign(d,newDetour());});
  return true;
 }catch(e){return false;}
}
