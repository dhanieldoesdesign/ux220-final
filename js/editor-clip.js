/* ============================================================
   Copy / paste selection
   - copySel()
   - doPaste()
   ============================================================ */
/* ---------- copy / paste ---------- */
function copySel(){if(!csel)return false;const r=csel,inR=(x,z)=>x>=r.x&&x<r.x+r.w&&z>=r.z&&z<r.z+r.d;
  clip={w:r.w,d:r.d,items:S.items.filter(i=>inR(i.x,i.z)).map(i=>({...JSON.parse(JSON.stringify(i)),x:i.x-r.x,z:i.z-r.z})),
    ground:Object.entries(S.ground).map(([k,n])=>{const [x,z]=k.split(',').map(Number);return[x,z,n]}).filter(g=>inR(g[0],g[1])).map(g=>[g[0]-r.x,g[1]-r.z,g[2]])};
  return true}
function doPaste(ax,az){if(!clip)return;const pre=JSON.stringify(S);let n=0;
  clip.ground.forEach(([dx,dz,d])=>{if(!reserved(ax+dx,az+dz))S.ground[ck(ax+dx,az+dz)]=d});
  clip.items.forEach(c=>{const it=JSON.parse(JSON.stringify(c));it.x=ax+c.x;it.z=az+c.z;
    if(cellsOf(it).some(([x,z])=>reserved(x,z)))return;
    const lay=ASSETS[it.t].layer;
    cellsOf(it).forEach(([x,z])=>(colM.get(ck(x,z))||[]).forEach(o=>{if((o.st||0)==(it.st||0)&&ASSETS[o.t].layer==lay){const k=S.items.indexOf(o);if(k>=0){S.items.splice(k,1);pressed.delete(o);if(sel===o)sel=null}}}));
    S.items.push(it);n++;reindex()});
  reindex();if(JSON.stringify(S)!==pre){pushUndo(pre);save()}draw()}
