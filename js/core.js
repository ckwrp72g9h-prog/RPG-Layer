const $=id=>document.getElementById(id),R=Math.random,ch=p=>R()<p,pick=a=>a[R()*a.length|0];
const light=()=>S.t<11.999,fits=h=>S.t+h<=12.001;
const halfOf=n=>Math.floor(n/2)+(n%2&&ch(.5)?1:0);
