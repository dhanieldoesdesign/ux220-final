/* ============================================================
   Editor state, undo snapshot, tool/level/view setup
   - logic()  cached logic for the simulate mode
   - reindex()  cell to items map
   - load() / exportObj()  level JSON
   - setTool() / setView()
   ============================================================ */
/* ---------- puzzle logic: the same code the game runs (shared block above), evaluated on copies so no state leaks into the level ---------- */
const CONS=['door','holo','lamp'],SOL=['block','crate','crate2','door'],GL={and:'AND',or:'OR',not:'NOT',xor:'XOR',timer:'TIME',toggle:'TGL'},isFloor=i=>isCond(i)||isGate(i),simSt=new Map();
/* logic is rebuilt only when something that matters to it changed (not on every mouse move) */
const idm=new WeakMap();let idn=0,lgSig='',lgVal=null;const idOf=o=>{if(!idm.has(o))idm.set(o,++idn);return idm.get(o)};
function logic(){
  let sg=sim?'S':'s';S.items.forEach(i=>{if(isFloor(i)||CONS.includes(i.t))sg+='|'+idOf(i)+i.t+i.x+','+i.z+','+(i.w||1)+','+(i.d||1)+','+(i.rot||0)+','+(i.dur||0)+','+(i.auto?1:0)+(pressed.has(i)?'p':'')});
  if(lgVal&&sg==lgSig)return lgVal;
  const cl=S.items.map(i=>({...i,o:i})),by=new Map(),flc=new Map();
  cl.forEach(c=>{by.set(c.o,c);c.on=pressed.has(c.o);
    if(isFloor(c))lcells(c).forEach(([x,z])=>{const k=ck(x,z);if(!flc.has(k))flc.set(k,[]);flc.get(k).push(c)})});
  const L=buildLogic(cl,flc);
  if(sim){cl.forEach(c=>{if(isGate(c)){const s=simSt.get(c.o);if(s){c.tg=s.tg;c.pin=s.pin}}});L.simple=true;evalLogic(L,0);
    cl.forEach(c=>{if(isGate(c))simSt.set(c.o,{tg:c.tg,pin:c.pin})})}
  lgSig=sg;return lgVal={L,by,warn:null}}

/* ---------- state ---------- */
let S={name:'my level',spawn:null,items:[],zones:[],ground:{}},LVD=0,view='level',csel=null,clip=null,sel=null,tool='block',sim=false,pressed=new Set(),hover=null,drag=null,space=false,stackMode=false,zsel=-1;
let colM=new Map(),undoS=[];
const V={ox:0,oy:0,cs:26},framed=window.parent!==window;
/* colM: cell -> every item covering it, topmost stack level first */
function reindex(){colM=new Map();S.items.forEach(i=>cellsOf(i).forEach(([x,z])=>{const k=ck(x,z);if(!colM.has(k))colM.set(k,[]);colM.get(k).push(i)}));
  colM.forEach(a=>a.sort((p,q)=>(q.st||0)-(p.st||0)||(ASSETS[q.t].layer=='obj')-(ASSETS[p.t].layer=='obj')))}
function save(){try{localStorage.setItem('editor_level',JSON.stringify(S))}catch(e){}}
function load(d){
  if(!d||!Array.isArray(d.items))throw new Error('bad');
  const items=[];
  d.items.forEach(i=>{const a=ASSETS[i&&i.t];if(!a)return;const o={t:i.t,x:Math.round(+i.x||0),z:Math.round(+i.z||0)};
    for(const k in a.defaults)o[k]=i[k]!==undefined?i[k]:a.defaults[k];o.st=Math.max(0,Math.min(8,Math.round(+i.st||0)));if(o.rot!==undefined)o.rot=((Math.round(+o.rot)||0)%4+4)%4;items.push(o)});
  S={name:String(d.name||'untitled').slice(0,40),spawn:Array.isArray(d.spawn)&&d.spawn.length==2?[Math.round(d.spawn[0]),Math.round(d.spawn[1])]:null,items,
    ground:(()=>{const g={};(Array.isArray(d.ground)?d.ground:[]).forEach(a=>{if(!Array.isArray(a))return;const x=Math.round(+a[0]),z=Math.round(+a[1]),n=Math.max(1,Math.min(4,Math.round(+a[2]||1)));if(Number.isFinite(x)&&Number.isFinite(z)&&!reserved(x,z))g[ck(x,z)]=n});return g})(),
    zones:(Array.isArray(d.zones)?d.zones:[]).filter(z=>z).map((z,k)=>({name:String(z.name||'Area '+(k+1)).slice(0,24),x:Math.round(+z.x||0),z:Math.round(+z.z||0),w:Math.max(1,Math.round(+z.w||1)),d:Math.max(1,Math.round(+z.d||1))}))};
  sel=null;zsel=-1;simSt.clear();pressed.clear();undoS=[];$('#name').value=S.name;reindex();props();draw();save()}
const exportObj=()=>({version:2,cell:.5,name:S.name,spawn:S.spawn,zones:S.zones.map(z=>({...z})),ground:Object.entries(S.ground).map(([k,n])=>{const [x,z]=k.split(',').map(Number);return[x,z,n]}),items:S.items.slice().sort((a,b)=>(a.st||0)-(b.st||0)||a.z-b.z||a.x-b.x).map(i=>({...i}))});

/* ---------- tools ---------- */
function mkTool(box,[id,label,key,col]){
  const b=document.createElement('button');b.className='tool';b.dataset.t=id;
  b.innerHTML='<i style="background:'+col+'"></i><span>'+label+'</span><kbd>'+key.toUpperCase()+'</kbd>';
  b.onclick=()=>setTool(id);box.appendChild(b)}
TOOLS.forEach(t=>mkTool($('#tools'),t));
Object.entries(ASSETS).forEach(([k,a])=>mkTool($('#els'),[k,a.label,a.key,a.color]));
const lvB=$('#lvls');[0,1,2,3,4].forEach(n=>{const b=document.createElement('button');b.textContent=n?'-'+n:'0';b.dataset.n=n;b.setAttribute('aria-pressed',n==0);
  b.onclick=()=>{LVD=n;lvB.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.n==n));draw()};lvB.appendChild(b)});
function setView(v){view=v;document.querySelectorAll('#vtabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));draw()}
document.querySelectorAll('#vtabs button').forEach(b=>b.onclick=()=>setView(b.dataset.v));
function setTool(t){tool=t;if(t=='floor'&&view!='ground')setView('ground');else if(t!='floor'&&t!='select'&&t!='pan'&&view=='ground')setView('level');document.querySelectorAll('.tool').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==t));
  $('#cv').style.cursor=t=='pan'?'grab':'crosshair';props();draw()}
