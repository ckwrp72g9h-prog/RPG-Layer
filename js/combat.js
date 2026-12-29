function beaten(){delete S.wounds?.[L.key];L.threat=null;(S.threats||={})[L.key]=null;delete S.danger?.[L.key];}
const forced=()=>!!S.forced?.[L.key];
const odds=p=>Math.min(.9,Math.max(.05,p+(S.fed?.05:0)-(S.hungry?.15:0)));
const weapon=()=>.7,dmg=()=>H.spear?1:.5,armed=()=>H.sword+H.spear+H.blunt>0,hasBow=()=>U.bow||H.bow>0;
const strikeSurprise=.8;
function wear(){const used=S.used;S.used=false;if(!used||H.sword||!H.spear||!ch(.5))return'';H.spear--;H.blunt++;if(L&&L.snap.spear>0){L.snap.spear--;L.snap.blunt++}return' Your spear is blunted.'}
const fleeOdds=p=>odds(p-load()/10);
// ---- Fight engine (from the prototype) ----
const FX=(()=>{
const OPTS={foes:['1 bandit','2 bandits','2 thugs','2 archers','Random pair','3 bandits','2 thugs + 1 archer','1 thug + 2 archers','Bear'],health:[10,8,6,4,2],weapon:['Sharp spear','Blunt spear','Steel Sword','No spear'],arrows:['No bow','3 arrows','6 arrows'],armour:['None','Hide armour'],hunger:['Fed','Hungry'],pack:['Comfortable','Laden','Overloaded']};
// h is how often a heavy attack is chosen (%). Every value here can be changed in Settings.
const base={chip:1,quickOn:true,heavyOn:true,noRepeat:true,block:true,range:false,aim:false,reload:false};
const KINDS={Thug:{...base,hp:4,quick:2,heavy:4,h:45},Archer:{...base,hp:2,quick:2,heavy:3,h:50,block:false,range:true,aim:true,reload:true},Leader:{...base,hp:6,quick:2,heavy:4,h:40,flee:50},Bear:{...base,hp:12,quick:3,heavy:6,h:45}};
const GROUPS={'1 bandit':['Thug'],'2 bandits':['Thug','Archer'],'2 thugs':['Thug','Thug'],'2 archers':['Archer','Archer'],'3 bandits':['Leader','Thug','Archer'],'2 thugs + 1 archer':['Thug','Thug','Archer'],'1 thug + 2 archers':['Thug','Archer','Archer'],Bear:['Bear']};
// Tuning: chance a defence works.
// Hidden critical chance, taken out of the full-hit odds.
const CRIT=.1;
// Damage as [weak or miss, hit, critical].
function dmg(f,a,t){const w=a==='shoot'?'arrow':f.c.weapon==='Blunt spear'?'blunt':f.c.weapon==='Steel Sword'?'sword':'sharp';return['Weak','Hit','Crit'].map(k=>f.r[w+k]);}
// The Archer must reload after a shot. Being off balance also uses up that turn.
// An Archer's heavy attack is an aimed shot: one turn taking aim (any damage stops it), then it fires.
function intent(e){const k=KINDS[e.kind];if(e.aiming){e.aiming=false;e.intent='heavy';e.needQuick=true;e.shot=true;e.open=false;return;}
 const heavy=k.heavyOn&&!(k.noRepeat&&k.quickOn&&e.needQuick);
 e.intent=e.open?'open':k.reload&&e.shot?'reload':heavy&&(!k.quickOn||Math.random()*100<k.h)?'heavy':k.quickOn?'quick':'wait';
 if(k.aim&&e.intent==='heavy'){e.intent='aim';e.aiming=true;}
 // A heavy must be followed by a quick before the next one. A broken aim does not count.
 if(e.intent==='heavy')e.needQuick=true;else if(e.intent==='quick')e.needQuick=false;e.shot=e.intent==='heavy'||e.intent==='quick';e.open=false;}
// Matching enemies get letters. A second Archer starts reloading, so the two take turns.
function makeFoes(choice){const pairs=[['Thug','Thug'],['Thug','Archer'],['Archer','Archer']],kinds=choice==='Random pair'?pairs[Math.random()*3|0]:GROUPS[choice];
 return kinds.map((kind,i)=>{const dup=kinds.filter(k=>k===kind).length>1,second=dup&&kinds.indexOf(kind)!==i;return{kind,letter:dup?(second?' B':' A'):'',shot:second&&kind==='Archer',hp:KINDS[kind].hp,max:KINDS[kind].hp};});}
function newFight(c){const r=JSON.parse(JSON.stringify(RULES)),max=c.hunger==='Hungry'?r.hungry:r.fed;const f={r,c,hp:+c.health,max,st:max,arrows:parseInt(c.arrows)||0,blood:false,over:'',history:[],turn:null,log:'Read their intent, then choose.',fx:[],foes:makeFoes(c.foes)};f.far=f.foes.some(e=>KINDS[e.kind].range);f.foes.forEach(intent);return f;}
const alive=f=>f.foes.filter(e=>e.hp>0);
const penalty=f=>f.c.hunger==='Hungry'?.15:0;
const odds=(f,a)=>a==='strike'?f.r.strikeChance/100-penalty(f):a==='shoot'?f.r.shootChance/100-penalty(f):fleeOdds(f);
// Only standing, balanced enemies make it harder to get away.
function fleeOdds(f){if(f.fleeFailed)return 1;const n=alive(f).filter(e=>e.intent!=='open').length,c=n?f.r.fleeOne-(n-1)*f.r.fleePer:f.r.fleeClear;return Math.min(1,Math.max(0,c/100-penalty(f)-['Comfortable','Laden','Overloaded'].indexOf(f.c.pack)*.1));}
// Adjustable values. To add one, put it here and give it a line in SETTINGS further down.
const RULES={strike:2,dodge:1,guard:1,shoot:0,flee:1,close:1,power:3,regen:0,restGain:4,killGain:1,fed:6,hungry:4,powerOn:true,powerCrit:25,strikeChance:80,shootChance:75,guardChance:75,dodgeChance:75,dodgeFailDamage:50,sharpWeak:1,sharpHit:2,sharpCrit:3,bluntWeak:0,bluntHit:1,bluntCrit:2,swordWeak:2,swordHit:3,swordCrit:4,quickDmg:2,heavyDmg:4,arrowWeak:0,arrowHit:2,arrowCrit:3,fleeClear:95,fleeOne:75,fleePer:25,autoFlee:3,sureFlee:true};
// Every enemy except the Bear reads its attack damage from the shared settings.
const SHARED=['Thug','Archer','Leader'];
for(const name of SHARED)for(const key of['quick','heavy'])Object.defineProperty(KINDS[name],key,{get:()=>RULES[key+'Dmg'],enumerable:true});
function costOf(f,a){return a==='rest'||a==='pay'?0:f.r[a]||0;}
// Archers start at range. One Close in move reaches all of them.
const far=(f,e)=>f.far&&KINDS[e.kind].range;
function can(f,a,i){if(f.over||f.st<costOf(f,a))return false;if(a==='power'&&!f.r.powerOn)return false;if(a==='strike'||a==='power')return f.c.weapon!=='No spear'&&!(f.foes[i]&&far(f,f.foes[i]));if(a==='close')return f.c.weapon!=='No spear'&&alive(f).some(e=>far(f,e));if(a==='shoot')return f.arrows>0;if(a==='pay')return f.c.foes!=='Bear'&&!f.blood;return true;}
function damage(f,e,n){if(e.intent==='open')n*=2;e.hp=Math.max(0,e.hp-n);if(e.aiming){e.aiming=false;if(e.hp)f.turn.top.push(`${nm(e)}’s aim is broken.`);}f.fx.push([f.foes.indexOf(e),n]);f.blood=true;
 if(!e.hp)f.st=Math.min(f.max,f.st+f.r.killGain);
 if(!e.hp&&e.kind==='Leader')for(const o of alive(f))if(Math.random()*100<KINDS.Leader.flee){o.hp=0;o.ran=true;f.turn.top.push(`${nm(o)} flees.`);}}
const nm=e=>e.kind+e.letter;
const ACT_NAMES={strike:'Strike',power:'Power strike',shoot:'Shoot',guard:'Guard',dodge:'Dodge',rest:'Catch breath',flee:'Flee',pay:'Pay them',close:'Close in'};
function act(f,a,i){if(!can(f,a,i))return f;f.turn={act:ACT_NAMES[a],top:[],bottom:[],total:0};f.log='';resolve(f,a,i);
 Object.assign(f.turn,{hp:f.hp,st:f.st,end:f.log});f.history.push(f.turn);return f;}
function resolve(f,a,i){f.fx=[];f.st-=costOf(f,a);let t=f.foes[i];if(!t||!t.hp)t=alive(f)[0];const top=f.turn.top;
 if(a!=='flee')f.fleeFailed=false;
 if(a==='pay'){f.over='paid';top.push('You hand over half your haul.');return;}
 if(a==='flee'){if(Math.random()<odds(f,a)){f.over='fled';top.push('You get away.');return;}f.fleeFailed=f.r.sureFlee;top.push('You fail to break away.'+(f.r.sureFlee?' Flee next turn and you will get away.':''));}
 if(a==='strike'||a==='power'||a==='shoot'){if(a==='shoot')f.arrows--;const r=Math.random(),tier=r<(a==='power'?f.r.powerCrit/100:CRIT)&&f.c.hunger!=='Hungry'?2:a==='power'||r<odds(f,a)?1:0,n=dmg(f,a,t)[tier],open=t.intent==='open';
  const tags=n?[tier===0&&'weak',tier===2&&'critical',open&&'off balance, doubled'].filter(Boolean):['miss'];
  top.push(`${open?n*2:n} damage inflicted on ${nm(t)}${tags.length?` (${tags.join(', ')})`:''}`);
  if(n){damage(f,t,n);if(!t.hp)top.push(`${nm(t)} goes down.`);}}
 if(a==='guard')top.push('You guard.');
 if(a==='dodge')top.push('You dodge.');
 if(a==='close'){f.far=false;top.push('You run in on the archers, unable to defend.');}
 if(a==='rest'){f.st=Math.min(f.max,f.st+f.r.restGain);top.push('You catch your breath.');}
 let taken=0,chipped=false;
 const line=(n,e,tag)=>f.turn.bottom.push(`${n} damage taken from ${nm(e)} (${tag})`);
 for(const e of alive(f)){
  const idle={open:'off balance',wait:'holding back',aim:e.aiming?'taking aim':'loses the shot',reload:'reloading'}[e.intent];
  if(idle){line(0,e,idle);continue;}
  let n=KINDS[e.kind][e.intent],how='';
  if(a==='guard'&&!KINDS[e.kind].block)how="can't be blocked";
  else if(a==='guard'){if(e.intent==='heavy'){n=Math.ceil(n/2);how='half blocked';}
   else if(Math.random()<f.r.guardChance/100){n=chipped?0:KINDS[e.kind].chip||0;chipped=true;e.open=true;how='blocked, leaves them off balance';}
   else how='gets past your guard';}
  if(a==='dodge'){if(e.intent!=='heavy')how='too quick to dodge';
   else if(Math.random()<f.r.dodgeChance/100){n=0;const shot=KINDS[e.kind].aim;e.open=!shot;how=shot?'dodged':'dodged, leaves them off balance';}
   else {n=Math.ceil(n*f.r.dodgeFailDamage/100);how='dodge failed';}}
  const tags=[KINDS[e.kind].aim&&e.intent==='heavy'?'aimed shot':e.intent,how];
  if(n&&f.c.armour==='Hide armour'&&n>1){n--;tags.push('armour stopped 1');}
  taken+=n;line(n,e,tags.filter(Boolean).join(', '));}
 f.turn.total=taken;
 if(taken){f.hp=Math.max(0,f.hp-taken);f.blood=true;f.fx.push(['me',taken]);}
 if(!f.hp)f.over='lost';else if(!alive(f).length){f.over='won';f.log=reward(f);}else{f.st=Math.min(f.max,f.st+f.r.regen);alive(f).forEach(intent);}}
function reward(f){if(f.c.foes==='Bear')return 'You take the bear pelt.';const gold=f.foes.filter(e=>!e.ran).length,loot=['3 arrows','2 cord','2 salt','a spear','nothing extra'];return `You win ${gold} gold and ${loot[Math.random()*loot.length|0]}.`;}
function auto(f){let[a,i]=plan(f);const t=f.foes[i];
 if(a==='strike'&&can(f,'power',i)&&(t.hp<=dmg(f,'strike',t)[1]*(t.intent==='open'?2:1)||f.st>=costOf(f,'power')+2))a='power';
 return can(f,a,i)?[a,i]:['rest',0];}
function plan(f){if(f.hp<=f.r.autoFlee&&can(f,'flee')&&odds(f,'flee')>=.5)return['flee',0];
 const es=alive(f),others=es.filter(e=>e.kind!=='Archer'),sum=k=>es.filter(e=>e.intent===k&&!(k==='quick'&&!KINDS[e.kind].block)).reduce((n,e)=>n+KINDS[e.kind][k],0),q=sum('quick'),h=sum('heavy'),atk=can(f,'strike')?'strike':can(f,'shoot')?'shoot':null;
 if(!f.arrows&&can(f,'close')&&others.every(e=>e.intent==='open'))return['close',0];
 // Swap a strike on a distant Archer for an arrow, a reachable enemy or a run in.
 const hit=i=>{if(atk!=='strike'||!far(f,f.foes[i]))return[atk,i];if(can(f,'shoot'))return['shoot',i];if(others.length)return[atk,f.foes.indexOf(others[0])];return[can(f,'close')?'close':'guard',0];};
 const open=f.foes.findIndex(e=>e.hp&&e.intent==='open'),weak=f.foes.indexOf([...es].sort((a,b)=>a.hp-b.hp)[0]);
 if(!atk&&f.c.weapon==='No spear'&&!f.arrows)return[can(f,'flee')?'flee':'guard',0];
 const aim=f.foes.findIndex(e=>e.hp&&e.intent==='aim');if(aim>=0&&atk){const [a,i]=hit(aim);if(i===aim&&(a==='strike'||a==='shoot')&&dmg(f,a,f.foes[i])[1]>=f.foes[i].hp)return[a,i];}
 if(open>=0&&atk&&(q+h<=2||f.st>=3))return hit(open);
 if(h>q&&can(f,'dodge'))return['dodge',0];
 if(q)return['guard',0];
 return atk?hit(open>=0?open:weak):[h&&can(f,'guard')?'guard':'rest',0];}
function simulate(c,n=1000){let win=0,fled=0,lost=0,hp=0;for(let i=0;i<n;i++){const f=newFight(c);for(let r=0;r<80&&!f.over;r++)act(f,...auto(f));if(f.over==='won'){win++;hp+=f.c.health-f.hp}else if(f.over==='fled')fled++;else lost++;}return{win:win/n,fled:fled/n,lost:lost/n,cost:win?hp/win:0};}

return{newFight,act,can,odds,costOf,far,dmg,damage,KINDS,RULES,GROUPS,SHARED};})();
// ---- Fight in the game ----
const FIGHT_SAY={quick:'Quick attack',heavy:'Heavy blow coming',open:'Off balance: double damage',reload:'Reloading',wait:'Holding back',aim:'Taking aim: hit to stop it'};
function startFight(noPay){
 if(L.threat!=='bear')FX.GROUPS.enc=bandits(L.key);
 const f=FX.newFight({foes:L.threat==='bear'?'Bear':'enc',health:S.hp,weapon:H.sword?'Steel Sword':H.spear?'Sharp spear':H.blunt?'Blunt spear':'No spear',arrows:hasBow()?S.iron+H.farrows:0,armour:U.armour?'Hide armour':'None',hunger:S.hungry?'Hungry':'Fed',pack:['Comfortable','Laden','Overloaded'][load()]});
 (S.wounds?.[L.key]||[]).forEach((hp,i)=>{const e=f.foes[i];if(!e)return;e.hp=Math.min(hp.hp,e.max);e.ran=hp.ran});
 f.blood=!!noPay;f.sel=0;f.hp0=f.hp;L.f=f;return f;
}
function fight(msg,noPay){
 if(L.threat)markDanger(L.key,L.threat);const bear=L.threat==='bear';
 if(!L.f){if(!bear&&!forced()&&!loot())return show('The bandits find nothing to take, scoff and send you on.',[['Move on',setOut]]);startFight(noPay||!loot());}
 fightView(`${msg}\n${bear?'The bear attacks.':'Bandits confront you.'}`);
}
function fightView(msg){
 const f=L.f,i=f.foes[f.sel]?.hp?f.sel:f.foes.findIndex(e=>e.hp>0);f.sel=i;
 const c=a=>FX.costOf(f,a)?` (${FX.costOf(f,a)} stamina)`:'',pc=a=>Math.round(FX.odds(f,a)*100)+'%';
 const names={strike:()=>`Strike ${pc('strike')}${c('strike')}`,power:()=>`Power strike${c('power')}`,shoot:()=>`Shoot ${pc('shoot')}, ${f.arrows} arrows${c('shoot')}`,guard:()=>`Guard${c('guard')}`,dodge:()=>`Dodge${c('dodge')}`,rest:()=>'Catch breath',close:()=>`Close in${c('close')}`,flee:()=>`${L.threat==='bear'?'Flee':'Run'} ${pc('flee')}${c('flee')}`,pay:()=>'Pay half your haul'};
 f.report=msg;
 show(msg,Object.keys(names).filter(a=>FX.can(f,a,i)).map(a=>[names[a](),()=>fightTurn(a)]));
}
const saveWounds=f=>(S.wounds||={})[L.key]=f.foes.map(e=>({hp:e.hp,ran:!!e.ran}));
function fightTurn(a){
 const f=L.f,arrows=f.arrows;FX.act(f,a,f.sel);
 if(['strike','power','close'].includes(a))S.used=true;
 if(f.arrows<arrows){if(H.farrows>0)H.farrows--;else S.iron--;}
 S.hp=f.hp;saveWounds(f);
 const t=f.turn,part=(h,lines)=>lines.length&&`${h}\v${lines.join('\n')}`;
 fightEnd([part('Your action',t.top),part('Enemy actions',t.bottom),`Total damage taken: ${t.total}`].filter(Boolean).join('\f'));
}
const summary=(f,loot,gear='')=>`\fFight summary\vHealth lost: ${f.hp0-f.hp} (${f.hp0} → ${f.hp})${loot?'\nLoot: '+loot:''}${gear?'\nGear:'+gear:''}`;
function fightEnd(report){
 const f=L.f;if(!f.over)return fightView(report);
 L.f=null;
 if(f.over==='lost')return defeat(report+summary(f)+'\fYou are badly hurt and the journey is lost. Half your food and materials make it Home.');
 if(f.over==='paid')return payBandits(report+summary(f));
 if(f.over==='fled')return flee(report,f);
 const bear=L.threat==='bear';beaten();
 if(bear){const before={...H},found=report+summary(f,'🐻 pelt',wear())+'\fThe bear is beaten.';H.pelt++;return fit(before,()=>site(found),found);}
 winLoot(f,report);
}
FX.RULES.swordChance=5;
function winLoot(f,report){
 const worn=wear(),before={...H},gold=f.foes.filter(e=>!e.ran).length;H.gold+=gold;
 const extra=pick([['3 arrows',()=>S.iron+=3],['2 cord',()=>H.cord+=2],['2 salt',()=>S.salt+=2],['a spear',()=>H.spear++],null]);
 if(extra)extra[1]();
 let found=`${gold} gold${extra?', '+extra[0]:''}`;
 if(!H.sword&&!stash.sword&&ch(FX.RULES.swordChance/100)){H.sword=1;found+=', 🗡️ a Steel Sword (rare find)';}
 const msg=report+summary(f,found,worn);
 return fit(before,()=>site(msg),msg);
}
function drawFoes(){
 let box=$('fight');if(!box){box=document.createElement('div');box.id='fight';$('opts').before(box);}
 const f=L&&L.f;if(!f){box.replaceChildren();return;}
 box.replaceChildren(...f.foes.map((e,i)=>{const b=document.createElement('button'),k=FX.KINDS[e.kind];b.className='foe'+(i===f.sel?' sel':'');b.disabled=!e.hp;
  const intent=!e.hp?(e.ran?'Fled':'Down'):(k.aim&&e.intent==='heavy'?'Aimed shot coming':FIGHT_SAY[e.intent])+(['quick','heavy'].includes(e.intent)?` (${k[e.intent]} damage)`:'');
  b.innerHTML=`<b>${e.kind}${e.letter}</b> ${e.hp}/${e.max} health${k.range?(FX.far(f,e)?', at range':', in reach'):''}<meter min="0" max="${e.max}" value="${e.hp}"></meter><span>${intent}</span>`;
  b.onclick=()=>{f.sel=i;fightView(ACTIVE_SCREEN.msg)};return b;}));
}
function payBandits(report){S.used=false;
 halveHaul();
 if(L)L.fire=false;
 L=null;show((report?report+'\f':'')+'You pay half your haul and move on.',[['Choose a destination',setOut]]);
}
function flee(report,f){const worn=wear();for(const k in H)H[k]=Math.min(H[k],L.snap[k]);if(L)L.fire=false;L=null;show((f?report+summary(f,'',worn)+'\f':'')+'You get away, leaving what you gathered here.'+(f?'':worn),[['Choose a destination',setOut]])}
