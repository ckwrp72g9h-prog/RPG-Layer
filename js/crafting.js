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
// Craft in the wild: materials come from your pack only, and making things takes time.
function craft(){
 const has=k=>H[k]||0,title=r=>r[0].split(',')[0];
 const owned=r=>title(r)==='Bedroll'?S.roll>0||!!S.peltBed:HOME_MAKE.some(([n,,ok])=>n===title(r)&&ok&&!ok());
 const build=([n,c,f,,t])=>()=>{
  const carried=Object.keys(c).every(k=>L.snap[k]>=c[k]),before={...H},kit={...S};for(const k in c)H[k]-=c[k];f();
  if(over()>12){Object.assign(H,before);Object.assign(S,kit);return site('There is no room in your pack for that. Drop something first.')}
  if(carried)for(const k in H)L.snap[k]=Math.max(0,L.snap[k]+H[k]-before[k]);act(t||.5,`Made: ${n.split(',')[0].toLowerCase()}.`)};
 // The small line under the name: time taken, then anything besides materials that is in the way.
 const name=r=>{
  const box=el('span','row-name',title(r)),note=el('span','row-note',r[4]===1?'1 hour':'½ hour');
  const add=(text,stop)=>note.append(' · ',el('span',stop?'stop':'',text));
  if(/fire/.test(r[0]))add('needs a fire',!L.fire);
  if(title(r)==='3 arrows'&&!r[3]())add('no room in your quiver',true);
  if(!inTime(r))add('not enough daylight',true);
  box.append(note);return box};
 const open=MAKE.filter(r=>!owned(r)),ready=open.filter(craftable);
 show(ready.length?'What will you make?':'You cannot make anything right now.',[['Back',()=>site('You put your tools away.')]]);
 onRedraw(m=>m?site(m):craft());
 const list=el('div','row-screen');
 list.append(el('strong','row-title','You have (in your pack)'),stockTags([...new Set(MAKE.flatMap(r=>Object.keys(r[1])))],has),
  ...rowGroup('Ready to make',ready.map(r=>[name(r),costTags(r[1],has),build(r)])),
  ...rowGroup('Not ready yet',open.filter(r=>!craftable(r)).map(r=>[name(r),costTags(r[1],has)])),
  ...rowGroup('Owned',MAKE.filter(owned).map(r=>[title(r),el('span','cost-tag','✓ Owned')])));
 $('opts').prepend(list);
}
const have=k=>(H[k]||0)+(stash[k]||0);
const HOME_MAKE=[['Cord',()=>stash.cord++],['Fishing line',()=>stash.lines=(stash.lines||0)+1],['3 arrows',()=>stash.farrows+=3],['Flint spear',()=>stash.spear++],
 ['Bedroll',()=>stash.roll=(stash.roll||0)+1],['Bear pelt bedroll',()=>{U.pelt=S.peltBed=1;S.roll=0},()=>!S.peltBed],
 ['Bow',()=>stash.bow++,()=>!U.bow&&!have('bow')],
 ['Pack frame',()=>U.frame=S.frame=1,()=>!S.frame],['Superior pack frame',()=>U.frame=S.frame=2,()=>S.frame<2],['Fishing rod',()=>stash.rod++,()=>!have('rod')]];
// ---- Rows with cost tags, used by both craft screens ----
const el=(tag,cls,text='')=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const fullName=k=>ITEM_NAME[k]||(k==='pelt'?'bear pelt':k);
function costTag(k,text,label,short){
 const t=el('span','cost-tag'+(short?' short':''));t.title=label;
 const icon=el('span','',`${ICON[k]||''} ${text}`);icon.setAttribute('aria-hidden','true');
 t.append(icon,el('span','sr-only',label+'. '));return t;
}
// What you have of each material. "has" counts pack and stash unless told otherwise.
function stockTags(keys,has=have){
 const box=el('div','cost-tags');
 box.append(...keys.filter(k=>has(k)>0).map(k=>costTag(k,has(k),`${fullName(k)}: ${has(k)}`)));
 if(!box.children.length)box.textContent='No materials yet';
 return box;
}
// A cost shows the amount needed, or "have/need" in red when you are short.
function costTags(cost,has=have){
 const box=el('span','cost-tags');
 box.append(...Object.entries(cost).map(([k,n])=>{const short=has(k)<n;
  return costTag(k,short?`${has(k)}/${n}`:n,`${fullName(k)}: ${short?`have ${has(k)}, need ${n}`:n}`,short)}));
 return box;
}
// One titled group of rows. Each row is [name (text or element), right-hand side, action]; rows without an action are not buttons.
function rowGroup(title,rows){
 if(!rows.length)return[];
 const list=el('div','item-rows');
 list.append(...rows.map(([name,side,fn])=>{const row=el(fn?'button':'div','item-row');if(fn){row.type='button';row.onclick=fn}row.append(name.nodeType?name:el('span','',name),side);return row}));
 return[el('strong','row-title',title),list];
}
function homeCraft(note){
 const listAt=note?$('opts').scrollTop:0;
 const all=HOME_MAKE.map(([n,make,ok])=>({n,make,cost:MAKE.find(r=>r[0].split(',')[0]===n)[1],owned:!!ok&&!ok()}));
 const open=all.filter(r=>!r.owned),enough=r=>Object.keys(r.cost).every(k=>have(k)>=r.cost[k]);
 const ready=open.filter(enough);
 const build=r=>()=>{
  const before={H:{...H},stash:{...stash},S:{...S},U:{...U}};
  for(const k in r.cost){const n=Math.min(stash[k]||0,r.cost[k]);if(n)stash[k]-=n;if(r.cost[k]>n)H[k]-=r.cost[k]-n}
  r.make();
  if(over()>12){Object.assign(H,before.H);Object.assign(stash,before.stash);Object.assign(S,before.S);Object.assign(U,before.U);return homeCraft('There is no room in your pack to wear that.')}
  homeCraft(`Made: ${r.n.toLowerCase()}.`)};
 show(note||(ready.length?'What will you make?':'You do not have the materials to make anything yet.'),[['Back',()=>home('You are at Home.')]]);
 onRedraw(()=>homeCraft());
 const list=el('div','row-screen');
 list.append(el('strong','row-title','You have (pack and stash)'),stockTags([...new Set(all.flatMap(r=>Object.keys(r.cost)))]),
  ...rowGroup('Ready to make',ready.map(r=>[r.n,costTags(r.cost),build(r)])),
  ...rowGroup('Need more materials',open.filter(r=>!enough(r)).map(r=>[r.n,costTags(r.cost)])),
  ...rowGroup('Owned',all.filter(r=>r.owned).map(r=>[r.n,el('span','cost-tag','✓ Owned')])));
 $('opts').prepend(list);$('opts').scrollTop=listAt;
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
