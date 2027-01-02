// ---- Settings (kept separately from the game save) ----
(()=>{
const{RULES,KINDS,SHARED}=FX,STORE='deadReckoningCombat';let saved={};try{saved=JSON.parse(localStorage.getItem(STORE))||{};}catch{}
$('settings').insertAdjacentHTML('beforeend','<p>Fight changes apply to the next fight. Rates and groups apply to places not yet rolled or met.</p><div id="rules"></div><p id="saveNote"></p><button id="defaults">Default settings</button><button id="exportSettings">Export settings</button><button id="importSettings">Import settings</button><input id="settingsFile" type="file" accept=".json" hidden>');
const write=()=>{try{localStorage.setItem(STORE,JSON.stringify(saved));$('saveNote').textContent='Saved.';}catch{$('saveNote').textContent='Could not save in this browser.';}};
const save=(k,v)=>{saved[k]=v;write();};
const SETTINGS=[...FX.SETTINGS,['Loot','Steel Sword chance %',RULES,'swordChance']];
const grids={},mirrors=[];
// Chances stop at 100%. Other settings, such as damage and stamina, have no upper limit.
const limit=label=>/chance|frequency|flee on death/i.test(label)?100:Infinity;
// Settings saved by earlier versions used other names.
const oldId=(head,label,key)=>key==='quickDmg'||key==='heavyDmg'?'Thug|'+label:head.endsWith(' damage')&&head!=='Enemy damage'?'Player damage|'+label:'';
for(const[head,label,obj,key]of SETTINGS){const id=head+'|'+label;const shared=SHARED.includes(head)&&(key==='quick'||key==='heavy');const was=saved[id]??saved[oldId(head,label,key)]??(key==='noRepeat'?saved[head+'|No heavy twice in a row']:undefined)??saved['Enemies|'+head+' '+label.toLowerCase()];if(!shared&&typeof was===typeof obj[key])obj[key]=typeof was==='number'?Math.min(limit(label),was):was;if(!grids[head]){const d=document.createElement('details'),h=document.createElement('summary'),g=document.createElement('div');h.innerHTML=`<b>${head}</b>`;h.style.padding='8px 0';g.className='set';d.append(h,g);$('rules').append(d);grids[head]=g;}
 const l=document.createElement('label'),i=document.createElement('input'),tick=typeof obj[key]==='boolean';l.textContent=label+' ';i.type=tick?'checkbox':'number';
 if(tick)i.checked=obj[key];else{i.min=key==='hp'?1:0;if(limit(label)===100)i.max=100;i.value=obj[key];i.style.cssText='width:100%;font:inherit;color:var(--ink);background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:6px';}
 i.onchange=()=>{if(tick)obj[key]=i.checked;else i.value=obj[key]=Math.min(limit(label),Math.max(+i.min,Math.round(+i.value||0)));save(id,obj[key]);mirrors.forEach(m=>m());};if(shared){i.disabled=true;i.style.opacity=.6;l.append(' (set in Enemy damage)');mirrors.push(()=>i.value=obj[key]);}l.append(i);grids[head].append(l);}

// Encounters
const section=(title,into)=>{const d=document.createElement('details'),h=document.createElement('summary'),box=document.createElement('div');h.textContent=title;h.style.padding='8px 0';box.className='set';d.append(h,box);into.append(d);return box;};
const field=(box,label,obj,key,max)=>{const id='enc|'+box.dataset.id+'|'+key,l=document.createElement('label'),i=document.createElement('input');if(typeof saved[id]==='number')obj[key]=saved[id];i.type='number';i.min=0;i.max=max;i.step='any';i.value=obj[key];i.style.cssText='width:100%;font:inherit';
 i.onchange=()=>{let v=Math.min(max,Math.max(0,+i.value||0));if(max===4)v=Math.round(v);i.value=obj[key]=v;save(id,v);};l.textContent=label;l.append(i);box.append(l);};
const top=section('Encounters',$('rules'));top.dataset.id='all';field(top,'Warning detour %',ENC,'warn',100);
ENC.layers.forEach((l,n)=>{const box=section(n<6?`Layer ${n+1}`:'Layer 7 and beyond',$('rules'));box.dataset.id=n;field(box,'Bear chance %',l,'bear',100);field(box,'Bandit chance %',l,'bandit',100);
 for(const o of['a','b']){const sub=document.createElement('div');sub.dataset.id=n+o;sub.innerHTML=`<b>Group ${o.toUpperCase()}</b>`;box.append(sub);for(const k of['Thug','Brute','Shieldbearer','Archer','Leader'])field(sub,k+'s',l[o],k,4);field(sub,'Weighting',l[o],'w',100);}});
$('defaults').onclick=()=>{try{localStorage.removeItem(STORE);}catch{}location.reload();};
$('exportSettings').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({app:'Dead Reckoning',format:1,settings:saved},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='dead-reckoning-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('importSettings').onclick=()=>$('settingsFile').click();
$('settingsFile').onchange=()=>{const file=$('settingsFile').files[0];if(!file)return;const r=new FileReader();r.onload=()=>{try{const p=JSON.parse(r.result),inc=p.settings??p;if(!inc||typeof inc!=='object'||Array.isArray(inc))throw 0;localStorage.setItem(STORE,JSON.stringify(inc));location.reload();}catch{$('saveNote').textContent='Could not import that file.';}};r.readAsText(file);};
})();
