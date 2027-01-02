const PREY={hare:{h:1,st:1,sp:.5,m:1},duck:{h:1,st:1,sp:.5,m:1},deer:{h:2,st:1.5,sp:.5,m:4},boar:{h:3,st:1.5,sp:.5,m:4}};
// One marked bandit fight per ring each journey, placed the first time that ring is in view.
function seedFights(c){
 if(!S||!c)return;
 const rings={},skip=[c.q+','+c.r,L?.key,TRIP&&TRIP.q+','+TRIP.r];
 for(let q=c.q-4;q<=c.q+4;q++)for(let r=c.r-4;r<=c.r+4;r++){
  const n=ringOf(q,r),key=q+','+r;
  if(n&&ringOf(q-c.q,r-c.r)<=4&&!S.seeded?.[n]&&!skip.includes(key)&&!S.threats?.[key]&&!blocked(q,r))(rings[n]||=[]).push(key);
 }
 for(const[n,keys]of Object.entries(rings)){const key=pick(keys);(S.seeded||={})[n]=key;(S.threats||={})[key]='bandits';(S.forced||={})[key]=1;markDanger(key,'bandits');}
}
// ---- Encounters by layer (distance from Home). Rates and warn are %, groups are [enemies, weight] ----
const mix=(Thug,Archer,Leader,w)=>({Thug,Archer,Leader,Brute:0,Shieldbearer:0,w});
const layer=(bear,bandit,a,b=mix(0,0,0,0))=>({bear,bandit,a,b});
const ENC={warn:90,layers:[
 layer(7.5,10,mix(1,0,0,100)),layer(10,20,mix(1,0,0,100)),layer(10,20,mix(1,1,0,100)),
 layer(10,20,mix(2,0,0,50),mix(0,1,1,50)),layer(10,20,mix(1,2,0,50),mix(0,2,1,50)),
 layer(10,20,mix(1,1,1,100)),layer(15,35,mix(1,1,1,100))]};
const layerAt=ring=>ENC.layers[Math.min(Math.max(ring,1),7)-1];
// Chosen once per location each journey, so fleeing and returning meets the same bandits.
function bandits(key){
 S.groups||={};if(S.groups[key])return S.groups[key];
 const l=layerAt(ringOf(...key.split(',').map(Number))),count=o=>o.Thug+o.Leader+o.Archer+o.Brute+o.Shieldbearer;
 const list=[l.a,l.b].filter(o=>o.w>0&&count(o));
 let x=R()*list.reduce((n,o)=>n+o.w,0);
 const o=list.find(o=>(x-=o.w)<0)||list[0]||mix(1,0,0,1);
 return S.groups[key]=['Thug','Brute','Shieldbearer','Leader','Archer'].flatMap(k=>Array(o[k]).fill(k));
}
function surprise(msg){
 markDanger(L.key,L.threat);const bear=L.threat==='bear';
 show(`${msg}\nThe ${L.threat} have not seen you.`.replace('bear have','bear has'),[armed()&&['Surprise strike',()=>{
  S.used=true;const f=startFight(true);f.turn={top:[],bottom:[]};
  if(!ch(strikeSurprise))return fight('You miss.',true);
  const t=f.foes.find(e=>e.hp);FX.damage(f,t,FX.dmg(f,'strike',t)[1]);f.fx=[];saveWounds(f);
  if(!f.foes.some(e=>e.hp)){f.over='won';return fightEnd('Your surprise strike lands.');}
  fight('Your surprise strike lands.',true);
 }],['Slip away',flee]]);
 onRedraw(m=>surprise(m||msg));
}
function act(cost,msg){S.t+=cost;if(L.threat&&S.t-cost<11.999){if(L.threat==='bear'||forced()||loot())return fight(msg);}site(msg)}
const leave=f=>()=>L.threat&&light()&&(L.threat==='bear'||forced()||loot())?fight('You cannot slip past.'):f();
function site(msg){const q=L.prey[0],wet=nextToWater(...L.key.split(',').map(Number)),full=over()>12;
 show(full?`${msg}\nYour pack is too full to carry. Drop something before you leave.`:[msg,wet&&!(H.rod&&S.lines)&&'Fishing needs a rod and a line.',L.prey.length&&!(hasBow()&&S.iron+H.farrows>0)&&'Hunting needs a bow and arrows.',slowNote()].filter(Boolean).join('\n'),[
  ...L.prey.map((q,i)=>fits(PREY[q.q][L.perfect?'sp':'st'])&&hasBow()&&S.iron+H.farrows>0&&[`Stalk the ${q.q}${L.prey.filter(o=>o.q===q.q).length>1?` (${i+1})`:''}`,()=>{L.prey.splice(i,1);L.prey.unshift(q);S.t+=PREY[q.q][L.perfect?'sp':'st'];return startHunt()}]),
  ['Forage',()=>L.searches>=4?site('This site is picked clean.'):!light()?site('There is not enough daylight left to forage.'):forage()],
  wet&&fits(1)&&S.lines>0&&H.rod>0&&['Cast a line',cast],
  !L.fire&&H.wood>=1&&['Build a campfire (1 wood)',()=>{H.wood-=1;L.fire=true;act(.5,'The fire catches.')}],
  L.fire&&H.raw>0&&fits(.5)&&['Cook your catch',chooseCook],
  fits(.5)&&S.salt>0&&H.raw+H.ready>H.salted&&['Salt your meat and fish',chooseSalt],
  MAKE.some(craftable)&&['Craft',craft],
  S.t>=8.999&&['Sleep',()=>L.threat&&!light()?fight('As you settle down to sleep, you are attacked.'):leave(sleepPrompt)()],
  !full&&['Move on',leave(moveOn)]]);
 onRedraw((m=msg)=>site(m));}
const BIOME_ITEM={'Forest':'wood','Marsh':'fibre','Thicket':'shoots','Rocky hills':'flint','Meadow':'fruit'};
const ITEM_NAME={fibre:'plant fibre',shoots:'straight shoots'};
const biomeGives=(q,r)=>{const k=BIOME_ITEM[biomeAt(q,r)];return ITEM_NAME[k]||k};
function forage(){L.searches++;(S.searched||={})[L.key]=L.searches;const before={...H},got={};
 const add=(k,v)=>{if(v){H[k]+=v;got[k]=(got[k]||0)+v}};
 // One of the biome's own item, plus one from the general pool with equal chances.
 add(BIOME_ITEM[biomeAt(...L.key.split(',').map(Number))],1);
 add(pick(['wood','fibre','shoots','flint','fruit']),1);
 const parts=Object.entries(got).map(([k,v])=>`${ICON[k]} ${v} ${ITEM_NAME[k]||k}`),last=parts.pop();
 const m=`You gather ${parts.length?parts.join(', ')+' and ':''}${last}.`;fit(before,()=>act(0,m),m)}
function cast(){S.t+=1;const bait=H.bait>0;if(bait)H.bait--;if(!bait&&!ch(.6))return act(0,'No bite.');
 const big=ch(.3);show(`A ${big?'large':'small'} fish bites.`,[['Reel in',()=>{if(ch(big?.35:.1)){S.lines--;act(0,'The line breaks.')}else{const before={...H};H.raw+=big?1:.5;fit(before,()=>act(0,'Landed.'),'Landed.')}}],['Let go',()=>act(0,'You let it go.')]])}
