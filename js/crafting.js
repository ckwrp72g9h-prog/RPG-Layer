const UP=[['bow','Superior Bow',{gold:1,shoots:2,cord:2}],['barbs','Barbed arrowheads',{gold:1}],['armour','Hide armour',{hide:2,cord:2}]];
function shop(){show(`Stored at Home: ${tally(stash)||'nothing yet'}.`,[...UP.filter(([id])=>!U[id]).map(([id,n,c])=>[`${n} (${tally(c)})`,()=>{if(Object.keys(c).some(k=>stash[k]<c[k]))return show('You do not have the materials yet.',[['Back',shop]]);for(const k in c)stash[k]-=c[k];U[id]=1;shop()}]),['Back',()=>home('You are at Home.')]])}
const MAKE=[['Cord',{fibre:3},()=>H.cord++],
 ['Fishing line',{cord:1},()=>S.lines++],
 ['3 arrows',{shoots:1,flint:1,feathers:1},()=>H.farrows+=3,()=>S.iron+H.farrows<=7],
 ['Flint spear',{shoots:1,flint:1},()=>H.spear++],
 ['Bedroll, needs a fire',{hide:1,cord:1},()=>S.roll=2,()=>L.fire&&!S.roll&&!S.peltBed,1],
 ['Bear pelt bedroll, needs a fire',{pelt:1,cord:1},()=>{S.peltBed=1;S.roll=0},()=>L.fire&&!S.peltBed,1],
 ['Pack frame',{shoots:2,cord:2,hide:1},()=>S.frame=1,()=>!S.frame],
 ['Superior pack frame',{shoots:2,cord:2,pelt:1},()=>S.frame=2,()=>S.frame<2],
 ['Bow',{shoots:1,cord:1},()=>H.bow++,()=>!U.bow&&!H.bow&&!stash.bow],
 ['Fishing rod',{shoots:2},()=>H.rod++,()=>!H.rod&&!stash.rod]];
$('book-list').innerHTML=[['Campfire',{wood:1}],...MAKE].map(([n,c,,,t])=>`<li><b>${n.split(',')[0]}</b>: ${tally(c)} (${t||1}h${/fire/.test(n)&&n!=='Campfire'?', needs a fire':''})</li>`).join('');
const can=([,c,,ok])=>Object.keys(c).every(k=>H[k]>=c[k])&&(!ok||ok());
const inTime=r=>fits(r[4]||.5),craftable=r=>can(r)&&inTime(r);
function craft(){show('What will you make?',[...MAKE.filter(craftable).map(([n,c,f,,t])=>[`${n} (${tally(c)})`,()=>{
 const carried=Object.keys(c).every(k=>L.snap[k]>=c[k]),before={...H},kit={...S};for(const k in c)H[k]-=c[k];f();
 if(over()>12){Object.assign(H,before);Object.assign(S,kit);return site('There is no room in your pack for that. Drop something first.')}
 if(carried)for(const k in H)L.snap[k]=Math.max(0,L.snap[k]+H[k]-before[k]);act(t||.5,`Made: ${n.split(',')[0].toLowerCase()}.`)}]),['Back',()=>site('You put your tools away.')]])}
const have=k=>(H[k]||0)+(stash[k]||0);
const HOME_MAKE=[['Cord',()=>stash.cord++],['Fishing line',()=>stash.lines=(stash.lines||0)+1],['3 arrows',()=>stash.farrows+=3],['Flint spear',()=>stash.spear++],
 ['Bedroll',()=>stash.roll=(stash.roll||0)+1],['Bear pelt bedroll',()=>{U.pelt=S.peltBed=1;S.roll=0},()=>!S.peltBed],
 ['Bow',()=>stash.bow++,()=>!U.bow&&!have('bow')],
 ['Pack frame',()=>U.frame=S.frame=1,()=>!S.frame],['Superior pack frame',()=>U.frame=S.frame=2,()=>S.frame<2],['Fishing rod',()=>stash.rod++,()=>!have('rod')]];
function homeCraft(note){
 const list=HOME_MAKE.map(([n,make,ok])=>({n,make,ok,cost:MAKE.find(r=>r[0].split(',')[0]===n)[1]})).filter(r=>(!r.ok||r.ok())&&Object.keys(r.cost).every(k=>have(k)>=r.cost[k]));
 show(`${note?note+'\n':''}${list.length?'What will you make? Materials come from your pack and stash.':'You do not have the materials to make anything.'}`,[
  ...list.map(r=>[`${r.n} (${tally(r.cost)})`,()=>{
   const before={H:{...H},stash:{...stash},S:{...S},U:{...U}};
   for(const k in r.cost){const n=Math.min(stash[k]||0,r.cost[k]);if(n)stash[k]-=n;if(r.cost[k]>n)H[k]-=r.cost[k]-n}
   r.make();
   if(over()>12){Object.assign(H,before.H);Object.assign(stash,before.stash);Object.assign(S,before.S);Object.assign(U,before.U);return homeCraft('There is no room in your pack to wear that.')}
   homeCraft(`Made: ${r.n.toLowerCase()}.`)}]),
  ['Back',()=>home('You are at Home.')]]);
}
// ---- Home shop: add a row here to sell something new ----
const SHOP=[
 ['Shield',10,()=>U.shield,()=>U.shield=1],
 ['Steel Sword',15,()=>H.sword||stash.sword,()=>stash.sword=1],
 ['Plate armour',20,()=>U.plate,()=>U.plate=1]];
function gearShop(note){
 const gold=have('gold');
 show(`${note?note+'\n':''}Shop. You have ${gold} gold.`,[['Back',()=>home('You are at Home.')]]);
 const list=document.createElement('div');list.className='stash-menu';
 for(const[name,price,owned,give]of SHOP){
  const b=document.createElement('button');b.textContent=`${name} · ${owned()?'owned':price+' gold'}`;b.disabled=!!owned()||gold<price;
  b.onclick=()=>{const n=Math.min(stash.gold||0,price);stash.gold-=n;H.gold-=price-n;give();
   gearShop(name==='Steel Sword'?'Bought. The sword is in your stash: take it with Pack and stash.':`Bought: ${name.toLowerCase()}.`)};
  list.append(b);
 }
 $('opts').prepend(list);
}
