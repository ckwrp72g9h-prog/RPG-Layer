function beaten(){delete S.wounds?.[L.key];L.threat=null;(S.threats||={})[L.key]=null;delete S.danger?.[L.key];}
const forced=()=>!!S.forced?.[L.key];
const armed=()=>H.sword+H.spear+H.blunt>0,hasBow=()=>U.bow||H.bow>0;
const strikeSurprise=.8;
function wear(){const used=S.used;S.used=false;if(!used||H.sword||!H.spear||!ch(.5))return'';H.spear--;H.blunt++;if(L&&L.snap.spear>0){L.snap.spear--;L.snap.blunt++}return' Your spear is blunted.'}
// ---- Bridge between the game and the shared fight files ----
FX.RULES.swordChance=5;
const playerSetup=()=>({health:S.hp,weapon:H.sword?'Steel Sword':H.spear?'Sharp spear':H.blunt?'Blunt spear':'No spear',arrows:hasBow()?S.iron+H.farrows:'No bow',bow:U.bow?'Superior':'Standard',armour:U.plate?'Plate Armour':U.armour?'Hide armour':'None',shield:U.shield?'Shield':'No shield',hunger:S.hungry?'Hungry':'Fed',pack:['Comfortable','Laden','Overloaded'][load()]});
function startFight(noPay){
 const foes=L.threat==='bear'?['Bear']:bandits(L.key),troops={};
 for(const k of foes)troops[k.toLowerCase()]=(troops[k.toLowerCase()]||0)+1;
 const f=FX.newFight({...troops,...playerSetup()});
 (S.wounds?.[L.key]||[]).forEach((w,i)=>{const e=f.foes[i];if(!e)return;e.hp=Math.min(w.hp,e.max);e.ran=w.ran});
 FX.deploy(f,true);FX.cover(f);
 return hostFight(f,noPay);
}
function hostFight(f,noPay){f.hostLoot=true;f.blood=!!noPay;f.hp0=f.hp;L.f=f;return f;}
function startHunt(){
 const q=L.prey[0],f=FX.newFight({[q.q]:1,...playerSetup()}),e=f.foes[0];f.hunt=q.q;
 e.hp=q.hp??e.hp-(PREY[q.q].h>1?U.barbs:0);
 hostFight(f,true);fightView(`A ${q.q} is in range.`);
}
// Animals waiting at a location, wounds kept.
const keepAnimal=(key,kind,hp)=>((S.moved||={})[key]||=[]).push({id:R(),q:kind,hits:0,hp});
// An animal that gets away moves one tile, never Home, keeping its wounds.
function moveAnimal(kind,hp){
 const[q,r]=L.key.split(',').map(Number);
 const[a,b,i]=pick(DIRS.map(([x,y],i)=>[q+x,r+y,i]).filter(([x,y])=>ringOf(x,y)&&!blocked(x,y)));
 keepAnimal(a+','+b,kind,hp);
 return `The ${kind} moves off 500 m to the ${COMPASS[i]}.`;
}
function huntEnd(f){
 const q=L.prey.shift(),kind=f.hunt,e=f.foes[0];
 if(q.id&&S.moved?.[L.key])S.moved[L.key]=S.moved[L.key].filter(o=>o.id!==q.id);
 if(f.over==='lost')return defeat('You are badly hurt and the journey is lost. Half your food and materials make it Home.');
 if(f.over==='fled'){keepAnimal(L.key,kind,e.hp);return flee('',f);}
 const worn=wear();
 if(e.ran)return act(0,moveAnimal(kind,e.left)+worn);
 const meals=PREY[kind].m,before={...H},found=`The ${kind} is down: ${meals} meal${meals>1?'s':''}.`+worn;
 H.raw+=meals;if(kind==='duck')H.feathers++;else if(kind!=='hare')H.hide++;
 return fit(before,()=>act(0,found),found);
}
function fight(msg,noPay){
 if(L.threat)markDanger(L.key,L.threat);const bear=L.threat==='bear';
 if(!L.f){if(!bear&&!forced()&&!loot())return show('The bandits find nothing to take, scoff and send you on.',[['Move on',setOut]]);startFight(noPay||!loot());}
 fightView(`${msg}\n${bear?'The bear attacks.':'Bandits confront you.'}`);
}
function fightView(msg){
 // A fight saved by the old version is rebuilt, keeping enemy wounds.
 if(!L.f.queue)startFight(L.f.blood);
 const f=L.f;f.report=f.intro=msg;
 show(msg,[]);
 FightView.open(f,{turn:fightTurn,done:()=>fightEnd('')});
}
const saveWounds=f=>(S.wounds||={})[L.key]=f.foes.map(e=>({hp:e.hp,ran:!!e.ran}));
function fightTurn(a,spent){
 const f=L.f;
 if(['strike','power','close'].includes(a))S.used=true;
 for(let i=0;i<spent;i++){if(H.farrows>0)H.farrows--;else S.iron--;}
 S.hp=f.hp;if(!f.hunt)saveWounds(f);renderHud();saveGame();
}
const summary=(f,loot,gear='')=>`\fFight summary\vHealth lost: ${f.hp0-f.hp} (${f.hp0} → ${f.hp})${loot?'\nLoot: '+loot:''}${gear?'\nGear:'+gear:''}`;
const tidy=s=>s.replace(/^\f/,'');
function fightEnd(report){
 const f=L.f;if(!f.over)return fightView(report);
 L.f=null;FightView.close();
 if(f.hunt)return huntEnd(f);
 if(f.over==='lost')return defeat(tidy(report+summary(f)+'\fYou are badly hurt and the journey is lost. Half your food and materials make it Home.'));
 if(f.over==='paid')return payBandits(tidy(report+summary(f)));
 if(f.over==='fled')return flee(report,f);
 const bear=L.threat==='bear';beaten();
 if(bear){const before={...H},found=tidy(report+summary(f,'🐻 pelt',wear())+'\fThe bear is beaten.');H.pelt++;return fit(before,()=>site(found),found);}
 winLoot(f,report);
}
function winLoot(f,report){
 const worn=wear(),before={...H},gold=f.foes.filter(e=>!e.ran).reduce((n,e)=>n+(FX.KINDS[e.kind].gold??1),0);H.gold+=gold;
 const extra=pick([['3 arrows',()=>S.iron+=3],['2 cord',()=>H.cord+=2],['2 salt',()=>S.salt+=2],['a spear',()=>H.spear++],null]);
 if(extra)extra[1]();
 let found=`${gold} gold${extra?', '+extra[0]:''}`;
 if(!H.sword&&!stash.sword&&ch(FX.RULES.swordChance/100)){H.sword=1;found+=', 🗡️ a Steel Sword (rare find)';}
 const msg=tidy(report+summary(f,found,worn));
 return fit(before,()=>site(msg),msg);
}
function drawFoes(){if(!(L&&L.f))FightView.close();}
function payBandits(report){S.used=false;
 halveHaul();
 if(L)L.fire=false;
 L=null;show((report?report+'\f':'')+'You pay half your haul and move on.',[['Choose a destination',setOut]]);
}
function flee(report,f){const worn=wear();for(const k in H)H[k]=Math.min(H[k],L.snap[k]);if(L)L.fire=false;L=null;show((f?report+summary(f,'',worn)+'\f':'')+'You get away, leaving what you gathered here.'+(f?'':worn),[['Choose a destination',setOut]])}
