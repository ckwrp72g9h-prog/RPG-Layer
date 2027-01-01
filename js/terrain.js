// ---- Terrain: which biome each corner belongs to, worked out from a saved seed ----
const BIOMES=['Forest','Marsh','Thicket','Rocky hills','Meadow'];
const PATCH=4;          // corners between patch centres: bigger means bigger biomes
const START_RADIUS=1.25,CLEAR_RADIUS=2.5; // map units (1 = 1 km)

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
 return order.map((biome,i)=>{const a=turn+i*Math.PI*2/order.length;return{biome,x:START_RADIUS*Math.cos(a),y:START_RADIUS*Math.sin(a)};});
}
// A corner takes the biome of the nearest patch centre. Home has none.
function biomeAt(q,r){
 if(!q&&!r)return null;
 const seed=terrainSeed(),p=cornerXY(q,r);
 let best,near=Infinity;
 const consider=s=>{const d=Math.hypot(s.x-p.x,s.y-p.y);if(d<near){near=d;best=s.biome;}};
 startPatches(seed).forEach(consider);
 const qi=Math.floor(q/PATCH),ri=Math.floor(r/PATCH);
 for(let i=qi-2;i<=qi+2;i++)for(let j=ri-2;j<=ri+2;j++){
  const c=cornerXY((i+.1+.8*terrainRandom(seed,i,j,3))*PATCH,(j+.1+.8*terrainRandom(seed,i,j,4))*PATCH);
  // Keep the area around Home for the starting patches.
  if(Math.hypot(c.x,c.y)<CLEAR_RADIUS)continue;
  consider({x:c.x,y:c.y,biome:BIOMES[terrainRandom(seed,i,j,5)*BIOMES.length|0]});
 }
 return best;
}
