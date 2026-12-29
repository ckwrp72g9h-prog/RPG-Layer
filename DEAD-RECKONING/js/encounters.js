const PREY={duck:{h:1,p:.5,st:1,sp:.5,m:1,flee:.5},deer:{h:2,p:.4,st:1.5,sp:.5,m:4,flee:.25},boar:{h:3,p:.4,st:1.5,sp:.5,m:4,flee:0}};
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
const mix=(Thug,Archer,Leader,w)=>({Thug,Archer,Leader,w});
const layer=(bear,bandit,a,b=mix(0,0,0,0))=>({bear,bandit,a,b});
const ENC={warn:90,layers:[
 layer(7.5,10,mix(1,0,0,100)),layer(10,20,mix(1,0,0,100)),layer(10,20,mix(1,1,0,100)),
 layer(10,20,mix(2,0,0,50),mix(0,1,1,50)),layer(10,20,mix(1,2,0,50),mix(0,2,1,50)),
 layer(10,20,mix(1,1,1,100)),layer(15,35,mix(1,1,1,100))]};
const layerAt=ring=>ENC.layers[Math.min(Math.max(ring,1),7)-1];
// Chosen once per location each journey, so fleeing and returning meets the same bandits.
function bandits(key){
 S.groups||={};if(S.groups[key])return S.groups[key];
 const l=layerAt(ringOf(...key.split(',').map(Number))),count=o=>o.Thug+o.Leader+o.Archer;
 const list=[l.a,l.b].filter(o=>o.w>0&&count(o));
 let x=R()*list.reduce((n,o)=>n+o.w,0);
 const o=list.find(o=>(x-=o.w)<0)||list[0]||mix(1,0,0,1);
 return S.groups[key]=['Thug','Leader','Archer'].flatMap(k=>Array(o[k]).fill(k));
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
}
function act(cost,msg){S.t+=cost;if(L.threat&&S.t-cost<11.999){if(L.threat==='bear'||forced()||loot())return fight(msg);}site(msg)}
const leave=f=>()=>L.threat&&light()&&(L.threat==='bear'||forced()||loot())?fight('You cannot slip past.'):f();
function site(msg){const q=L.prey[0],search=L.type==='Forage site',full=over()>12;
 show(full?`${msg}\nYour pack is too full to carry. Drop something before you leave.`:[msg,L.type==='Water Way'&&!(H.rod&&S.lines)&&'Fishing needs a rod and a line.',L.prey.length&&!(hasBow()&&S.iron+H.farrows>0)&&'Hunting needs a bow and arrows.',slowNote()].filter(Boolean).join('\n'),[
  ...L.prey.map((q,i)=>fits(PREY[q.q][L.perfect?'sp':'st'])&&hasBow()&&S.iron+H.farrows>0&&[`Stalk the ${q.q}${L.prey.filter(o=>o.q===q.q).length>1?` (${i+1})`:''}`,()=>{L.prey.splice(i,1);L.prey.unshift(q);S.t+=PREY[q.q][L.perfect?'sp':'st'];const aim=L.bonus+(q.loose?.2:0);L.bonus=0;hunt(q.q,{hits:q.hits,aim,close:false},`A ${q.q} is in range.`)}]),
  search&&['Forage',()=>L.searches>=3?site('This site is picked clean.'):!fits(.5)?site('There is not enough daylight left to forage.'):forage()],
  L.type==='Water Way'&&fits(1)&&S.lines>0&&H.rod>0&&['Cast a line',cast],
  !L.fire&&H.wood>=1&&['Build a campfire (1 wood)',()=>{H.wood-=1;L.fire=true;act(.5,'The fire catches.')}],
  L.fire&&H.raw>0&&fits(.5)&&['Cook your catch',chooseCook],
  fits(.5)&&S.salt>0&&H.raw+H.ready>H.salted&&['Salt your meat and fish',chooseSalt],
  MAKE.some(craftable)&&['Craft',craft],
  S.t>=8.999&&['Sleep',()=>L.threat&&!light()?fight('As you settle down to sleep, you are attacked.'):leave(sleepPrompt)()],
  !full&&['Move on',leave(moveOn)]])}
function forage(){const n=L.searches++;(S.searched||={})[L.key]=L.searches;const before={...H},got={};
 const add=(k,v)=>{if(v){H[k]+=v;got[k]=(got[k]||0)+v}};
 for(let i=0;i<2;i++){const w=['wood','fibre','shoots','flint'][R()*4|0];add(w,w==='flint'?(ch([.5,.35,.2][n])?1:0):[2,1,1][n])}
 if(ch(.25))add('fruit',1);if(ch(.05))add('gold',1);
 const names={fibre:'plant fibre',shoots:'straight shoots'},parts=Object.entries(got).map(([k,v])=>`${ICON[k]} ${v} ${names[k]||k}`),last=parts.pop();
 const m=last?`You gather ${parts.length?parts.join(', ')+' and ':''}${last}.`:'You find nothing.';fit(before,()=>act(.5,m),m)}
function cast(){S.t+=1;const bait=H.bait>0;if(bait)H.bait--;if(!bait&&!ch(.6))return act(0,'No bite.');
 const big=ch(.3);show(`A ${big?'large':'small'} fish bites.`,[['Reel in',()=>{if(ch(big?.35:.1)){S.lines--;act(0,'The line breaks.')}else{const before={...H};H.raw+=big?1:.5;fit(before,()=>act(0,'Landed.'),'Landed.')}}],['Let go',()=>act(0,'You let it go.')]])}
function hunt(q,h,msg){const p=PREY[q],need=q==='duck'?1:p.h-U.barbs,done=m=>{L.prey.shift();act(0,m+wear())};
 const charge=()=>show('The boar charges!',[armed()&&['Strike',()=>{S.used=true;if(ch(odds(weapon()))){h.hits+=dmg();check('Your strike lands.')}else if(!hurt())hunt(q,h,'You are hurt.')}],['Flee',()=>{if(ch(fleeOdds(.7)))flee();else if(!hurt())hunt(q,h,'You are hurt.')}]]);
 const check=m=>{if(h.hits>=need){const before={...H},found=`The ${q} is down: ${p.m} meals.`;H.raw+=p.m;q==='duck'?H.feathers++:H.hide++;return fit(before,()=>done(found),found)}hunt(q,h,m)};
 show(msg,[hasBow()&&S.iron+H.farrows>0&&['Shoot',()=>{const free=S.iron>0;free?S.iron--:H.farrows--;
   const hit=ch(Math.min(.9,p.p+h.aim+U.bow/10));h.aim+=.1;
   if(hit){h.hits++;free?S.iron++:H.farrows++;if(h.hits>=need)return check()}else if(ch(p.flee)){S.loose={q,hits:h.hits,loose:true};return done('It escapes.')}
   if(q==='boar'&&ch(.3))return charge();check(hit?'A hit.':'A miss.')}],
  !h.close&&fits(1)&&['Close in',()=>{h.close=true;h.aim+=.2;S.t+=1;if(ch(.2))return q==='boar'?charge():done(`You spook the ${q}.`);hunt(q,h,'You creep closer.')}],
  ['Break off',()=>done('You let it be.')]])}
