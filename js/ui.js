function fmtHours(hours){
 const total=Math.max(0,Math.round(hours*60)),h=Math.floor(total/60),m=total%60;
 return m?`${h}h ${m}m`:`${h}h`;
}
// The sun's path across the top bar: sunrise on the left, sunset on the right. At night the moon sits at the top.
function skyPath(t){
 const night=!light(),f=night?.5:Math.max(0,Math.min(1,t/12)),x=14+332*f,y=40-104*f*(1-f);
 return `<svg class="sky" viewBox="0 0 360 46"><path d="M14 40Q180 -12 346 40" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="2"${night?' stroke-dasharray="3 5"':''}/><path d="M0 40H360" stroke="currentColor" stroke-opacity=".3"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="22" text-anchor="middle" dominant-baseline="central">${night?'🌙':'☀️'}</text></svg>`;
}
// The bar turns warm for the last 3 hours of light, which is also when sleeping becomes possible.
const skyTime=t=>!light()?'night':t>=8.999?'dusk':'day';
function renderHud(){
 const elapsed=S.t;
 $('clock').textContent=`Day ${!L&&!TRIP&&S.day===1&&S.t===0&&S.home<.001?0:S.day}`;
 $('clock').title='A day has 12 hours of daylight.';
 $('daylight').innerHTML=skyPath(elapsed);$('status').dataset.sky=skyTime(elapsed);
 $('light-left').textContent=light()?`${fmtHours(12-elapsed)} of light`:'Night';
 $('health').textContent=`${S.hp} / 10`;
 const bar=(id,v,max)=>$(id).replaceChildren(...Array.from({length:max},(_,i)=>Object.assign(document.createElement('i'),{className:i<v?'on':''})));
 bar('health-bar',S.hp,10);
 $('pack-count').textContent=`${slots()}/${12+S.frame*2}`;
 const f=L&&L.f;$('bar').hidden=!!f;$('stamina-row').hidden=!f;$('status').classList.toggle('fighting',!!f);
 if(f){bar('stamina-bar',f.st,f.max);$('stamina').textContent=`${f.st} / ${f.max}`;}
 const state=S.hungry?'Hungry':S.fed?'Well fed':'';$('condition').textContent=state;$('condition').hidden=!state;$('condition').classList.toggle('bad',!!S.hungry);
 $('distance').textContent=`Ring ${Math.round(S.home*2)}`;
 syncMap();
}
function renderChoices(opts){
 $('opts').replaceChildren(...opts.filter(Boolean).map(([label,fn])=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}));
}
function syncAbandonButton(){if(!$('abandon-btn'))return;const active=!!(S&&(S.home>.001||L||TRIP));const moving=!!(TRIP&&['travel','moving-to-detour','moving-to-destination'].includes(TRIP.phase));$('abandon-btn').hidden=!active;$('abandon-btn').disabled=moving;$('abandon-btn').title=moving?'Available when movement stops.':'';}
function noteScreen(msg,resume){ACTIVE_SCREEN={msg,opts:[],resume:resume||null};syncAbandonButton();}
// Screens whose choices depend on what you carry say how to draw themselves again.
// fn is given a message after a drop, and nothing when simply returning to the screen.
function onRedraw(fn){ACTIVE_SCREEN.redraw=fn;}
function restoreScreen(screen){
 if(screen?.redraw)return screen.redraw();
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
