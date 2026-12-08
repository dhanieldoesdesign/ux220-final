/* ============================================================
   Editing: place / erase / area tools / undo
   - apply(x,z)
   - placeItem()
   - applyArea()
   - undo()
   ============================================================ */
/* ---------- editing ---------- */
const pushUndo=b=>{undoS.push(b);if(undoS.length>60)undoS.shift()};
function undo(){const b=undoS.pop();if(!b)return;const d=JSON.parse(b);S={name:d.name,spawn:d.spawn,items:d.items,zones:d.zones||[],ground:d.ground||{}};sel=null;zsel=-1;$('#name').value=S.name;reindex();props();draw();save()}
function apply(x,z){
  const k=ck(x,z),col=colM.get(k)||[];
  if(tool=='zone')return;
  if(sim){const f=col.find(i=>i.t=='button');if(f){pressed.has(f)?pressed.delete(f):pressed.add(f)}return}
  if(tool=='pan')return;
  if(tool=='select'){const i=col.indexOf(sel);sel=col.length?col[(i+1)%col.length]:null;props();return}
  if(tool=='paste')return;
  if(reserved(x,z))return;
  if(tool=='floor'){if(LVD==0)delete S.ground[k];else S.ground[k]=LVD;return}
  if(tool=='erase'&&view=='ground'){delete S.ground[k];return}
  if(tool=='erase'){const o=col[0];
    if(o){S.items.splice(S.items.indexOf(o),1);if(sel===o)sel=null;pressed.delete(o);simSt.delete(o)}
    else if(S.spawn&&S.spawn[0]==x&&S.spawn[1]==z)S.spawn=null;
    else delete S.ground[k];
    reindex();return}
  if(tool=='spawn'){S.spawn=[x,z];return}
  if(!ASSETS[tool])return;
  placeItem(tool,x,z,DEF[tool],drag.stroke)}
function placeItem(t,x,z,def,stroke){
  const a=ASSETS[t],cells=cellsOf({x,z,w:def.w,d:def.d});
  if(cells.some(([cx,cz])=>reserved(cx,cz)||(stroke&&stroke.has(ck(cx,cz)))))return;   /* tiles a drag neatly, never over home */
  let st=0;if(stackMode){const so=cells.flatMap(([cx,cz])=>colM.get(ck(cx,cz))||[]).filter(o=>SOL.includes(o.t));if(so.length)st=Math.min(8,Math.max(...so.map(o=>o.st||0))+1)}
  const hit=new Set();
  cells.forEach(([cx,cz])=>(colM.get(ck(cx,cz))||[]).forEach(o=>{if((o.st||0)==st&&ASSETS[o.t].layer==a.layer)hit.add(o)}));
  hit.forEach(o=>{S.items.splice(S.items.indexOf(o),1);pressed.delete(o);simSt.delete(o);if(sel===o)sel=null});
  S.items.push({t,x,z,st,...JSON.parse(JSON.stringify(def)),w:def.w,d:def.d});
  if(LVD>0)cells.forEach(([cx,cz])=>{S.ground[ck(cx,cz)]=LVD});
  if(stroke)cells.forEach(([cx,cz])=>stroke.add(ck(cx,cz)));reindex()}
/* area tools: drag a rectangle (floor area always; items and erase while holding Shift) */
const areaRect=d=>({x:Math.min(d.a[0],d.b[0]),z:Math.min(d.a[1],d.b[1]),w:Math.abs(d.a[0]-d.b[0])+1,d:Math.abs(d.a[1]-d.b[1])+1});
function applyArea(d){const r=areaRect(d),cells=[];for(let i=0;i<r.w;i++)for(let j=0;j<r.d;j++)cells.push([r.x+i,r.z+j]);
  if(tool=='floor'){cells.forEach(([x,z])=>{if(reserved(x,z))return;if(LVD==0)delete S.ground[ck(x,z)];else S.ground[ck(x,z)]=LVD})}
  else if(tool=='erase'){
    if(view=='ground')cells.forEach(([x,z])=>delete S.ground[ck(x,z)]);
    else{const hit=new Set();cells.forEach(c=>(colM.get(ck(c[0],c[1]))||[]).forEach(o=>hit.add(o)));
      hit.forEach(o=>{S.items.splice(S.items.indexOf(o),1);if(sel===o)sel=null;pressed.delete(o);simSt.delete(o)});
      if(S.spawn&&cells.some(c=>c[0]==S.spawn[0]&&c[1]==S.spawn[1]))S.spawn=null;
      if(!hit.size)cells.forEach(([x,z])=>delete S.ground[ck(x,z)])}
    reindex()}
  else if(ASSETS[tool]){const def=JSON.parse(JSON.stringify(DEF[tool]));def.w=Math.min(24,r.w);def.d=Math.min(24,r.d);placeItem(tool,r.x,r.z,def,null)}}
function cellsBetween(a,b){const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])),r=[];
  for(let i=1;i<=n;i++)r.push([Math.round(a[0]+(b[0]-a[0])*i/n),Math.round(a[1]+(b[1]-a[1])*i/n)]);return n?r:[b]}
