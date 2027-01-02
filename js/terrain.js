// ---- Terrain: which biome each corner belongs to, worked out from a saved seed ----
// Grid: triangular, 500 m sides, axial corners (q,r). Home is 0,0.
const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const ringOf=(q,r)=>Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
const cornerXY=(q,r)=>({x:.5*(q+r/2),y:.5*r*Math.sqrt(3)/2});
const BIOMES=['Forest','Marsh','Thicket','Rocky hills','Meadow'];
// Tuning. map-test.html can try other values and copy this block back here. Distances are in km.
const TERRAIN={
 patch:4,          // corners between biome patches: bigger means bigger biomes
 startRadius:1.25, // how far from Home the five starting patches sit
 lakeBlock:6,      // one possible lake per block this many corners wide
 lakeChance:.5,lakeMin:.3,lakeMax:.55, // chance per block, then the range of lake radius
 riverGap:3.5,riverWobble:.6,fordGap:1.5
};

// Same inputs always give the same number from 0 up to 1.
function terrainRandom(seed,a,b,c){
 let h=seed>>>0;
 for(const n of[a,b,c]){h=Math.imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;}
 return(h>>>0)/4294967296;
}
// Kept in BOARD, so it is saved with the game and replaced on reset.
function terrainSeed(){return BOARD.seed??=R()*4294967296>>>0;}

// One patch of each biome in a circle around Home, in a seeded order and rotation.
function startPatches(seed){
 const order=[...BIOMES],turn=terrainRandom(seed,0,0,1)*Math.PI*2;
 for(let i=order.length-1;i>0;i--){const j=terrainRandom(seed,i,0,2)*(i+1)|0;[order[i],order[j]]=[order[j],order[i]];}
 return order.map((biome,i)=>{const a=turn+i*Math.PI*2/order.length;return{biome,x:TERRAIN.startRadius*Math.cos(a),y:TERRAIN.startRadius*Math.sin(a)};});
}
// A corner takes the biome of the nearest patch centre. Home has none.
function biomeAt(q,r){
 if(!q&&!r)return null;
 const seed=terrainSeed(),p=cornerXY(q,r);
 let best,near=Infinity;
 const consider=s=>{const d=Math.hypot(s.x-p.x,s.y-p.y);if(d<near){near=d;best=s.biome;}};
 startPatches(seed).forEach(consider);
 const PATCH=TERRAIN.patch,qi=Math.floor(q/PATCH),ri=Math.floor(r/PATCH);
 for(let i=qi-2;i<=qi+2;i++)for(let j=ri-2;j<=ri+2;j++){
  const c=cornerXY((i+.1+.8*terrainRandom(seed,i,j,3))*PATCH,(j+.1+.8*terrainRandom(seed,i,j,4))*PATCH);
  // Keep the area around Home for the starting patches.
  if(Math.hypot(c.x,c.y)<TERRAIN.startRadius*2)continue;
  consider({x:c.x,y:c.y,biome:BIOMES[terrainRandom(seed,i,j,5)*BIOMES.length|0]});
 }
 return best;
}

// ---- Water: lakes sit on corners, rivers run between them ----
function isLake(q,r){
 if(ringOf(q,r)<=1)return false;
 const{lakeBlock,lakeChance,lakeMin,lakeMax}=TERRAIN,seed=terrainSeed(),p=cornerXY(q,r),qi=Math.floor(q/lakeBlock),ri=Math.floor(r/lakeBlock);
 for(let i=qi-1;i<=qi+1;i++)for(let j=ri-1;j<=ri+1;j++){
  if(terrainRandom(seed,i,j,10)>=lakeChance)continue;
  const c=cornerXY((i+terrainRandom(seed,i,j,11))*lakeBlock,(j+terrainRandom(seed,i,j,12))*lakeBlock);
  if(Math.hypot(c.x-p.x,c.y-p.y)<lakeMin+Math.max(0,lakeMax-lakeMin)*terrainRandom(seed,i,j,13))return true;
 }
 return false;
}
// Rivers flow roughly side by side in one seeded direction: u is along them, v across.
const riverAngle=()=>terrainRandom(terrainSeed(),0,0,20)*Math.PI*2;
function toRiver(x,y){const a=riverAngle();return{u:x*Math.cos(a)+y*Math.sin(a),v:y*Math.cos(a)-x*Math.sin(a)};}
function fromRiver(u,v){const a=riverAngle();return{x:u*Math.cos(a)-v*Math.sin(a),y:u*Math.sin(a)+v*Math.cos(a)};}
function wobble(k,u){
 const seed=terrainSeed(),i=Math.floor(u/1.5),f=u/1.5-i,t=f*f*(3-2*f);
 const a=terrainRandom(seed,k,i,21),b=terrainRandom(seed,k,i+1,21);
 // Kept under half the gap, so rivers never cross each other.
 return(a+(b-a)*t-.5)*2*Math.min(TERRAIN.riverWobble,TERRAIN.riverGap*.4);
}
// River 0 always passes close by Home.
const riverV=(k,u)=>k*TERRAIN.riverGap+.25+wobble(k,u)-wobble(0,0);
// Which strip of land between rivers a corner is in. A change means a river runs between.
function region(q,r){
 const p=cornerXY(q,r),{u,v}=toRiver(p.x,p.y);
 let k=Math.floor(v/TERRAIN.riverGap)+2;
 while(riverV(k,u)>=v)k--;
 return k;
}
const riverBetween=(q,r,Q,Rr)=>region(q,r)!==region(Q,Rr);
const nextToWater=(q,r)=>DIRS.some(([a,b])=>isLake(q+a,r+b)||riverBetween(q,r,q+a,r+b));
// The pair of neighbouring corners where ford j of river k crosses, or null if a lake is there.
function ford(k,j){
 const seed=terrainSeed(),u=(j+.2+.6*terrainRandom(seed,k,j,22))*TERRAIN.fordGap,p=fromRiver(u,riverV(k,u));
 const r0=Math.round(p.y/(.25*Math.sqrt(3))),q0=Math.round(p.x/.5-r0/2);
 let best=null,near=Infinity;
 for(let q=q0-2;q<=q0+2;q++)for(let r=r0-2;r<=r0+2;r++)for(const[a,b]of DIRS.slice(0,3)){
  if(!riverBetween(q,r,q+a,r+b)||isLake(q,r)||isLake(q+a,r+b))continue;
  const s=cornerXY(q,r),e=cornerXY(q+a,r+b),d=Math.hypot((s.x+e.x)/2-p.x,(s.y+e.y)/2-p.y);
  if(d<near){near=d;best=[[q,r],[q+a,r+b]];}
 }
 return best;
}
// All fords within radius km of (x,y).
function fordsNear(x,y,radius){
 const{u,v}=toRiver(x,y),list=[];
 for(let k=Math.floor((v-radius)/TERRAIN.riverGap)-2;k<=Math.ceil((v+radius)/TERRAIN.riverGap)+2;k++)
  for(let j=Math.floor((u-radius)/TERRAIN.fordGap)-1;j<=Math.ceil((u+radius)/TERRAIN.fordGap);j++){
   const f=ford(k,j);if(!f)continue;
   const c=cornerXY(...f[0]);if(Math.hypot(c.x-x,c.y-y)<=radius)list.push(f);
  }
 // Every river crossing on the six straight lines from Home, out to 2 km, is a ford.
 for(const[a,b]of DIRS)for(let n=1;n<=4;n++){
  const one=[a*(n-1),b*(n-1)],two=[a*n,b*n],c=cornerXY(...one);
  if(Math.hypot(c.x-x,c.y-y)<=radius&&!isLake(...one)&&!isLake(...two)&&riverBetween(...one,...two))list.push([one,two]);
 }
 // There is also a ford wherever a river runs into a lake, so no pocket gets sealed off.
 const row=.25*Math.sqrt(3);
 for(let r=Math.floor((y-radius)/row);r<=Math.ceil((y+radius)/row);r++)
  for(let q=Math.floor((x-radius)/.5-r/2);q<=Math.ceil((x+radius)/.5-r/2);q++){
   if(!isLake(q,r))continue;
   DIRS.forEach(([a,b],i)=>{
    const[c,d]=DIRS[(i+1)%6],one=[q+a,r+b],two=[q+c,r+d];
    if(!isLake(...one)&&!isLake(...two)&&riverBetween(...one,...two))list.push([one,two]);
   });
  }
 return list;
}

// ---- Travel rules ----
// Whether the river between two neighbouring corners can be crossed there.
function canCross(q,r,Q,Rr){
 const i=DIRS.findIndex(([a,b])=>q+a===Q&&r+b===Rr);
 if(i<0)return false;
 if([1,5].some(n=>{const[a,b]=DIRS[(i+n)%6];return isLake(q+a,r+b);}))return true;
 const p=cornerXY(q,r),same=(c,x,y)=>c[0]===x&&c[1]===y;
 return fordsNear(p.x,p.y,2.5).some(([a,b])=>same(a,q,r)&&same(b,Q,Rr)||same(a,Q,Rr)&&same(b,q,r));
}
// The corner whose hexagon holds a point.
function cornerAt(x,y){
 const r=y/(.25*Math.sqrt(3)),q=x/.5-r/2;
 let Q=Math.round(q),Rr=Math.round(r);const S=Math.round(-q-r);
 const dq=Math.abs(Q-q),dr=Math.abs(Rr-r),ds=Math.abs(S+q+r);
 if(dq>dr&&dq>ds)Q=-Rr-S;else if(dr>ds)Rr=-Q-S;
 return[Q,Rr];
}
// What stops a straight walk between two points: 'lake', 'river' or null.
function routeBlock(from,to){
 const[q0,r0]=cornerAt(from.x,from.y),dist=([q,r])=>{const c=cornerXY(q,r);return Math.hypot(c.x-from.x,c.y-from.y);};
 const around=[[q0,r0],...DIRS.map(([a,b])=>[q0+a,r0+b])],near=Math.min(...around.map(dist));
 // Standing on a ford, you are on both banks at once, so try each side.
 const starts=around.filter(c=>dist(c)<near+1e-6&&!isLake(...c));
 const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/.01));
 let why='lake';
 for(const start of starts){
  let[q,r]=start,hit=null;
  for(let k=1;k<=steps&&!hit;k++){
   const[Q,Rr]=cornerAt(from.x+(to.x-from.x)*k/steps,from.y+(to.y-from.y)*k/steps);
   if(Q===q&&Rr===r)continue;
   if(isLake(Q,Rr))hit='lake';else if(riverBetween(q,r,Q,Rr)&&!canCross(q,r,Q,Rr))hit='river';
   q=Q;r=Rr;
  }
  if(!hit)return null;
  why=hit;
 }
 return why;
}

// ---- Drawing, shared with map-test.html ----
// Shading: one hexagon per corner, joined into one shape per biome or lake, then rivers and fords. (cx,cy) and radius are in km.
function biomeLayer(cx,cy,radius,toSvg){
 let rivers='';
 const at=(x,y)=>{const p=toSvg(x,y);return`${p.x.toFixed(1)} ${p.y.toFixed(1)}`;};
 const shapes=[...BIOMES,'Lake'].map(()=>''),side=.5/Math.sqrt(3),row=.25*Math.sqrt(3);
 for(let r=Math.floor((cy-radius)/row);r<=Math.ceil((cy+radius)/row);r++)
  for(let q=Math.floor((cx-radius)/.5-r/2);q<=Math.ceil((cx+radius)/.5-r/2);q++){
   const c=cornerXY(q,r),biome=biomeAt(q,r);
   const lake=isLake(q,r);
   if(Math.hypot(c.x-cx,c.y-cy)>radius)continue;
   for(const[a,b]of DIRS.slice(0,3)){
    if(!riverBetween(q,r,q+a,r+b)||lake&&isLake(q+a,r+b))continue;
    // The shared side of the two hexagons.
    const n=cornerXY(q+a,r+b),mx=(c.x+n.x)/2,my=(c.y+n.y)/2,k=side/2/.5,px=(c.y-n.y)*k,py=(n.x-c.x)*k;
    rivers+=`M${at(mx+px,my+py)}L${at(mx-px,my-py)}`;
   }
   if(!biome&&!lake)continue;
   const hex=Array.from({length:7},(_,i)=>{const a=Math.PI*(i%6/3+1/6),p=toSvg(c.x+side*Math.cos(a),c.y+side*Math.sin(a));return`${p.x.toFixed(1)} ${p.y.toFixed(1)}`;});
   shapes[lake?BIOMES.length:BIOMES.indexOf(biome)]+='M'+hex.join('L');
  }
 const fords=fordsNear(cx,cy,radius).map(([a,b])=>{const s=cornerXY(...a),e=cornerXY(...b),on=t=>at(s.x+(e.x-s.x)*t,s.y+(e.y-s.y)*t);return`M${on(.3)}L${on(.7)}`;}).join('');
 return shapes.map((d,i)=>d&&`<path class="biome${i<BIOMES.length?'':' lake'}" d="${d}" fill="${i<BIOMES.length?`var(--biome-${i})`:'var(--lake)'}"/>`).join('')
  +(rivers&&`<path class="river" d="${rivers}"/>`)+(fords&&`<path class="river ford" d="${fords}"/>`);
}
const biomeKey=()=>BIOMES.map((b,i)=>`<span><i class="map-dot" style="background:var(--biome-${i})"></i>${b}</span>`).join('')+['Lake','River','Ford'].map(n=>`<span><i class="map-dot" style="background:var(--${n==='Ford'?'ford':'lake'})"></i>${n}</span>`).join('');
