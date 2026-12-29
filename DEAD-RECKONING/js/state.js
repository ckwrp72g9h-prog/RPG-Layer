const blank=()=>({rotten:0,raw:0,ready:0,fruit:0,wood:0,fibre:0,shoots:0,flint:0,cord:0,gold:0,spear:0,sword:0,blunt:0,bow:0,rod:0,farrows:0,bait:0,feathers:0,hide:0,pelt:0,salted:0});
const STACKS=['raw','ready','fruit','wood','fibre','shoots','flint','cord','gold','hide','pelt','feathers'],KIT=['sword','spear','blunt','bow','rod','farrows','bait'];
const U={bow:0,barbs:0,armour:0,frame:0,pelt:0};
let S,H,L,stash=blank(),TRIP=null,WORLD=null,ACTIVE_SCREEN=null,REROUTE=null,BOARD={};
let DROP_SESSION=null;
function start(kit={}){const h=held();TRIP=null;WORLD=null;REROUTE=null;ACTIVE_SCREEN=null;L=null;H=blank();for(const k of KIT)H[k]=kit[k]||0;
 H.blunt=0;stash.blunt=0;
 const meal=Math.max(0,1-h.meals);
 S={day:1,t:0,hp:10,iron:Math.max(kit.iron||0,6-h.iron-H.farrows,0),lines:kit.lines||0,salt:Math.max(kit.salt||0,4-h.salt),meals:meal,freeMeal:meal,roll:U.pelt?0:h.roll?Math.min(2,kit.roll||0):2,home:0,hungry:false,fed:false,blade:6,spearUse:0,frame:U.frame,peltBed:U.pelt,loose:null};
 home('You are at Home, fed and ready.')}
const held=()=>U.held||={meals:0,iron:0,salt:0,roll:0};
