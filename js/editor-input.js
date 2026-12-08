/* ============================================================
   Pointer, wheel and keyboard handling
   - paint(c)
   - end()
   ============================================================ */
/* ---------- pointer / keys ---------- */
const cellAt=e=>{const r=cv.getBoundingClientRect();return[Math.floor((e.clientX-r.left-V.ox)/V.cs),Math.floor((e.clientY-r.top-V.oy)/V.cs)]};
function paint(c){
  const multi=['floor','block','crate','crate2','door','wire','button','source','erase'].includes(tool)&&!sim;
  const cells=drag.last?(multi?cellsBetween(drag.last,c):[]):[c];
  cells.forEach(([x,z])=>apply(x,z));drag.last=c;draw()}
cv.addEventListener('pointerdown',e=>{
  cv.setPointerCapture(e.pointerId);
  if(e.button==1||e.button==2||space||tool=='pan'){drag={m:'pan',px:e.clientX,py:e.clientY,ox:V.ox,oy:V.oy};cv.style.cursor='grabbing';return}
  if(e.button!=0)return;
  stackMode=e.altKey;
  if(!sim&&(tool=='floor'||(e.shiftKey&&(tool=='erase'||(ASSETS[tool]&&ASSETS[tool].defaults.w!==undefined))))){const c=cellAt(e);drag={m:'area',a:c,b:c,pre:JSON.stringify(S)};draw();return}
  if(tool=='zone'&&!sim){const c=cellAt(e);drag={m:'zone',a:c,b:c,pre:JSON.stringify(S)};draw();return}
  if(tool=='copy'&&!sim){const c=cellAt(e);drag={m:'copy',a:c,b:c};csel=null;draw();return}
  if(tool=='paste'&&!sim){const c=cellAt(e);doPaste(c[0],c[1]);drag={m:'none'};return}
  drag={m:'paint',last:null,pre:JSON.stringify(S),stroke:new Set()};paint(cellAt(e))});
cv.addEventListener('pointermove',e=>{
  hover=cellAt(e);stackMode=e.altKey;
  if(drag&&(drag.m=='zone'||drag.m=='copy'||drag.m=='area')){drag.b=hover;draw()}
  else if(drag&&drag.m=='pan'){V.ox=drag.ox+e.clientX-drag.px;V.oy=drag.oy+e.clientY-drag.py;draw()}
  else if(drag&&drag.m=='paint')paint(hover);
  else draw()});
function end(){
  if(drag&&drag.m=='area'){applyArea(drag);if(JSON.stringify(S)!==drag.pre){pushUndo(drag.pre);save();props()}drag=null;draw();return}
  if(drag&&drag.m=='copy'){const a=drag.a,b=drag.b;csel={x:Math.min(a[0],b[0]),z:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0])+1,d:Math.abs(a[1]-b[1])+1};copySel();drag=null;setTool('paste');return}
  if(drag&&drag.m=='zone'){const a=drag.a,b=drag.b;S.zones.push({name:'Puzzle '+(S.zones.length+1),x:Math.min(a[0],b[0]),z:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0])+1,d:Math.abs(a[1]-b[1])+1});
    pushUndo(drag.pre);zsel=S.zones.length-1;save();drag=null;props();draw();return}
  if(drag&&drag.m=='paint'&&JSON.stringify(S)!==drag.pre){pushUndo(drag.pre);save()}
  if(drag&&drag.m=='pan')cv.style.cursor=tool=='pan'?'grab':'crosshair';drag=null;draw()}
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
cv.addEventListener('pointerleave',()=>{hover=null;if(!drag)draw()});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,mz=e.clientY-r.top,
  n=Math.max(8,Math.min(90,V.cs*Math.exp(-e.deltaY*.0015))),k=n/V.cs;V.ox=mx-(mx-V.ox)*k;V.oy=mz-(mz-V.oy)*k;V.cs=n;draw()},{passive:false});
addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  const k=e.key.toLowerCase();
  if(k==' '){space=true;e.preventDefault();return}
  if(k=='r'&&!e.ctrlKey&&!e.metaKey){const t=(tool=='select'&&sel&&sel.rot!==undefined)?sel:(DEF[tool]&&DEF[tool].rot!==undefined?DEF[tool]:null);
    if(t){const b=JSON.stringify(S);t.rot=(t.rot+1)%4;if(t===sel){pushUndo(b);save()}props();draw()}return}
  if((e.ctrlKey||e.metaKey)&&k=='z'){e.preventDefault();undo();return}
  if((e.ctrlKey||e.metaKey)&&k=='c'){e.preventDefault();copySel();return}
  if((e.ctrlKey||e.metaKey)&&k=='v'){e.preventDefault();if(clip)setTool('paste');return}
  if(k=='escape'&&(tool=='paste'||tool=='copy')){csel=null;setTool('select');return}
  if((k=='delete'||k=='backspace')&&sel){const b=JSON.stringify(S);S.items.splice(S.items.indexOf(sel),1);sel=null;pushUndo(b);reindex();props();draw();save();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const t=[...TOOLS.map(t=>[t[0],t[2]]),...Object.entries(ASSETS).map(([id,a])=>[id,a.key])].find(t=>t[1]==k);
  if(t)setTool(t[0])});
addEventListener('keyup',e=>{if(e.key==' ')space=false});
addEventListener('resize',fit);
