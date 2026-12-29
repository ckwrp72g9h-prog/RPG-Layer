function defeat(msg){
 halveHaul();
 const stored=S.meals-Math.min(S.freeMeal||0,S.meals);stash.meals=(stash.meals||0)+stored-halfOf(Math.round(stored*2))/2;
 bank();
 const survive=n=>Array.from({length:n},()=>ch(.5)).filter(Boolean).length,kit={lines:survive(S.lines)};
 for(const k of KIT)kit[k]=survive(H[k]);
 U.frame=S.frame&&ch(.5)?S.frame:0;U.pelt=S.peltBed&&ch(.5)?1:0;
 start(kit);show(msg,[['Continue',()=>home('You are at Home.')]]);
}
function store(){const n=Math.min(H.salted,H.ready);if(!n)return;H.ready-=n;H.salted-=n;S.meals+=n;if(L){L.snap.ready=Math.max(0,L.snap.ready-n);L.snap.salted=Math.max(0,L.snap.salted-n)}}
const prepTime=n=>Math.ceil(n/2)/2;
function saltable(){return Math.min(S.salt,Math.ceil(H.raw+H.ready-H.salted))}
function chooseSalt(){show('Salt how many meals? Each uses 1 salt.',[...Array.from({length:saltable()},(_,i)=>fits(prepTime(i+1))&&[`${i+1}`,()=>salt(i+1)]),['Back',()=>site('You put the salt away.')]])}
function salt(count){const n=Math.min(count,saltable()),amount=Math.min(n,H.raw+H.ready-H.salted);S.salt-=n;H.salted+=amount;L.snap.salted=Math.min(L.snap.salted+amount,L.snap.raw+L.snap.ready);store();act(prepTime(n),'Salted.')}
function chooseCook(){show('Cook how many pieces?',[...Array.from({length:Math.ceil(H.raw)},(_,i)=>fits(prepTime(i+1))&&[`${i+1}`,()=>cook(i+1)]),['Back',()=>site('You put the food away.')]])}
function cook(count){const n=Math.min(count,H.raw),c=Math.min(n,L.snap.raw);L.snap.raw-=c;L.snap.ready+=c;H.ready+=n;H.raw-=n;store();act(prepTime(n),'Cooked.')}
function hurt(){S.hp-=U.armour?1:2;if(S.hp>0)return false;defeat('You are badly hurt and the journey is lost. Half your food and materials make it Home.');return true}
function halveHaul(){
 let food=0;
 for(const k of STACKS){const step=k==='raw'||k==='ready'?.5:1,take=halfOf(Math.round(H[k]/step))*step;H[k]-=take;if(step<1)food+=take}
 H.salted=Math.max(0,Math.min(H.salted-food,H.raw+H.ready));
}
function sleepPrompt(plate={ready:0,meals:0,fruit:0}){
 const eaten=plate.ready+plate.meals+plate.fruit/2,room=1-eaten;
 const add=(k,x)=>()=>{const next={...plate,[k]:plate[k]+x};next.ready+next.meals+next.fruit/2>=1?sleep(next):sleepPrompt(next);};
 const meat=Math.min(room,H.ready-plate.ready),stored=Math.min(room,S.meals-plate.meals);
 show(eaten?`You have chosen ${eaten} of a meal.`:'Choose what to eat before you sleep.',[
  meat>0&&[`Cooked meat (${meat} meal)`,add('ready',meat)],
  stored>0&&[`Stored meal (${stored} meal)`,add('meals',stored)],
  H.fruit-plate.fruit>=1&&['Fruit (0.5 meal)',add('fruit',1)],
  [eaten?'Sleep on this':'Sleep without eating',()=>sleep(plate)],
  ['Back',()=>eaten?sleepPrompt():site('You remain at this location.')]
 ]);
}
function sleep(plate){const bed=L.fire&&(S.peltBed||S.roll>0);if(bed&&!S.peltBed)S.roll--;
 H.ready-=plate.ready;H.fruit-=plate.fruit;S.meals-=plate.meals;S.freeMeal=Math.max(0,(S.freeMeal||0)-plate.meals);S.fed=false;
 const fresh=H.raw+H.ready,kept=Math.min(fresh,H.salted);H.ready=Math.min(H.ready,kept);H.raw=kept-H.ready;const rot=fresh-kept;H.rotten=(H.rotten||0)+rot;H.salted=kept;
 S.hungry=plate.ready+plate.meals+plate.fruit/2<1||!bed;S.day++;S.t=0;
 site(`${bed?'You sleep well':'You sleep rough'}.${S.fed?' You are well fed.':''}${S.hungry?' You wake hungry.':''}${kept?' Your salted food keeps.':''}${rot?' Unsalted meat has turned rotten.':''}`)}
