/* ============================================================
   Keyboard, on-screen pad, mouse, zoom
   ============================================================ */
/* ---------- input ---------- */
const keys=new Set();
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(editorOpen)return;
  if(k=='e'&&!e.repeat&&(mode=='grid'||mode=='world')){if(mode=='world'&&useCp())return;if(debug)openEditor();return}
  if(k=='r'){if(!e.repeat){if(mode=='grid')enter();else if(mode=='world'&&pu){if(onHome())leave();else goHome()}}return}
  if(k=='q'){if(!e.repeat&&mode=='world')lvReset();return}
  /* zoom: + / - (also = and _ so no Shift is needed, and the numpad) */
  if(!e.ctrlKey&&!e.metaKey&&(k=='+'||k=='='||k=='-'||k=='_')){if(mode=='world'){e.preventDefault();zt=cl(zt*(k=='+'||k=='='?1.18:1/1.18),.45,2.6)}return}
  if(k==' '){e.preventDefault();if(!e.repeat){jumpReq=.15;jumpHeld=true}return}
  if(k.startsWith('arrow'))e.preventDefault();
  keys.add(k);
});
addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key==' ')jumpHeld=false});
addEventListener('blur',()=>{keys.clear();jumpHeld=false});
let zoom=1,zt=1,jumpReq=0,jumpHeld=false,mouse=null;
addEventListener('wheel',e=>{if(mode!='world')return;e.preventDefault();zt=cl(zt*Math.exp(-e.deltaY*.0015),.45,2.6)},{passive:false});
document.querySelectorAll('#pad .key').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();k==' '?(jumpReq=.15,jumpHeld=true):keys.add(k)});
  ['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>{keys.delete(k);if(k==' ')jumpHeld=false}));
});
$('#rstui').onclick=e=>{lvReset();e.currentTarget.blur()};$('#rk').onclick=()=>enter();$('#rk2').onclick=()=>enter();
