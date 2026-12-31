// Fight rules. Shared by the game and fight-test.html. No game variables in here.
const FX=(()=>{
const OPTS={health:[10,8,6,4,2],weapon:['Sharp spear','Blunt spear','Steel Sword','No spear'],arrows:['No bow',...Array.from({length:10},(_,i)=>i?`${i+1} arrows`:'1 arrow')],bow:['Standard','Superior'],armour:['None','Hide armour','Plate Armour'],shield:['No shield','Shield'],hunger:['Fed','Hungry'],pack:['Comfortable','Laden','Overloaded']};
// h is how often a heavy attack is chosen (%). Every value here can be changed in Settings.
const base={chip:1,quickOn:true,heavyOn:true,noRepeat:true,block:true,range:false,aim:false,reload:false};
const KINDS={Thug:{...base,hp:3,quick:2,heavy:4,h:45,heavyOn:false},Brute:{...base,hp:4,quick:2,heavy:4,h:45},Archer:{...base,hp:2,quick:2,heavy:3,h:50,block:false,range:true,aim:true,reload:true},Leader:{...base,hp:6,quick:2,heavy:4,h:40,flee:50,gold:3},Shieldbearer:{hp:3},Bear:{...base,hp:12,quick:3,heavy:6,h:45},Boar:{...base,hp:5,quick:2,heavy:4},Deer:{...base,hp:4},Duck:{...base,hp:1},Hare:{...base,hp:1}};
const GROUPS={'1 bandit':['Thug'],'2 bandits':['Thug','Archer'],'2 thugs':['Thug','Thug'],'2 archers':['Archer','Archer'],'3 bandits':['Leader','Thug','Archer'],'2 thugs + 1 archer':['Thug','Thug','Archer'],'1 thug + 2 archers':['Thug','Archer','Archer'],Bear:['Bear'],Boar:['Boar'],Deer:['Deer'],Duck:['Duck'],Hare:['Hare']};
// Tuning: chance a defence works.
// Hidden critical chance, taken out of the full-hit odds.
const CRIT=.1;
// Damage as [weak or miss, hit, critical].
function dmg(f,a,t){const w=a==='shoot'?'arrow':f.c.weapon==='Blunt spear'?'blunt':f.c.weapon==='Steel Sword'?'sword':'sharp';return['Weak','Hit','Crit'].map(k=>f.r[w+k]);}
// The Archer must reload after a shot. Being off balance also uses up that turn.
// An Archer's heavy attack is an aimed shot: one turn taking aim (any damage stops it), then it fires.
const QUARRY={Deer:1,Duck:1,Hare:1};
const game=e=>!!(QUARRY[e.kind]||e.kind==='Boar');
const isQ=e=>!!(QUARRY[e.kind]||e.unaware);
function intent(e){const k=KINDS[e.kind];if(isQ(e)){e.intent=e.spooked?'spooked':'unaware';return;}if(e.kind==='Boar'){e.intent=e.open?'open':e.back?'heavy':'quick';e.open=false;return;}if(e.aiming){e.aiming=false;e.intent='heavy';e.needQuick=true;e.shot=true;e.open=false;return;}
 const heavy=k.heavyOn&&!(k.noRepeat&&k.quickOn&&e.needQuick);
 e.intent=e.open?'open':k.reload&&e.shot?'reload':heavy&&(!k.quickOn||Math.random()*100<k.h)?'heavy':k.quickOn?'quick':'wait';
 if(k.aim&&e.intent==='heavy'){e.intent='aim';e.aiming=true;}
 // A heavy must be followed by a quick before the next one. A broken aim does not count.
 if(e.intent==='heavy')e.needQuick=true;else if(e.intent==='quick')e.needQuick=false;e.shot=e.intent==='heavy'||e.intent==='quick';e.open=false;}
// Matching enemies get letters. A second Archer starts reloading, so the two take turns.
// Opponents are a count of each troop, set with sliders.
const TROOPS={leader:'Leader',thug:'Thug',brute:'Brute',archer:'Archer',shieldbearer:'Shieldbearer',bear:'Bear',boar:'Boar',deer:'Deer',duck:'Duck',hare:'Hare'};
function makeFoes(c){return Object.entries(TROOPS).flatMap(([key,kind])=>{const n=+c[key]||0;return Array.from({length:n},(_,i)=>({kind,back:kind==='Boar',layer:QUARRY[kind]?0:undefined,letter:n>1?' '+'ABCDEF'[i]:'',shot:kind==='Archer'&&i%2===1,hp:KINDS[kind].hp,max:KINDS[kind].hp}));});}
function newFight(c){const r=JSON.parse(JSON.stringify(RULES)),max=c.hunger==='Hungry'?r.hungry:r.fed;const f={r,c,hp:+c.health,max,st:max,arrows:parseInt(c.arrows)||0,blood:false,over:'',history:[],turn:null,log:'Read their intent, then choose.',fx:[],foes:makeFoes(c)};f.far=f.foes.some(e=>KINDS[e.kind].range);f.ambush=f.foes.some(e=>game(e))&&f.foes.some(e=>!game(e));for(const e of f.foes)if(e.kind==='Boar'){e.unaware=true;e.back=false;e.layer=0;}f.foes.forEach(intent);lineUp(f);f.foes.forEach(e=>e.wait=true);deploy(f,true);cover(f);return f;}
const alive=f=>f.foes.filter(e=>e.hp>0&&!e.wait);
// The line: a Leader, two others, a Leader, two others... Shieldbearers are paired first (Leaders, then spread among the rest).
function lineUp(f){const ids=f.foes.map((e,i)=>i),of=k=>ids.filter(i=>f.foes[i].kind===k),bearers=of('Shieldbearer'),
  leaders=of('Leader'),others=ids.filter(i=>!['Leader','Shieldbearer'].includes(f.foes[i].kind)),order=[];
 while(leaders.length||others.length){if(leaders.length)order.push(leaders.shift());order.push(...others.splice(0,2));}
 const first=f.r.leaderFirst?order.filter(i=>f.foes[i].kind==='Leader').slice(0,bearers.length):[],rest=order.filter(i=>!first.includes(i)),
  k=Math.min(bearers.length-first.length,rest.length),wards=[...first,...Array.from({length:k},(_,j)=>rest[Math.floor((j+.5)*rest.length/k)])];
 wards.forEach((w,j)=>{const b=f.foes[bearers[j]];b.ward=w;b.atRange=f.foes[w].kind==='Archer';});
 f.queue=order.flatMap(i=>[i,...bearers.filter(b=>f.foes[b].ward===i)]).concat(bearers.slice(wards.length));}
const wardOf=(f,e)=>e.kind==='Shieldbearer'&&f.foes[e.ward]?.hp?f.foes[e.ward]:null;
const bearersOf=(f,w)=>f.foes.filter(b=>b.kind==='Shieldbearer'&&b.hp&&f.foes[b.ward]===w);
// Three places per rank. A Shieldbearer and the one he covers share a place.
function deploy(f,start){for(const i of f.queue){const e=f.foes[i];if(isQ(e)){if(e.hp)e.wait=false;continue;}if(!e.wait||!e.hp||f.ambush||wardOf(f,e))continue;const rank=!!far(f,e);
  if(alive(f).filter(o=>!isQ(o)&&!wardOf(f,o)&&!!far(f,o)===rank).length>=3)continue;
  for(const o of[e,...bearersOf(f,e)]){o.wait=false;o.aiming=false;if(!start)o.intent='arrive';}}}
// Close in: up to two Archers come forward, and no more units leave the front than Archers arrive.
function closeIn(f){for(const e of alive(f).filter(isQ)){e.layer=Math.min(2,e.layer+1);if(!e.spooked&&Math.random()*100<f.r.spookChance){e.spooked=e.fresh=true;f.turn.top.push(`${nm(e)} is spooked.`);}}
 const heads=alive(f).filter(e=>!wardOf(f,e)&&!isQ(e)),front=heads.filter(e=>!far(f,e)),back=heads.filter(e=>far(f,e)),
  x=e=>{const p=f.pos?.[f.foes.indexOf(e)];return p?p.x+p.w/2:0;};front.sort((a,b)=>x(a)-x(b));
 const main=front.find(e=>e.kind==='Leader')||front[front.length===3?1:front.length-1],coming=back.slice(0,2);
 const leaving=front.filter(e=>e!==main).sort((a,b)=>(a.kind==='Leader')-(b.kind==='Leader')).slice(0,Math.max(0,front.length+coming.length-3));
 for(const e of[...back.slice(2),...leaving])for(const o of[e,...bearersOf(f,e)]){o.wait=true;const i=f.foes.indexOf(o);f.queue=[i,...f.queue.filter(q=>q!==i)];if(f.pos)delete f.pos[i];}
 if(heads.length)f.far=false;f.centre=main?f.foes.indexOf(main):null;}
// A Shieldbearer covers itself and one ally. It spends a turn exposed when that ally is gone.
function cover(f){const bearers=alive(f).filter(e=>e.kind==='Shieldbearer');
 for(const b of bearers){const w=f.foes[b.ward];if(w&&w.hp){b.intent='cover';continue;}
  if(w){b.ward=null;b.intent='moving';continue;}
  const taken=bearers.map(x=>x.ward),next=alive(f).filter(e=>e.kind!=='Shieldbearer'&&!taken.includes(f.foes.indexOf(e)));
  const ally=(f.r.leaderFirst&&next.find(e=>e.kind==='Leader'))||next[Math.random()*next.length|0];
  if(ally){b.ward=f.foes.indexOf(ally);b.atRange=ally.kind==='Archer';}b.intent='cover';}}
const covered=(f,e)=>e.kind==='Shieldbearer'?e.intent!=='moving':alive(f).some(b=>b.kind==='Shieldbearer'&&b.intent!=='moving'&&f.foes[b.ward]===e);
const penalty=f=>f.c.hunger==='Hungry'?.15:0;
const odds=(f,a,t)=>a==='strike'?f.r.strikeChance/100-penalty(f):a==='shoot'?(t?.chase===2||t?.layer===0?f.r.shootFleeChance:t&&far(f,t)?f.r.shootRangeChance:f.r.shootChance)/100-penalty(f):fleeOdds(f);
// Only standing, balanced enemies make it harder to get away.
function fleeOdds(f){if(f.fleeFailed)return 1;const n=alive(f).filter(e=>e.intent!=='open'&&!isQ(e)).length,c=n?Math.min(100,Math.ceil(f.r.fleeClear*(f.r.fleeMult/100)**n/5-1e-9)*5):f.r.fleeClear;return Math.min(1,Math.max(0,c/100-penalty(f)-['Comfortable','Laden','Overloaded'].indexOf(f.c.pack)*.1));}
// Adjustable values. To add one, put it here and give it a line in SETTINGS further down.
const RULES={strike:2,dodge:1,guard:1,shoot:0,flee:1,close:1,power:3,regen:0,restGain:4,killGain:1,fed:6,hungry:4,powerCrit:25,strikeChance:80,shootChance:100,shootRangeChance:75,shootFleeChance:60,spookChance:30,guardChance:75,shieldChance:100,shieldUse:0,shieldHeavy:2,shieldMin:2,shieldChip:true,leaderFirst:true,dodgeChance:75,dodgeFailDamage:50,sharpWeak:1,sharpHit:2,sharpCrit:3,bluntWeak:0,bluntHit:1,bluntCrit:2,swordWeak:2,swordHit:3,swordCrit:4,quickDmg:2,heavyDmg:4,arrowWeak:0,arrowHit:2,arrowCrit:3,fleeClear:100,fleeMult:80,autoFlee:3,sureFlee:true};
// Every enemy except the Bear reads its attack damage from the shared settings.
const SHARED=['Thug','Brute','Archer','Leader'];
for(const name of SHARED)for(const key of['quick','heavy'])Object.defineProperty(KINDS[name],key,{get:()=>RULES[key+'Dmg'],enumerable:true});
const shielded=f=>f.c.shield==='Shield';
function costOf(f,a){return a==='rest'||a==='pay'?0:(f.r[a]||0)+(a==='guard'&&shielded(f)?f.r.shieldUse:0);}
// Archers start at range. One Close in move reaches all of them.
const far=(f,e)=>isQ(e)?e.layer<2:e.back||f.far&&(KINDS[e.kind].range||e.atRange);
function can(f,a,i){if(f.over||f.st<costOf(f,a))return false;const running=f.foes[i]?.chase===2;
 if(running&&(a==='strike'||a==='power'))return false;if(!alive(f).length)return a==='rest'||(a==='shoot'&&running&&f.arrows>0);if((a==='strike'||a==='shoot')&&f.foes[i]?.hp&&covered(f,f.foes[i]))return false;if(a==='strike'||a==='power')return f.c.weapon!=='No spear'&&!(f.foes[i]&&far(f,f.foes[i]));if(a==='close')return alive(f).some(e=>far(f,e)&&(isQ(e)||f.c.weapon!=='No spear'));if(a==='shoot')return f.arrows>0;if(a==='pay')return !f.ambush&&!f.foes.every(e=>QUARRY[e.kind])&&!+f.c.bear&&!+f.c.boar&&!f.blood;return true;}
function damage(f,e,n){if(e.intent==='open')n*=2;if(n)e.struck=true;e.hp=Math.max(0,e.hp-n);if(e.aiming){e.aiming=false;if(e.hp)f.turn.top.push(`${nm(e)}’s aim is broken.`);}f.fx.push([f.foes.indexOf(e),n]);f.blood=true;
 if(!e.hp)f.st=Math.min(f.max,f.st+f.r.killGain);
 if(!e.hp&&e.kind==='Leader')routed(f,e);}
// A set share of the others flee, picked at random. Any fraction left over is rolled for one more.
function routed(f,leader){const men=alive(f).filter(o=>o.kind!=='Bear'&&o.kind!=='Boar'&&!QUARRY[o.kind]),share=men.length*KINDS.Leader.flee/100;let n=Math.floor(share)+(Math.random()<share%1?1:0);
 // The dead Leader's shield guard always runs first, and counts toward the share.
 const guard=KINDS.Leader.flee?men.findIndex(o=>o.kind==='Shieldbearer'&&f.foes[o.ward]===leader):-1;if(guard>=0)n=Math.max(1,n);
 let next=guard;while(n-->0&&men.length){const[o]=men.splice(next>=0?next:Math.random()*men.length|0,1);next=-1;runAway(f,o);}}
const nm=e=>e.kind+e.letter;
function runAway(f,e){e.left=e.hp;e.hp=0;e.ran=true;e.chase=1;e.wait=false;f.turn.top.push(`${nm(e)} flees.`);}
const runners=f=>f.foes.filter(e=>e.chase===2);
const ACT_NAMES={strike:'Strike',power:'Power strike',shoot:'Shoot',guard:'Guard',dodge:'Dodge',rest:'Catch breath',flee:'Flee',pay:'Pay them',close:'Close in'};
function act(f,a,i){if(!can(f,a,i))return f;f.turn={act:a==='guard'&&shielded(f)?'Shield':ACT_NAMES[a],top:[],bottom:[],total:0};f.log='';resolve(f,a,i);
 Object.assign(f.turn,{hp:f.hp,st:f.st,end:f.log});f.history.push(f.turn);return f;}
function resolve(f,a,i){f.fx=[];f.st-=costOf(f,a);let t=f.foes[i];if(!t||t.wait||(!t.hp&&t.chase!==2))t=alive(f)[0];const gone=runners(f);const top=f.turn.top;
 if(a!=='flee')f.fleeFailed=false;
 if(a==='pay'){f.over='paid';top.push('You hand over half your haul.');return;}
 if(a==='flee'){if(Math.random()<odds(f,a)){f.over='fled';top.push('You get away.');return;}f.fleeFailed=f.r.sureFlee;top.push('You fail to break away.'+(f.r.sureFlee?' Flee next turn and you will get away.':''));}
 // A Superior bow looses two arrows, each with its own roll. The second is kept if the first finishes the job.
 const shots=a==='shoot'&&f.c.bow==='Superior'?Math.min(2,f.arrows):1;
 for(let s=0;s<shots;s++){if(s&&!(t.hp||t.chase===2))break;
 if(a==='shoot'&&t.chase===2){f.arrows--;const hit=dmg(f,a,t)[Math.random()<odds(f,a,t)?1:0];
  if(hit){t.chase=0;t.ran=false;t.left=0;f.fx.push([f.foes.indexOf(t),hit]);top.push(`You bring down ${nm(t)} as they run.`);}else top.push(`Your arrow misses ${nm(t)}.`);}
 else if(a==='strike'||a==='power'||a==='shoot'){if(a==='shoot')f.arrows--;const r=Math.random(),tier=r<(a==='power'?f.r.powerCrit/100:CRIT)&&f.c.hunger!=='Hungry'?2:a==='power'||r<odds(f,a,t)?1:0,n=dmg(f,a,t)[tier],open=t.intent==='open';
  const tags=n?[tier===0&&'weak',tier===2&&'critical',open&&'off balance, doubled'].filter(Boolean):['miss'];
  top.push(`${open?n*2:n} damage inflicted on ${nm(t)}${tags.length?` (${tags.join(', ')})`:''}`);
  if(n){damage(f,t,n);if(!t.hp)top.push(`${nm(t)} goes down.`);}
  if(isQ(t)){const scare=e=>{if(e.hp&&!e.spooked){e.spooked=e.fresh=true;top.push(`${nm(e)} is spooked.`);}};scare(t);
   if(n){t.fresh=false;alive(f).filter(isQ).forEach(scare);}}}
 }
 if(a==='guard')top.push(shielded(f)?'You raise your shield.':'You guard.');
 if(a==='dodge')top.push('You dodge.');
 if(a==='close'){closeIn(f);top.push(alive(f).some(isQ)?'You creep closer.':'You run in on the archers, unable to defend.');}
 if(a==='rest'){f.st=Math.min(f.max,f.st+f.r.restGain);top.push('You catch your breath.');}
 if(f.foes.every(e=>!e.hp||e.kind==='Shieldbearer'))for(const e of alive(f))runAway(f,e);
 let taken=0;
 const line=(n,e,tag)=>f.turn.bottom.push(`${n} damage taken from ${nm(e)} (${tag})`);f.turn.hits=[];
 for(const e of alive(f)){
  if(isQ(e))continue;
  const idle={open:'off balance',wait:'holding back',aim:e.aiming?'taking aim':'loses the shot',reload:'reloading',cover:'covering',moving:'moving',arrive:'arriving'}[e.intent];
  if(idle){line(0,e,idle);continue;}
  let n=KINDS[e.kind][e.intent],how='';
  if(a==='guard'&&shielded(f)){
   if(e.intent==='heavy'&&f.st<f.r.shieldMin)how='too tired to hold the shield';
   else if(e.intent==='heavy'){n=Math.ceil(n/2);const d=Math.min(f.st,f.r.shieldHeavy);f.st-=d;how=`shield halved it, ${d} stamina drained`;}
   else if(Math.random()<f.r.shieldChance/100){n=f.r.shieldChip?KINDS[e.kind].chip||0:0;e.open=e.kind!=='Archer';how=e.open?'shield blocked, leaves them off balance':'shield blocked';}
   else how='gets past your shield';}
  else if(a==='guard'&&!KINDS[e.kind].block)how="can't be blocked";
  else if(a==='guard'){if(e.intent==='heavy'){n=Math.ceil(n/2);how='half blocked';}
   else if(Math.random()<f.r.guardChance/100){n=KINDS[e.kind].chip||0;e.open=true;how='blocked, leaves them off balance';}
   else how='gets past your guard';}
  if(a==='dodge'){if(e.intent!=='heavy')how='too quick to dodge';
   else if(Math.random()<f.r.dodgeChance/100){n=0;const shot=KINDS[e.kind].aim;e.open=!shot;how=shot?'dodged':'dodged, leaves them off balance';}
   else {n=Math.ceil(n*f.r.dodgeFailDamage/100);how='dodge failed';}}
  const tags=[KINDS[e.kind].aim&&e.intent==='heavy'?'aimed shot':e.kind==='Boar'&&e.intent==='heavy'?'charge':e.intent,how];
  if(n&&f.c.armour==='Hide armour'&&n>1){n--;tags.push('armour stopped 1');}
  if(n&&f.c.armour==='Plate Armour'){n--;tags.push('plate stopped 1');}
  taken+=n;f.turn.hits.push([n,nm(e),how]);line(n,e,tags.filter(Boolean).join(', '));}
 f.turn.total=taken;
 if(taken){f.hp=Math.max(0,f.hp-taken);f.blood=true;f.fx.push(['me',taken]);}
 for(const e of f.foes.filter(e=>e.kind==='Boar')){if(e.back&&e.intent==='heavy')e.back=false;else if(e.struck&&e.hp){e.back=true;e.open=false;f.turn.top.push(`${nm(e)} falls back to charge again.`);}e.struck=false;}
 for(const e of alive(f).filter(e=>e.unaware&&(e.spooked||e.struck))){e.unaware=e.spooked=e.struck=e.open=false;e.layer=undefined;e.back=true;f.turn.top.push(`${nm(e)} turns to charge.`);}
 for(const e of alive(f).filter(e=>e.spooked)){if(e.fresh)e.fresh=false;else if(e.layer>0)e.layer--;else{e.left=e.hp;e.hp=0;e.ran=true;e.wait=true;f.turn.top.push(`${nm(e)} escapes.`);}}
 for(const e of gone)e.chase=0;for(const e of f.foes)if(e.chase===1)e.chase=2;
 if(f.ambush&&f.foes.some(e=>game(e)&&(e.spooked||e.kind==='Boar'&&!e.unaware))){f.ambush=false;f.turn.top.push('The noise draws company.');}
 if(f.ambush&&!f.foes.some(e=>game(e)&&e.hp))for(const e of f.foes.filter(e=>!game(e))){e.absent=true;e.hp=0;}
 if(!f.hp)f.over='lost';else if(!f.foes.some(e=>e.hp>0)&&!(f.arrows&&runners(f).length)){f.over='won';for(const e of runners(f))e.chase=0;f.log=f.hostLoot?'':reward(f);}else{f.st=Math.min(f.max,f.st+f.r.regen);alive(f).filter(e=>e.kind!=='Shieldbearer').forEach(intent);deploy(f);cover(f);}}
function reward(f){const out=[],men=f.foes.filter(e=>!e.absent&&e.kind!=='Bear'&&e.kind!=='Boar'&&!QUARRY[e.kind]),bears=f.foes.filter(e=>!e.absent&&e.kind==='Bear').length,boars=f.foes.filter(e=>e.kind==='Boar').length;
 const game=f.foes.filter(e=>QUARRY[e.kind]),got=game.filter(e=>!e.ran);
 if(game.length)out.push(got.length?`You take meat from the ${got.map(e=>nm(e).toLowerCase()).join(', ')}.`:'The quarry got away.');
 if(boars)out.push(`You take ${boars===1?'the boar meat':'meat from '+boars+' boars'}.`);
 if(bears)out.push(`You take ${bears===1?'the bear pelt':bears+' bear pelts'}.`);
 if(men.length){const gold=men.filter(e=>!e.ran).reduce((n,e)=>n+(KINDS[e.kind].gold??1),0),loot=['3 arrows','2 cord','2 salt','a spear','nothing extra'];out.push(`You win ${gold} gold and ${loot[Math.random()*loot.length|0]}.`);}
 return out.join(' ');}
function auto(f){let[a,i]=plan(f);const t=f.foes[i];
 if(a==='strike'&&can(f,'power',i)&&(t.hp<=dmg(f,'strike',t)[1]*(t.intent==='open'?2:1)||f.st>=costOf(f,'power')+2))a='power';
 return can(f,a,i)?[a,i]:['rest',0];}
const usePower=f=>f.c.weapon!=='No spear';
// Who to go after: an exposed Shieldbearer, then anyone unshielded, then the quicker kill behind the shield.
function target(f){const all=f.foes.map((e,i)=>i).filter(i=>f.foes[i].hp),F=i=>f.foes[i];
 let pool=all.filter(i=>!far(f,F(i))||(!covered(f,F(i))&&f.arrows>0));if(!pool.length)pool=all;
 const low=a=>[...a].sort((x,y)=>F(x).hp-F(y).hp)[0],moving=pool.find(i=>F(i).intent==='moving');if(moving!==undefined)return moving;
 const free=pool.filter(i=>!covered(f,F(i)));if(free.length)return free.find(i=>F(i).intent==='open')??low(free);
 const hits=i=>Math.ceil(F(i).hp/Math.max(1,dmg(f,'power',F(i))[1])),bearer=low(pool.filter(i=>F(i).kind==='Shieldbearer')),ally=low(pool.filter(i=>F(i).kind!=='Shieldbearer'));
 return ally!==undefined&&(bearer===undefined||hits(ally)<=hits(bearer))?ally:bearer??low(pool);}
function plan(f){const run=f.foes.findIndex(e=>e.chase===2);
 if(run>=0&&!alive(f).some(e=>e.intent==='quick'||e.intent==='heavy')&&can(f,'shoot',run))return['shoot',run];
 if(!alive(f).length)return['rest',0];
 if(f.hp<=f.r.autoFlee&&can(f,'flee')&&odds(f,'flee')>=.5)return['flee',0];
 const es=alive(f),others=es.filter(e=>e.kind!=='Archer'),sum=k=>es.filter(e=>e.intent===k&&!(k==='quick'&&!KINDS[e.kind].block&&!shielded(f))).reduce((n,e)=>n+KINDS[e.kind][k],0),q=sum('quick'),h=sum('heavy');
 if((f.c.weapon==='No spear'&&!f.arrows)||(!usePower(f)&&es.every(e=>covered(f,e))))return[can(f,'flee')?'flee':'guard',0];
 const attack=i=>{const e=f.foes[i],a=(covered(f,e)?['power']:['strike','shoot']).find(a=>can(f,a,i));return a?[a,i]:far(f,e)&&can(f,'close')?['close',0]:null;};
 if(!f.arrows&&can(f,'close')&&others.every(e=>e.intent==='open'))return['close',0];
 const aim=f.foes.findIndex(e=>e.hp&&e.intent==='aim');if(aim>=0){const a=attack(aim);if(a&&a[0]!=='close'&&dmg(f,a[0],f.foes[aim])[1]>=f.foes[aim].hp)return a;}
 // Too tired to hold the shield against a heavy: dodge it, or rest if nothing else is coming.
 const hold=!shielded(f)||f.st-costOf(f,'guard')>=f.r.shieldMin;
 if(h&&!hold){if(can(f,'dodge'))return['dodge',0];if(!q)return['rest',0];}
 const open=f.foes.findIndex(e=>e.hp&&e.intent==='open');
 if(open>=0&&(q+h<=2||f.st>=3)){const a=attack(open);if(a)return a;}
 if(h>q&&can(f,'dodge'))return['dodge',0];
 if(q)return['guard',0];
 return attack(target(f))||[h&&hold&&can(f,'guard')?'guard':'rest',0];}
function simulate(c,n=1000){let win=0,fled=0,lost=0,stuck=0,hp=0;for(let i=0;i<n;i++){const f=newFight(c);for(let r=0;r<80&&!f.over;r++)act(f,...auto(f));if(f.over==='won'){win++;hp+=f.c.health-f.hp}else if(f.over==='fled')fled++;else if(f.over==='lost')lost++;else stuck++;}return{win:win/n,fled:fled/n,lost:lost/n,stuck:stuck/n,cost:win?hp/win:0};}
// One line per setting: [heading, label, object, key]. A true/false value becomes a tick box.
const SETTINGS=[
 ...[['strike','Strike cost'],['dodge','Dodge cost'],['guard','Guard cost'],['shoot','Shoot cost'],['flee','Flee cost'],['close','Close in cost'],['regen','Recovery per turn'],['restGain','Catch breath gain'],['killGain','Gain per kill'],['fed','Maximum, fed'],['hungry','Maximum, hungry']].map(([k,l])=>['Stamina',l,RULES,k]),
 ...[['strikeChance','Strike success chance %'],['shootChance','Shoot success chance %'],['shootRangeChance','Shoot chance at range %'],['shootFleeChance','Shoot chance at fleeing %'],['spookChance','Quarry spook chance %'],['guardChance','Guard success chance %'],['shieldChance','Shield block chance %'],['dodgeChance','Dodge success chance %'],['dodgeFailDamage','Damage on failed dodge %']].map(([k,l])=>['Move success',l,RULES,k]),
 ['Shield','Extra stamina to guard with shield',RULES,'shieldUse'],['Shield','Stamina drained per heavy blocked',RULES,'shieldHeavy'],['Shield','Minimum stamina to block a heavy',RULES,'shieldMin'],['Shield','Blocked quick attacks do chip damage',RULES,'shieldChip'],
 ['Shieldbearer','Prioritise Leader',RULES,'leaderFirst'],
 ...[['sharp','Sharp spear'],['blunt','Blunt spear'],['sword','Steel Sword'],['arrow','Arrow']].flatMap(([w,name])=>[['Weak','weak or miss'],['Hit','hit'],['Crit','critical']].map(([k,l])=>[`${name} damage`,`${name}, ${l}`,RULES,w+k])),
 ['Enemy damage','Quick damage',RULES,'quickDmg'],['Enemy damage','Heavy damage',RULES,'heavyDmg'],
 ['Fleeing','Guaranteed on the turn after a failed attempt',RULES,'sureFlee'],['Fleeing','Chance, no balanced enemies %',RULES,'fleeClear'],['Fleeing','Multiplier per balanced enemy %',RULES,'fleeMult'],['Fleeing','Auto-player flees at health',RULES,'autoFlee'],
 ['Power strike','Stamina cost',RULES,'power'],['Power strike','Critical chance %',RULES,'powerCrit'],
 ...Object.entries(KINDS).flatMap(([name,k])=>[['hp','Health'],['quickOn','Quick attack on'],['quick','Quick damage'],['heavyOn','Heavy attack on'],['heavy','Heavy damage'],['h','Heavy frequency %'],['noRepeat','Quick attack needed between heavies'],['block','Quick and heavy can be guarded'],['chip','Damage through a guard'],['range','Starts at range'],['aim','Aims before heavy'],['reload','Reloads after attacking'],['flee','Allies flee on death %'],['gold','Gold for killing']].filter(([key])=>key in k).map(([key,l])=>[name,l,k,key]))];
return{OPTS,TROOPS,QUARRY,GROUPS,KINDS,SHARED,RULES,SETTINGS,newFight,act,can,odds,costOf,far,covered,alive,isQ,nm,shielded,dmg,damage,deploy,cover,simulate};
})();
