const slots=()=>(S.roll>0||S.peltBed?1:0)+H.hide+H.pelt*2+H.sword+H.spear+H.blunt+H.rod+Math.max(H.bow,U.bow?1:0)+Math.ceil(S.meals+H.raw+H.ready+(H.rotten||0)+H.fruit/2)+['wood','fibre','shoots','flint','cord','gold'].reduce((a,k)=>a+Math.ceil(H[k]/3),0);
const over=()=>slots()-S.frame*2,load=()=>over()>10?2:over()>8?1:0;
const slowNote=()=>load()?`${load()>1?'Overloaded':'Laden'}: your heavy pack makes travel ${load()*25}% slower.`:'';
const loot=()=>STACKS.some(k=>H[k]>0);
const ICON={sword:'🗡️',rotten:'🤢',raw:'🥩',ready:'🍖',meals:'🥫',fruit:'🍎',salted:'🧂',wood:'🪵',fibre:'🌿',shoots:'🎋',flint:'🪨',cord:'🧵',hide:'🟫',pelt:'🐻',gold:'🪙',spear:'🔱',blunt:'🔱',bow:'🏹',rod:'🪝',farrows:'🏹',iron:'🏹',lines:'🎣',salt:'🧂',roll:'🛏️',bait:'🪱',feathers:'🪶'};
const tally=o=>Object.entries(o).filter(([k,v])=>k!=='salted'&&v).map(([k,v])=>`${ICON[k]||''} ${k==='farrows'?'arrows':k==='blunt'?'blunt spear':k==='sword'?'Steel Sword':k} ${v}`).join(', ');
function spaceNote(label,v){
 const n=typeof v==='number'?v:1,slot=x=>`${x} slot${x===1?'':'s'}`;
 if(/Stored|meat|Hides|Blunt|Spears|rod/.test(label))return slot(n);
 if(/Fruit/.test(label))return slot(n/2);
 if(/Wood|fibre|shoots|Flint|Cord|Gold/.test(label))return slot(Math.ceil(n/3));
 if(/pelts/.test(label))return slot(n*2);
 if(/Bow|Bedroll/.test(label)&&v!=='None')return '1 slot';
 return 'Takes no space';
}
function renderPack(){
 $('pack-summary').textContent=`${slots()} / ${12+S.frame*2} slots · ${S.meals} meals${load()?` · ${load()>1?'Overloaded':'Laden'}, travel ${load()*25}% slower`:''}`;
 const groups=[
  ['Food',[[`${ICON.meals} Stored meals`,S.meals],[`${ICON.raw} Raw meat`,Math.max(0,H.raw-H.salted)],[`${ICON.rotten} Rotten meat`,H.rotten||0],[`${ICON.ready} Cooked meat`,H.ready],[`${ICON.fruit} Fruit (½ meal each)`,H.fruit],[`${ICON.salted} Salted raw meat`,Math.min(H.salted,H.raw)]]],
  ['Materials',[[`${ICON.wood} Wood`,H.wood],[`${ICON.fibre} Plant fibre`,H.fibre],[`${ICON.shoots} Straight shoots`,H.shoots],[`${ICON.flint} Flint`,H.flint],[`${ICON.cord} Cord`,H.cord],[`${ICON.hide} Hides`,H.hide],[`${ICON.pelt} Bear pelts`,H.pelt],[`${ICON.gold} Gold`,H.gold]]],
  ['Field kit',[[`${ICON.iron} Arrows`,S.iron+H.farrows],[`${ICON.lines} Fishing lines`,S.lines],[`${ICON.bait} Live bait`,H.bait],[`${ICON.feathers} Feathers`,H.feathers],[`${ICON.sword} Steel Sword`,H.sword],[`${ICON.spear} Spears`,H.spear],[`${ICON.blunt} Blunt spears`,H.blunt],[`${ICON.rod} Fishing rod`,H.rod],[`${ICON.salt} Salt`,S.salt]]],
  ['Equipment',[['🔱 Weapon',H.sword?'Steel Sword':H.spear?'Flint spear':H.blunt?'Blunt spear':'None'],['🛡️ Shield',U.shield?'Shield':'None'],['🦺 Armour',U.plate?'Plate':U.armour?'Hide':'None'],['🏹 Bow',U.bow?'Superior Bow':H.bow?'Basic Bow':'None'],[`🛏️ Bedroll`,S.peltBed?'Bear pelt':S.roll?`${S.roll} nights`:'None'],[`🎒 Pack frame`,['None','Standard (+2)','Superior (+4)'][S.frame]]]]
 ];
 $('pack').innerHTML=groups.map(([name,items])=>`<section class="pack-group"><h3>${name}</h3>${items.filter(([,v])=>v!==0&&v!==null&&v!==undefined&&v!=='').map(([label,value])=>`<p tabindex="0">${label}: <strong>${value}</strong><span class="space">${spaceNote(label,value)}</span></p>`).join('')||'<p>—</p>'}</section>`).join('');
 const awayFromHome=!!(S&&(S.home>.001||L||TRIP));
 if(DROP_SESSION){renderDropManager();return;}
 if(awayFromHome){
  const actions=document.createElement('div');actions.className='pack-actions';
  const dropButton=document.createElement('button');dropButton.type='button';dropButton.textContent='Drop Something';dropButton.onclick=drop;
  actions.append(dropButton);$('pack').append(actions);
 }
}
function dropItems(){
 // Only items represented in slots() can be discarded to make room.
 // Arrows, fishing lines, bait, feathers and salt are field supplies that do not use pack space.
 return [
  ['Food','Stored meals',S,'meals'],['Food','Raw meat',H,'raw'],['Food','Rotten meat',H,'rotten'],['Food','Cooked meat',H,'ready'],['Food','Fruit',H,'fruit'],
  ['Materials','Wood',H,'wood'],['Materials','Plant fibre',H,'fibre'],['Materials','Straight shoots',H,'shoots'],['Materials','Flint',H,'flint'],['Materials','Cord',H,'cord'],['Materials','Hides',H,'hide'],['Materials','Bear pelts',H,'pelt'],['Materials','Gold',H,'gold'],
  ['Field kit','Steel Sword',H,'sword'],['Materials','Spears',H,'spear'],['Materials','Blunt spears',H,'blunt'],['Field kit','Fishing rod',H,'rod'],...(U.bow?[]:[['Field kit','Bow',H,'bow']])
 ].filter(item=>Number(item[2][item[3]])>0).map(([g,n,o,k])=>[g,`${ICON[k]||''} ${n}`,o,k]);
}
function renderDropManager(){
 const details=document.createElement('details');details.className='drop-manager';details.open=true;
 const summary=document.createElement('summary');summary.textContent='Choose items to discard';details.append(summary);
 const instructions=document.createElement('p');instructions.className='drop-instructions';instructions.textContent='Tap an item to mark one unit for removal. Nothing is discarded until you confirm.';details.append(instructions);
 const items=dropItems();
 if(!items.length){const empty=document.createElement('p');empty.className='drop-status';empty.textContent='There are no items available to discard.';details.append(empty);}
 const groups=[...new Set(items.map(item=>item[0]))];
 for(const groupName of groups){
  const group=document.createElement('section');group.className='drop-group';
  const heading=document.createElement('h4');heading.textContent=groupName;group.append(heading);
  for(const item of items.filter(row=>row[0]===groupName)){
   const [,label,owner,key]=item,token=`${owner===S?'S':'H'}:${key}`;
   const staged=DROP_SESSION.selected[token]||0;
   const available=Math.max(0,Number(owner[key])-staged);
   const row=document.createElement('div');row.className='drop-row';
   const select=document.createElement('button');select.type='button';select.className='drop-select'+(staged>0?' pending':'');
   const name=document.createElement('span');name.textContent=label;
   const quantity=document.createElement('span');quantity.className='drop-quantity';
   quantity.textContent=`${Number(owner[key])} in pack${staged>0?` · ${staged} marked`:''}`;
   select.append(name,quantity);select.disabled=available<=0;
   select.setAttribute('aria-label',`Mark one ${label} for removal`);
   select.onclick=()=>{
    const amount=Math.min(1,Math.max(0,Number(owner[key])-(DROP_SESSION.selected[token]||0)));
    if(amount<=0)return;
    DROP_SESSION.steps[token] ||= [];
    DROP_SESSION.steps[token].push(amount);
    DROP_SESSION.selected[token]=(DROP_SESSION.selected[token]||0)+amount;
    renderPack();
   };
   const undo=document.createElement('button');undo.type='button';undo.className='drop-undo';undo.textContent='↶';undo.title=`Undo one ${label} selection`;undo.setAttribute('aria-label',`Undo one ${label} selection`);undo.hidden=staged<=0;
   undo.onclick=()=>{
    const steps=DROP_SESSION.steps[token]||[];const amount=steps.pop()||0;
    DROP_SESSION.selected[token]=Math.max(0,(DROP_SESSION.selected[token]||0)-amount);
    if(!DROP_SESSION.selected[token])delete DROP_SESSION.selected[token];
    renderPack();
   };
   row.append(select,undo);group.append(row);
  }
  details.append(group);
 }
 const total=Object.values(DROP_SESSION.selected).reduce((a,b)=>a+b,0);
 const footer=document.createElement('div');footer.className='drop-footer';
 const status=document.createElement('p');status.className='drop-status';
 status.textContent=total>0?`${total} item${total===1?'':'s'} marked. You can still undo individual selections.`:'No items marked yet.';footer.append(status);
 const actions=document.createElement('div');actions.className='drop-actions';
 const confirm=document.createElement('button');confirm.type='button';confirm.className='drop-confirm';confirm.textContent='Confirm discard';confirm.disabled=total<=0;confirm.onclick=confirmDrop;actions.append(confirm);
 const back=document.createElement('button');back.type='button';back.textContent='Back';back.onclick=cancelDrop;actions.append(back);
 footer.append(actions);details.append(footer);$('pack').append(details);
}
function cancelDrop(){DROP_SESSION=null;renderPack();}
function confirmDrop(){
 if(!DROP_SESSION)return;
 const selected={...DROP_SESSION.selected};const removed=[];
 for(const item of dropItems()){
  const [,label,owner,key]=item,token=`${owner===S?'S':'H'}:${key}`;
  const amount=selected[token]||0;if(amount<=0)continue;
  owner[key]=Math.max(0,Number(owner[key])-amount);
  if(owner===H&&L?.snap&&Number.isFinite(L.snap[key]))L.snap[key]=Math.max(0,L.snap[key]-amount);
  removed.push(`${amount} ${label.toLowerCase()}`);
 }
 // Salted portions are a subset of carried meat, not a separate item stack.
 H.salted=Math.min(H.salted||0,(H.raw||0)+(H.ready||0));
 if(L?.snap&&Number.isFinite(L.snap.salted))L.snap.salted=Math.min(L.snap.salted,H.salted);
 DROP_SESSION=null;
 const message=removed.length?`You discard ${removed.join(', ')}.`:'You discard nothing.';
 const screen=ACTIVE_SCREEN;
 // Choices that use items are worked out again, so nothing dropped can still be used.
 if(screen?.redraw)screen.redraw(message);
 else if(screen)show(message,screen.opts||[]);
 else{$('msg').textContent=message;renderPack();saveGame();}
}
const FOUND=[['meals','Stored meal'],['wood','Wood'],['fibre','Plant fibre'],['shoots','Straight shoot'],['flint','Flint'],['cord','Cord'],['hide','Hide'],['pelt','Bear pelt'],['fruit','Fruit'],['gold','Gold'],['sword','Steel Sword'],['spear','Spear'],['blunt','Blunt spear'],['feathers','Feathers'],['bait','Live bait'],['rod','Fishing rod'],['farrows','Arrow'],['bow','Bow'],['lines','Fishing line']];
const FREE=[['meals','Stored meal'],['iron','Arrow'],['salt','Salt'],['roll','Bedroll']];
const bag=k=>k==='meals'||k==='lines'?S:H;
function packMenu(m,saved,note){
 const h=held();saved||=JSON.stringify({S,H,stash,h});
 const again=n=>packMenu(m,saved,n);
 const rows={pack:[],stash:[]};
 const row=(side,k,name,count,free,fn)=>{if(count>0)rows[side].push([`${free?'★ ':''}${ICON[k]} ${name} × ${count}${free?' (free)':''}`,fn,free])};
 const fits2=undo=>{if(over()>12){undo();return again('No room in your pack for that.')}again()};
 for(const [k,n] of FREE){
  const inPack=k==='meals'?Math.min(S.freeMeal||0,S.meals):k==='roll'?(S.roll>0?1:0):S[k];
  row('pack',k,n,inPack,true,()=>{const x=Math.min(1,inPack);h[k]+=x;if(k==='roll')S.roll=0;else S[k]-=x;if(k==='meals')S.freeMeal-=x;again()});
  row('stash',k,n,h[k],true,()=>{if(k==='roll'&&S.peltBed)return again('You already carry the bear pelt bedroll.');if(k==='iron'&&S.iron+H.farrows>=10)return again('Your quiver is full.');
   const x=Math.min(1,h[k]),was=S.roll;h[k]-=x;if(k==='roll')S.roll=2;else S[k]+=x;if(k==='meals')S.freeMeal=(S.freeMeal||0)+x;
   fits2(()=>{h[k]+=x;if(k==='roll')S.roll=was;else S[k]-=x;if(k==='meals')S.freeMeal-=x})});
 }
 for(const [k,n] of FOUND){
  const have=k==='meals'?S.meals-Math.min(S.freeMeal||0,S.meals):bag(k)[k];
  row('pack',k,n,have,false,()=>{const x=Math.min(1,have);bag(k)[k]-=x;stash[k]=(stash[k]||0)+x;again()});
  row('stash',k,n,stash[k]||0,false,()=>{if(k==='farrows'&&S.iron+H.farrows>=10)return again('Your quiver is full.');const x=Math.min(1,stash[k]);bag(k)[k]+=x;stash[k]-=x;fits2(()=>{bag(k)[k]-=x;stash[k]+=x})});
 }
 if(stash.roll>0)rows.stash.push([`${ICON.roll} Crafted bedroll × ${stash.roll}`,()=>{if(S.roll>0||S.peltBed)return again('You already carry a bedroll.');stash.roll--;S.roll=2;fits2(()=>{stash.roll++;S.roll=0})}]);
 show(`${note?note+'\n':''}Tap an item to move one across the line. ★ marks your free starting kit.`,[
  ['Confirm',()=>home(m)],
  ['Cancel',()=>{const o=JSON.parse(saved);Object.assign(S,o.S);Object.assign(H,o.H);for(const k in stash)delete stash[k];Object.assign(stash,o.stash);U.held=o.h;home(m)}]]);
 const list=document.createElement('div');list.className='stash-menu';
 const section=(title,items)=>{const t=document.createElement('strong');t.textContent=title;list.append(t,...items.map(([label,fn,free])=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(free)b.className='free';return b}))};
 section(`In your pack (${slots()} / ${12+S.frame*2} slots)`,rows.pack);list.append(document.createElement('hr'));section('In your Home stash',rows.stash);
 $('opts').prepend(list);
}
const BULK=['raw','ready','fruit','wood','fibre','shoots','flint','cord','gold','sword','spear','blunt','rod','hide','pelt'];
function fit(before,then,found,note){
 if(over()<=12)return then();
 show(`${note?note+'\n':''}${found?found+'\n':''}Your pack is full. Drop something, or leave the new loot.`,[
  ['Leave the new loot',()=>{for(const k of BULK)H[k]=Math.min(H[k],before[k]);H.salted=Math.min(H.salted,H.raw+H.ready);then()}],
  ...dropItems().map(([,n,o,k])=>[`${n}: drop 1`,()=>{o[k]-=Math.min(o[k],k==='raw'||k==='ready'?.5:1);H.salted=Math.min(H.salted,H.raw+H.ready);fit(before,then,found)}])]);
 onRedraw(m=>fit(before,then,found,m));
}
function bank(){stash.meals=(stash.meals||0)+H.raw+H.ready;H.raw=H.ready=H.salted=0;for(const k of STACKS){stash[k]=(stash[k]||0)+H[k];H[k]=0}}
function drop(){
 if(!(S&&(S.home>.001||L||TRIP)))return;
 DROP_SESSION={selected:{},steps:{}};
 renderPack();
}
