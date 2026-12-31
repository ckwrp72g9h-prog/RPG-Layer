// Battle screen. Shared by the game and fight-test.html.
const FightView=(()=>{
const{KINDS,QUARRY,act,can,odds,costOf,far,covered,alive,isQ,nm,shielded}=FX;
const $=id=>document.getElementById(id);
let F,opts={},sel=0;
const bar=(v,m,cls='')=>`<div class="bar ${cls}"><i style="width:${v/m*100}%"></i></div>`,pct=x=>Math.round(x*100)+'%';
const SAY={quick:'Quick attack',heavy:'Winding up a heavy blow',open:'Off balance: double damage',reload:'Reloading: no attack',cover:'Shield raised',moving:'Moving: exposed to any attack',wait:'Holding back: no attack',aim:'Taking aim: hit them to stop the shot'};
const cost=(f,a)=>costOf(f,a)?costOf(f,a)+' stamina':'free';
const ACTS={strike:['Strike',f=>`${pct(odds(f,'strike'))+' full hit'} · ${cost(f,'strike')}`],power:['Power strike',f=>`Sure hit, more criticals · ${cost(f,'power')}`],shoot:['Shoot',f=>`${pct(odds(f,'shoot',f.foes[sel]))} full hit · ${cost(f,'shoot')} · ${f.arrows} arrows`],guard:['Guard',f=>shielded(f)?`${f.r.shieldChance}% blocks quick attacks and arrows; halves heavy blows (drains ${f.r.shieldHeavy}, needs ${f.r.shieldMin} after cost) · ${cost(f,'guard')}`:`${f.r.guardChance}% blocks quick attacks; halves heavy blows · ${cost(f,'guard')}`],dodge:['Dodge',f=>`${f.r.dodgeChance}% avoids heavy · ${cost(f,'dodge')}`],rest:['Catch breath',f=>`+${f.r.restGain} stamina, no defence`],flee:['Flee',f=>`${pct(odds(f,'flee'))} · ${cost(f,'flee')}`],pay:['Pay them',()=>'Half your haul, before blood'],close:['Close in',f=>alive(f).some(isQ)?`Sneak one row closer · ${cost(f,'close')}`:`Reach all archers · ${cost(f,'close')} · no defence`]};
const RESULT={won:'Victory',lost:'Defeated',fled:'Escaped',paid:'Paid off'};
const lines=a=>a.map(x=>`<div>${x}</div>`).join('');
const turnHTML=t=>`${lines(t.top)}<hr>${lines(t.bottom)}<b>Total damage taken: ${t.total}</b>`;
function report(f){const result=f.over?`<p>${f.foes.every(e=>QUARRY[e.kind]||e.absent)?'':`<b>${RESULT[f.over]}.</b> `}${f.log}</p>`:'';
 const setup=Object.entries(f.c).map(([k,v])=>`${k[0].toUpperCase()+k.slice(1)}: ${v}`);
 return `${result}<div class="card" aria-live="polite">${f.turn?turnHTML(f.turn):f.log}</div>`+
 (f.over?`<details class="card"><summary>Fight log (${f.history.length} ${f.history.length===1?'turn':'turns'})</summary><h2>Starting setup</h2>${lines(setup)}${f.history.map((t,i)=>`<h2>Turn ${i+1}: ${t.act}</h2>${turnHTML(t)}<div class="after">After: ${t.hp} health, ${t.st} stamina</div>`).join('')}${result}</details>`:'');}
// The gear panel: what the character holds and wears. An empty slot is dashed.
const ICONS={spear:'M5 27 21 11M19 7l9-3-3 9-4-2z',blunt:'M5 27 21 11M20 8l4-2 2 2-2 4-4-1z',sword:'M12 20 26 6V4h-2L10 18M7 17l8 8M11 21l-6 6',fist:'M9 15V9h4v5-7h4v7-6h4v7-4h3v9c0 5-3 8-8 8s-8-4-10-10l3-2z',shield:'M16 4 27 8v8c0 7-5 10-11 12C10 26 5 23 5 16V8z',armour:'M11 5 5 9l3 6 2-1v13h12V14l2 1 3-6-6-4c-2 4-8 4-10 0z',bow:'M9 3c18 5 18 21 0 26M9 3v26M4 16h18M18 12l4 4-4 4'};
function gear(f){const c=f.c,w=c.weapon,armed=w!=='No spear',bow=c.arrows!=='No bow',sh=c.shield==='Shield',ar=c.armour!=='None';
 const slot=(where,name,icon,on)=>`<div class="${on?'':'none'}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="${ICONS[icon]}"/></svg><small>${where}</small><span>${name}</span></div>`;
 return `<div id="gear" aria-label="Your gear">`+slot('In hand',armed?w:'Unarmed',!armed?'fist':w==='Steel Sword'?'sword':w==='Blunt spear'?'blunt':'spear',armed)+slot('Off hand',sh?'Shield':'No shield','shield',sh)+slot('Worn',ar?c.armour:'No armour','armour',ar)+slot('On back',bow?`${c.bow==='Superior'?'Superior bow':'Bow'} · ${f.arrows} arrow${f.arrows===1?'':'s'}`:'No bow','bow',bow)+`</div>`;}
const BODY='<circle class="fill" cx="24" cy="14" r="8"/><path class="fill" d="M10 46c0-27 28-27 28 0z"/>';
const EMBLEM={Deer:'<path d="M25 46V26M25 30L14 22V8M14 16L7 11M25 30l11-8V8M36 16l7-5"/>',Duck:'<path d="M8 32c4 14 30 14 34-4H28V16a7 7 0 1 0-13 4l-8 2 10 4"/>',Hare:'<path d="M19 26L14 6c6-1 9 10 9 19M31 26l5-20c-6-1-9 10-9 19"/><circle cx="25" cy="35" r="10"/>',Boar:'<path d="M10 40c0 8 8 8 10 2M40 40c0 8-8 8-10 2M18 12l-5-9 11 5M32 12l5-9-11 5"/>',Leader:'<path d="M16 8l1-7 4 4 3-5 3 5 4-4 1 7M43 12v34"/>',Archer:'<path d="M39 8c11 8 11 26 0 34V8"/>',Thug:'<path d="M38 44l5-22"/><circle cx="43" cy="18" r="5"/>',Brute:'<path d="M37 45l6-26"/><circle cx="43" cy="12" r="8"/>',Shieldbearer:'<path class="fill" d="M11 20h26v15c-3 9-9 12-13 13-4-1-10-4-13-13z"/>',Bear:'<path d="M17 9a4 4 0 1 1 3-4M31 9a4 4 0 1 0-3-4M5 46l4-9M43 46l-4-9"/>'};
function hero(f){const c=f.c,w=c.weapon,hide=c.armour!=='None',skin=hide?'#8a6a46':'#7d8a80';
 const blade=w==='Steel Sword'?'<path d="M163 100L196 14l8-11v14l-30 88z" fill="#b8c4bd"/><path d="M154 97l30 11M168 106l-4 14"/>':w==='No spear'?'':`<path d="M160 138L198 24" stroke="#a88458" stroke-width="5"/><path d="${w==='Blunt spear'?'M193 24l2-17 10 2-1 17z':'M191 26L204 2l3 27z'}" fill="#b8c4bd"/>`;
 const bow=c.arrows==='No bow'?'':'<path d="M42 60C108 78 134 122 128 182M42 60l86 122" stroke="#d9a441"/><path d="M80 92l24 66 18-7-24-66z" fill="#465a66"/>'+Array.from({length:Math.min(f.arrows,6)},(_,i)=>`<path d="M${81+i*4} ${90-i}l-6-26" stroke="#d9a441"/>`).join('');
 const shield=c.shield==='Shield'?'<circle cx="46" cy="134" r="26" fill="#6b533a"/><circle cx="46" cy="134" r="7"/>':'<circle cx="46" cy="134" r="20" stroke="var(--soft)" stroke-dasharray="4 5"/>';
 return `<svg viewBox="0 0 210 186" role="img" aria-label="You: ${w==='No spear'?'unarmed':w}, ${hide?c.armour:'no armour'}, ${c.shield}, ${c.arrows}"><path d="M62 74C82 60 126 60 146 74l-10 62 4 48H68l4-48z" fill="${skin}"/>${hide?'<path d="M104 68v22M72 136h64M80 100l8 8M122 118l8 8"/>':''}<path d="M62 76C40 88 34 130 38 172l16 2c2-30 8-52 20-66" fill="${skin}"/><path d="M88 62v-12h28v14z" fill="#a9785c"/><circle cx="104" cy="38" r="23" fill="#4a382b"/><path d="M120 24q10 8 9 20l5 4-7 4q-2 9-11 11" fill="#a9785c"/>${bow}${shield}<path d="M146 76c24 12 34 38 32 58l-22-22-18-28" fill="${skin}"/>${blade}<circle cx="169" cy="112" r="9" fill="#a9785c"/></svg>`;}
// Where each enemy and label sits, so a redraw can slide them from there.
function spots(){const box=document.querySelector('#foes .bf');if(!box)return null;const b=box.getBoundingClientRect(),m={};
 box.querySelectorAll('.foe:not(.dead),.tag').forEach(el=>{const r=el.getBoundingClientRect();m[el.matches('.tag')?'t'+el.dataset.u:'f'+el.dataset.i]={x:r.left+r.width/2-b.left,y:r.bottom-b.top,w:r.width,tag:el.matches('.tag')};});return m;}
// Defeat: the character shakes and fades (slower than an enemy), stamina drains and the gear greys out.
function fall(f,stWas){if(f.over!=='lost')return;const still=f.fell||matchMedia('(prefers-reduced-motion:reduce)').matches;f.fell=true;
 const run=(q,frames,ms)=>document.querySelector(q)?.animate(frames,{duration:still?0:ms,delay:still?0:500,fill:'both'});
 const shake=[0,-9,9,-8,8,-6,6,-4,4,-2,2,0].map((x,i)=>({translate:`${x}px 0`,opacity:i<4?1:1-(i-3)/8}));
 run('#hero>svg',shake,2600);run('#me .bar.st i',[{width:stWas||'100%'},{width:'0%'}],2600);
 run('#gear',[{filter:'grayscale(0)',opacity:1},{filter:'grayscale(1)',opacity:.4}],2000);
 const label=document.querySelector('#me .bar.st')?.nextElementSibling;if(label)setTimeout(()=>label.textContent=`0/${f.max}`,still?0:3100);}
function glide(was,jump=[]){if(!was||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const now=spots();
 for(const k in now){const a=was[k],c=now[k];if(!a){const side=c.x<document.querySelector('#foes .bf').clientWidth/2?-1:1;
  document.querySelector(`#foes .bf ${k[0]==='t'?`.tag[data-u="${k.slice(1)}"]`:`.foe[data-i="${k.slice(1)}"]`}`).animate([{translate:`${side*160}px 0`,opacity:0},{translate:'0 0',opacity:1}],{duration:600,easing:'ease-out'});continue;}const dx=a.x-c.x,dy=a.y-c.y,sc=c.tag?1:a.w/c.w;if(Math.abs(dx)<1&&Math.abs(dy)<1&&Math.abs(sc-1)<.01)continue;
  const el=document.querySelector(`#foes .bf ${k[0]==='t'?`.tag[data-u="${k.slice(1)}"]`:`.foe[data-i="${k.slice(1)}"]`}`);
  if(jump.includes(+k.slice(1))){const from=`${dx}px ${dy}px`;el.animate([{translate:from,opacity:1},{translate:from,opacity:0,offset:.45},{translate:'0 0',opacity:0,offset:.55},{translate:'0 0',opacity:1}],{duration:700});continue;}
  el.animate([{translate:`${dx}px ${dy}px`,scale:sc},{translate:'0 0',scale:1}],{duration:600,easing:'cubic-bezier(.45,0,.25,1.18)'});}}
function army(f,intentText,status){
 if(f.foes[sel]?.wait)sel=f.foes.indexOf(alive(f)[0]);
 // Stage is drawn on a 414 x 391 grid taken from the "Full fight" mockup; cqw scales it with the screen.
 const u=v=>(v/4.14).toFixed(2)+'cqw';
 const units=[],used=new Set();
 f.foes.forEach((b,i)=>{const w=f.foes[b.ward];if(b.kind==='Shieldbearer'&&!b.wait&&b.hp&&b.intent!=='moving'&&w&&w.hp&&!used.has(b.ward)){used.add(i);used.add(b.ward);units.push({far:far(f,w),ids:[b.ward,i]});}});
 f.foes.forEach((e,i)=>{if(!used.has(i)&&!e.wait&&e.chase!==2&&e.layer!==0)units.push({far:far(f,e),ids:[i]});});
 const isUp=i=>f.foes[i].hp||f.foes[i].chase===2, pos=f.pos||(f.pos={});
 const fallen=units.filter(x=>!x.ids.some(isUp)).flatMap(x=>x.ids);units.splice(0,units.length,...units.filter(x=>x.ids.some(isUp)));
 units.sort((x,y)=>(f.foes[y.ids[0]].kind==='Leader')-(f.foes[x.ids[0]].kind==='Leader')||x.ids[0]-y.ids[0]);
 const standing=i=>f.foes[i].hp||f.foes[i].chase===2, on=i=>i===sel&&!f.over;
 const fig=(i,x,y,w)=>(isUp(i)&&(pos[i]={x,y,w}),`<div class="foe ${f.foes[i].kind==='Shieldbearer'?'sb':''} ${on(i)?'sel':''} ${standing(i)?'':'dead'}" data-i="${i}" role="button" tabindex="0" aria-label="${nm(f.foes[i])}" style="left:${u(x)};top:${u(y)};width:${u(w)}"><svg viewBox="0 0 50 50" aria-hidden="true">${BODY}${EMBLEM[f.foes[i].kind]}</svg></div>`);
 const label=(un,cx,bottom)=>{const ids=un.ids.filter(standing);if(!ids.length)return '';const pickd=ids.find(on),i=pickd??ids[0],e=f.foes[i],run=e.chase===2,hp=run?e.left:e.hp;
  const info=pickd===undefined?'':`<div><b>${e.kind==='Shieldbearer'?'Shield'+e.letter:nm(e)}</b> ${hp}/${e.max}</div>${bar(hp,e.max,run?'run':'')}`;
  return `<div class="tag ${info?'sel':''}" data-u="${un.ids[0]}" data-i="${i}" style="left:${u(cx)};bottom:${u(391-bottom)}">${info}<div class="intent">${intentText(f.foes[un.ids[0]])}</div></div>`;};
 f.jump=[];const waiting=f.ambush?0:f.foes.filter(e=>e.wait&&e.hp).length;
 // Rear: fleeing enemies in the gaps, then the line standing faintly among the distant figures.
 const gaps=units.filter(x=>x.far).length===2?[207,30,384,100,314]:[142,282,30,384,212];
 const fleeing=f.foes.map((e,i)=>i).filter(i=>f.foes[i].chase===2||f.foes[i].layer===0&&f.foes[i].hp).map((i,j)=>{const cx=gaps[j%5]+(j>4?18:0),e=f.foes[i],pickd=i===sel&&!f.over;
  return fig(i,cx-22,4,44)+`<div class="tag flee ${pickd?'sel':''}" data-u="${i}" data-i="${i}" style="left:${u(cx)};top:${u(46)}">${pickd?`<div><b>${nm(e)}</b> ${e.chase===2?e.left:e.hp}/${e.max}</div>`:''}<div class="intent">${e.chase===2?'Fleeing':intentText(e)}</div></div>`;}).join('');
 const line=(f.ambush?[]:f.queue||[]).filter(i=>f.foes[i].wait&&f.foes[i].hp), xs=[1,116,128,143,256,270,284,397], ys=[36,28,38,18,26,32,22,40];
 const distant=Array.from({length:Math.max(8,line.length)},(_,j)=>{const i=line[j],w=i===undefined?16:22;
  return `<svg class="faint ${i===undefined?'':'held'}" viewBox="0 0 50 50" aria-hidden="true" style="left:${u(xs[j%8]+(j>7?9:0))};top:${u(ys[j%8]-(j>7?12:0))};width:${u(w)}">${BODY}${i===undefined?'':EMBLEM[f.foes[i].kind]}</svg>`;}).join('');
 const ghosts=fallen.filter(i=>pos[i]&&!pos[i].gone).map(i=>{const p=pos[i];p.gone=true;return fig(i,p.x,p.y,p.w);}).join('');
 const draw=(list,rear)=>{const n=list.length,k=n>3?3/n:1;
  const was=i=>pos[i]&&pos[i].x+pos[i].w/2;
  const order=list.every(un=>pos[un.ids[0]])?[...list].sort((p,q)=>was(p.ids[0])-was(q.ids[0])):n===3?[list[1],list[0],list[2]]:list;
  const boss=!rear&&n===2?order.findIndex(un=>f.foes[un.ids[0]].kind==='Leader'):-1;
  if(boss===0){order.reverse();if(was(order[0].ids[0])>was(order[1].ids[0]))f.jump.push(...order[0].ids);}
  const mid=order.findIndex(un=>un.ids[0]===f.centre);
  if(!rear&&n===3&&mid>=0)order.splice(1,0,...order.splice(mid,1));
  const slots=order.map((un,j)=>{const centre=n===3?j===1:n<3;const cx=n>3?414*(j+.5)/n:n===3?[67,207,347][j]:n===2?[138,276][j]:rear?207:276;return{un,cx,centre,lift:!rear&&n===2&&j===0?22:0};});
  slots.sort((p,q)=>p.centre-q.centre);
  return slots.map(({un,cx,centre,lift})=>{
   const w=(rear?92:centre?186:171)*k,top=(rear?(centre?31:40):(centre?172:144))-lift;
   const [w0,b0]=un.ids.map(was), side=b0!==undefined&&w0!==undefined&&b0!==w0?Math.sign(b0-w0):cx>207?1:-1;
   let h=fig(un.ids[0],cx-w/2,top,w);
   if(un.ids.length>1){const g=w*.82,dx=side*w*.12;h+=fig(un.ids[1],cx+dx-g/2,top+w*.26,g);}
   return h+label(un,cx,top+w*(f.foes[un.ids[0]].kind==='Leader'?.01:.12));}).join('');};
 return `<div class="bf"><div class="farPanel"></div>${distant}<div class="rankName ar">At range</div><div class="rankName">Rear${waiting?` · ${waiting} waiting`:''}</div><div class="near"><div class="rankName">In reach</div></div>${fleeing}${ghosts}${draw(units.filter(x=>x.far),true)}${draw(units.filter(x=>!x.far),false)}</div>`;}
let pick='';
// Why a move is unavailable: [label on the button, sentence for the preview].
function why(f,a,i){const t=f.foes[i];if(f.st<costOf(f,a))return['Low ST','Not enough stamina.'];
 if(a==='shoot'&&!f.arrows)return['No arrows','You have no arrows.'];
 if((a==='strike'||a==='power'||a==='close'&&!f.foes.some(isQ))&&f.c.weapon==='No spear')return['Unarmed','You need a weapon.'];
 if((a==='strike'||a==='power')&&t?.chase===2)return['Fleeing','You cannot reach a fleeing enemy.'];
 if((a==='strike'||a==='shoot')&&t?.hp&&covered(f,t))return['Shielded',nm(t)+' is shielded.'];
 if((a==='strike'||a==='power')&&t&&far(f,t))return['At range',nm(t)+(t.kind==='Boar'?' is at range. Wait for it to charge, or shoot.':' is at range. Close in first.')];
 if(a==='close')return['No need','No one is at range.'];return['Unavailable','Not available now.'];}
let shown=false;
const shortTag=h=>/dodge failed/.test(h)?'dodge failed':/too quick/.test(h)?"can't dodge":/dodged/.test(h)?'dodged':/halve|half/.test(h)?'halved':/gets past|too tired/.test(h)?'got through':/can't be/.test(h)?"can't block":/blocked/.test(h)?'blocked':'';
function result(f){const t=f.turn,hits=(t.hits||[]).map(([n,who,how])=>[n,who,shortTag(how),how]);let top=t.top;
 const def=['Guard','Shield','Dodge'].includes(t.act);
 if(def){const count={};for(const h of hits)if(h[2])count[h[2]]=(count[h[2]]||0)+1;
  const drained=hits.reduce((n,h)=>n+(+(h[3].match(/(\d+) stamina drained/)||[0,0])[1]),0);
  top=[`${t.act}: ${['blocked','halved','dodged','got through','dodge failed',"can't block","can't dodge"].filter(k=>count[k]).map(k=>(k==='got through'?'failed':k)+' '+count[k]).join(', ')||'no attacks came'}`,...t.top.slice(1),...(drained?[`Shield drained ${drained} stamina.`]:[])];}
 const over=f.over?`<div>${f.foes.every(e=>QUARRY[e.kind]||e.absent)?'':`<b>${RESULT[f.over]}.</b> `}${f.log}</div>`:'';
 const damage=f.over==='fled'||f.over==='paid'?'':`<hr><b>Damage taken: ${t.total}</b>${lines(hits.map(([n,who,tag])=>`${n} from ${who}${tag?' ('+tag+(tag==='blocked'&&n?', chip damage':'')+')':''}`))}`;
 return `<div class="panel"><div class="log" aria-live="polite">${over}<b>${lines(top)}</b>${damage}<details><summary>Details</summary>${f.over?report(f):turnHTML(t)}</details></div>${f.over&&!opts.done?'':'<button id="next">Continue</button>'}</div>`;}
function moves(f){if(f.over||(shown&&f.turn))return result(f);const name=a=>a==='guard'&&shielded(f)?'Shield':ACTS[a][0];
 const row=(cls,list)=>`<div class="moves ${cls}">${list.map(a=>{const ok=can(f,a,sel),c=costOf(f,a);return `<button data-a="${a}" class="${ok?'':'off'}" aria-pressed="${pick===a}">${name(a)}<small>${ok?(c?c+' ST':'Free'):why(f,a,sel)[0]}</small></button>`}).join('')}</div>`;
 const t=f.foes[sel],ok=pick&&can(f,pick,sel),aimed=['strike','power','shoot'].includes(pick)&&t;
 const info=!pick?`<div>${!f.turn&&f.intro||'Read their intent, then choose a move.'}</div>`:`<div><b>${name(pick)}${aimed?' → '+nm(t):''}</b><br>${ok?ACTS[pick][1](f):why(f,pick,sel)[1]}</div>`;
 return `<div class="panel"><div class="preview" aria-live="polite">${info}${ok?'<button id="confirm">Confirm</button>':!pick&&f.turn?'<button id="last" class="quiet">Last turn</button>':''}</div>${row('',['strike','power','shoot'])}${row('block',['guard','dodge'])}${row('able',['rest','close','flee'])}</div>`;}
function draw(){const f=F;const scroll=$('arena').dataset.y|0;const up=e=>e&&(e.hp>0||e.chase===2);if(!up(f.foes[sel])){sel=f.foes.findIndex(e=>e.hp>0);if(sel<0)sel=f.foes.findIndex(up);}
 const top=$('foes')?.scrollTop||0;
 const SHORT={unaware:'Unaware',spooked:'Spooked',quick:'Quick',heavy:'Heavy',open:'Off balance: double damage',reload:'Reloading',wait:'Holding back',aim:'Aiming',moving:'Moving: exposed'};
 const intentText=e=>{if(e.intent==='arrive'&&e.hp)return 'Arriving';if(e.chase===2)return f.arrows?'Fleeing: shoot now':'Fleeing';if(!e.hp)return e.ran?'Fled':'Down';if(e.intent==='cover')return f.foes[e.ward]?.hp?'Guarding':'Shield raised';
  if(e.intent!=='quick'&&e.intent!=='heavy')return SHORT[e.intent];return `${KINDS[e.kind].aim&&e.intent==='heavy'?'Aimed shot':e.kind==='Boar'&&e.intent==='heavy'?'Charge':SHORT[e.intent]} ${KINDS[e.kind][e.intent]}`;};
 const status=e=>e.hp?[covered(f,e)&&'Shielded',far(f,e)&&'range'].filter(Boolean).join(' · '):'';
 const meter=(label,v,m,cls='')=>`<div class="line"><b>${label}</b>${bar(v,m,cls)}<span>${v}/${m}</span></div>`;
 const was=spots(),stWas=document.querySelector('#me .bar.st i')?.style.width;$('arena').innerHTML=''+(opts.back?'<div class="top"><button id="back">Back to setup</button><button id="restart">Restart fight</button></div>':'')+'<div id="foes" class="army">'+army(f,intentText,status)+
 `</div><div id="hero">${hero(f)}${gear(f)}</div><div class="card" id="me">${meter('HP',f.hp,10)}${meter('ST',f.st,f.max,'st')}</div>${moves(f)}`;
 glide(was,f.jump);fall(f,stWas);
 for(const[who,n]of f.fx){const el=who==='me'?$('me'):$('foes').querySelector(`[data-i="${who}"]`);if(!el)continue;el.classList.add('hit');el.insertAdjacentHTML('beforeend',`<span class="pop">−${n}</span>`);}f.fx=[];$('foes').scrollTop=top;
 if(opts.back){$('back').onclick=opts.back;$('restart').onclick=opts.restart;}
 $('arena').querySelectorAll('.foe').forEach(el=>el.onclick=el.onkeydown=ev=>{if(ev.key&&ev.key!=='Enter')return;sel=+el.dataset.i;draw();});
 $('arena').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(pick===b.dataset.a&&can(F,pick,sel)){const a=pick;pick='';shown=true;play(a);return;}pick=b.dataset.a;draw();$('arena').querySelector(`[data-a="${pick}"]`)?.focus({preventScroll:true});});
 const go=$('confirm');if(go)go.onclick=()=>{const a=pick;pick='';shown=true;play(a);};const next=$('next');if(next)next.onclick=()=>{if(F.over)return opts.done();shown=false;draw();};const last=$('last');if(last)last.onclick=()=>{shown=true;draw();};$('arena').scrollTop=scroll;$('arena').onscroll=()=>$('arena').dataset.y=$('arena').scrollTop;}

function play(a){const before=F.arrows;act(F,a,sel);opts.turn?.(a,before-F.arrows);draw();}
function open(f,o={}){F=f;opts=o;sel=0;pick='';shown=false;
 if(!$('arena'))document.body.append(Object.assign(document.createElement('div'),{id:'arena'}));
 const el=$('arena');el.dataset.y=0;el.innerHTML='';el.className='on';draw();}
function close(){const el=$('arena');if(el){el.className='';el.innerHTML='';}}
return{open,close};
})();
