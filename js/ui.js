function fmtHours(hours){
 const total=Math.max(0,Math.round(hours*60)),h=Math.floor(total/60),m=total%60;
 return m?`${h}h ${m}m`:`${h}h`;
}
function skyArc(t){
 const night=!light(),at=(h,r)=>{const a=Math.PI*(1-h/12);return[(60+r*Math.cos(a)).toFixed(1),(56-r*Math.sin(a)).toFixed(1)]};
 const ticks=Array.from({length:13},(_,h)=>`<line x1="${at(h,43)[0]}" y1="${at(h,43)[1]}" x2="${at(h,h%3?47:49)[0]}" y2="${at(h,h%3?47:49)[1]}"/>`).join('');
 const [x,y]=at(night?6:t,45),label=night?'Night':`${fmtHours(12-t)} of daylight left`;
 return `<svg class="sky" viewBox="0 0 120 66" role="img" aria-label="${label}"><title>${label}</title><path d="M15 56A45 45 0 0 1 105 56" fill="none" stroke="currentColor" stroke-width="1.5"${night?' stroke-dasharray="3 4"':''}/><g stroke="currentColor">${ticks}</g><text x="${x}" y="${y}" font-size="17" text-anchor="middle" dominant-baseline="central">${night?'🌙':'☀️'}</text></svg>`;
}
function renderHud(){
 const elapsed=S.t;
 $('clock').textContent=`Day ${!L&&!TRIP&&S.day===1&&S.t===0&&S.home<.001?0:S.day}`;
 $('clock').title='A day has 12 hours of daylight.';
 $('daylight').innerHTML=skyArc(elapsed);
 $('health').textContent=`${S.hp} / 10`;
 const bar=(id,v,max)=>$(id).replaceChildren(...Array.from({length:max},(_,i)=>Object.assign(document.createElement('i'),{className:i<v?'on':''})));
 bar('health-bar',S.hp,10);
 $('pack-count').textContent=`${slots()}/${12+S.frame*2}`;
 const f=L&&L.f;$('bar').hidden=!!f;$('stamina-row').hidden=!f;$('status').classList.toggle('fighting',!!f);
 if(f){bar('stamina-bar',f.st,f.max);$('stamina').textContent=`${f.st} / ${f.max}`;}
 $('condition').textContent=S.hungry?'Hungry':S.fed?'Well fed':'Ready';
 $('distance').textContent=`Ring ${Math.round(S.home*2)}`;
 syncMap();
}
function renderChoices(opts){
 $('opts').replaceChildren(...opts.filter(Boolean).map(([label,fn])=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}));
}
function syncAbandonButton(){if(!$('abandon-btn'))return;const active=!!(S&&(S.home>.001||L||TRIP));const moving=!!(TRIP&&['travel','moving-to-detour','moving-to-destination'].includes(TRIP.phase));$('abandon-btn').hidden=!active;$('abandon-btn').disabled=moving;$('abandon-btn').title=moving?'Available when movement stops.':'';}
function noteScreen(msg,resume){ACTIVE_SCREEN={msg,opts:[],resume:resume||null};syncAbandonButton();}
function restoreScreen(screen){
 if(screen?.resume)return screen.resume();
 if(screen)return show(screen.msg,screen.opts||[]);
 if(TRIP)return showWarning();
 if(L)return site('You remain at this location.');
 home('You are at Home.');
}
function setView(v){
 $('phone').dataset.view=v;$('pack-tab').setAttribute('aria-pressed',v==='pack');$('more-tab').setAttribute('aria-pressed',v==='more');
 if(v==='pack')$('pack-panel').open=true;$('middle').scrollTop=0;
}
for(const v of['pack','more'])$(v+'-tab').onclick=()=>setView($('phone').dataset.view===v?'':v);
function paintMsg(msg){
 $('msg').replaceChildren(...String(msg).split('\f').map(part=>{const d=document.createElement('div'),[a,b]=part.split('\v');d.className='part';
  if(b===undefined)d.textContent=a;else d.append(Object.assign(document.createElement('b'),{textContent:a}),b);return d;}));
}
function show(msg,opts){
 setView('');mapOpen=false;const listAt=$('opts').scrollTop;
 if(String(msg).includes('across the line'))requestAnimationFrame(()=>$('opts').scrollTop=listAt);
 DROP_SESSION=null;
 const choices=opts.filter(Boolean);ACTIVE_SCREEN={msg,opts:choices,resume:null};
 renderHud();
 paintMsg(msg);
 renderChoices(choices);
 renderPack();
 drawFoes();
 // Keep the in-progress route visible while detour and warning choices are shown.
 renderWorldMap(TRIP);
 syncAbandonButton();
 saveGame();
}
const home=m=>show(m,[['Set out',()=>setOut(()=>home(m))],['Pack and stash',()=>packMenu(m)],['Craft',()=>homeCraft()],['Upgrade gear',shop],['Shop',()=>gearShop()]]);
function moveOn(){show('What would you like to do?',[
 ['Choose a new destination',()=>setOut(()=>moveOn())],
 ['Walk Home',leave(walkHome)],
 ['Back',()=>site('You decide to stay at this location.')]
]);}
