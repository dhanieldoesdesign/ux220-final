/* ============================================================
   Toasts, checkpoint pedestals, home/respawn, level import, editor overlay bridge
   - toast(text)  messages, only shown in debug mode
   - nearCp() / useCp() / cpPrompt()  checkpoints
   - holoPrompt()  big hologram message on screen while standing on a hologram tile
   - goHome() / dropPlayer()  R behaviour
   - importLevel(txt)  load level JSON
   - openEditor() / closeEditor()
   ============================================================ */
/* import: file picker, drag-and-drop, the built-in editor, and the last uploaded level is remembered */
let tt=0;function toast(t,force){if(!debug&&!force)return;const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2600)}
const spawnXZ=()=>LVL&&LVL.spawn?[(LVL.spawn[0]+.5)*CELL,(LVL.spawn[1]+.5)*CELL]:[0,0];
/* checkpoint pedestals: stand next to one and press E to switch it on or off; R then returns you to the active one */
function nearCp(){const L=LVL;if(!L||!pu||!pu.landed||homing||mode!='world')return null;let b=null,bd=.62;
  L.cps.forEach(f=>{const d=Math.hypot(pu.x-(f.x0+f.x1)/2,pu.z-(f.z0+f.z1)/2);if(d<bd&&Math.abs(pu.y-f.y0)<.5){bd=d;b=f}});return b}
function useCp(){const f=nearCp();if(!f)return false;
  if(f.on){f.on=false;if(checkpoint===f)checkpoint=null;toast('CHECKPOINT OFF')}
  else{LVL.cps.forEach(o=>o.on=false);f.on=true;checkpoint=f;toast('CHECKPOINT SET')}return true}
const cpp=$('#cpp'),_cv=new THREE.Vector3();
function cpPrompt(){const f=editorOpen?null:nearCp();if(!f){cpp.style.display='none';return}
  cpp.lastChild.textContent=f.on?'TURN OFF CHECKPOINT':'SET CHECKPOINT';_cv.set(pu.x,pu.y+1.15,pu.z).project(ca);
  cpp.style.display='flex';cpp.style.left=((_cv.x*.5+.5)*W)+'px';cpp.style.top=((-_cv.y*.5+.5)*Hh)+'px'}
/* hologram tiles: while you stand on a lit hologram, its text also shows large on screen (same holographic look), so it is readable at any zoom */
const holoEl=$('#holoui'),holoP=holoEl.firstElementChild;let holoCur=null;
function holoPrompt(){
  let h=null;const L=LVL;
  if(L&&pu&&pu.landed&&!homing&&mode=='world'&&!editorOpen)h=L.holos.find(f=>f.k>.5&&f.text&&pu.x>=f.x0-.08&&pu.x<=f.x1+.08&&pu.z>=f.z0-.08&&pu.z<=f.z1+.08&&Math.abs(pu.y-f.y0)<.5)||null;
  if(h!==holoCur){holoCur=h;if(h)holoP.textContent=String(h.text).toUpperCase();holoEl.classList.toggle('on',!!h)}}
/* R: on the home plate it leaves to the menu; anywhere else it just drops you back onto the home plate (or the latest checkpoint, once the level has any) */
const onHome=()=>pu.landed&&pu.y>.85&&Math.abs(pu.x)<=1.02&&Math.abs(pu.z)<=1.02;
const mkPlayer=(x,z)=>({x,z,top:99,y:Hh/(2*K*1.2*.816)+3,vy:0,vx:0,vz:0,sp:0,a:0,ha:0,rel:0,wt:0,bt:-1,nb:1.5,landed:false,sx:0,sv:0,lw:0,ly:0,lpi:0,pit:0,asp:0,pk:0,wk:0,sqz:0});
/* going home breaks the player apart (same as leaving), then drops a fresh one in */
function goHome(){if(!pu.landed||homing||brk>=0)return;explode();homing=true;pu=null;keys.clear()}
function dropPlayer(){const s=spawnXZ();pu.x=s[0];pu.z=s[1];
  pu.y=Hh/(2*K*1.2*.816)+3;pu.top=99;pu.vy=pu.vx=pu.vz=0;pu.landed=false;pu.a=pu.ha=0}
function importLevel(txt,quiet,noSave){
  try{const d=JSON.parse(txt);if(!d||!Array.isArray(d.items))throw 0;
    if(d.version!==2){toast('OLD LEVEL FORMAT - RE-SAVE IT IN THE EDITOR');return false}
    buildLevel(d);
    if(!noSave)try{localStorage.setItem('lvl',txt)}catch(e){}
    if(!quiet)toast('LEVEL LOADED: '+String(d.name||'UNTITLED').toUpperCase().slice(0,24));
    if(mode=='world'&&pu)dropPlayer();return true}
  catch(e){toast('NOT A VALID LEVEL FILE');return false}}
$('#lvf').addEventListener('change',e=>{const f=e.target.files[0];if(f&&debug)f.text().then(t=>importLevel(t));e.target.value=''});
$('#lvx').onclick=()=>{clearLevel();try{localStorage.removeItem('lvl')}catch(e){}toast('LEVEL CLEARED');if(mode=='world'&&pu)dropPlayer()};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f&&debug)f.text().then(t=>importLevel(t))});
/* ---- built-in level editor: level-editor.html runs in an overlay and sends levels straight here ---- */
const edw=$('#edwrap'),edf=$('#edf');let editorOpen=false,edReady=false,edTimer=0;
function openEditor(){
  if(!debug)return;
  if(!edf.getAttribute('src')){edf.src='level-editor.html';edTimer=setTimeout(()=>{if(!edReady)toast('EDITOR DID NOT LOAD')},6000)}
  edw.hidden=false;editorOpen=true;keys.clear();$('#toast').classList.remove('on');setTimeout(()=>{try{edf.contentWindow.focus()}catch(e){}},50)}
function closeEditor(){edw.hidden=true;editorOpen=false;keys.clear();try{window.focus()}catch(e){}}
$('#lve').onclick=openEditor;
addEventListener('message',e=>{
  if(!debug||e.source!==edf.contentWindow||!e.data||typeof e.data.type!='string')return;
  const m=e.data;
  if(m.type=='editor-ready')edReady=true;
  else if(m.type=='editor-close')closeEditor();
  else if(m.type=='level-upload'&&typeof m.json=='string'){closeEditor();if(importLevel(m.json,true,false))toast('UPLOADED TO PORTFOLIO')}
  else if(m.type=='level-test'&&typeof m.json=='string'){
    if(mode=='busy'){toast('WAIT A MOMENT, THEN TRY AGAIN');return}
    closeEditor();if(!importLevel(m.json,true,true))return;toast('TESTING LEVEL');
    if(mode=='grid'){hov(null);enter()}}});
