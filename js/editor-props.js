/* ============================================================
   Property panel and zone properties
   - props()
   - zoneProps(box)
   ============================================================ */
/* ---------- property panel ---------- */
function props(){
  const box=$('#props');box.innerHTML='';
  const tgt=(tool=='select'&&sel)?sel:(ASSETS[tool]?DEF[tool]:null),a=tgt&&ASSETS[tgt.t||tool];
  $('#ptitle').textContent=sel&&tool=='select'?'SELECTED':'NEW ITEMS';
  const HT2={floor:'Floor area: drag a rectangle to dig it to the level chosen on the left (0 fills them back in). Nothing is placed, only the ground changes. This tool shows the Ground plane tab.',
    copy:'Copy area: drag a rectangle to copy everything inside it (items, stacks and pits). It switches to Paste straight away. Ctrl+C does the same for the last rectangle.',
    paste:'Paste: click to drop the copied area with its top-left corner on that cell. Click again for more copies. Esc stops. Ctrl+V gets you here.'};
  if(HT2[tool]){$('#ptitle').textContent=ASSETS[tool]?'':tool.toUpperCase();box.innerHTML='<p class="hint">'+HT2[tool]+'</p>'+(tool=='paste'&&!clip?'<p class="hint">Nothing copied yet: use the Copy area tool first.</p>':'');return}
  if(tool=='zone'){zoneProps(box);$('#ptitle').textContent='RESET AREAS';return}
  if(tool=='select'&&!sel){box.innerHTML='<p class="hint">Click an item to edit it (click again to pick what is underneath). Sizes can be changed on every element.</p>';return}
  if(!a){box.innerHTML='<p class="hint">Pick an element to set what new ones look like.</p>';return}
  const h=document.createElement('p');h.className='hint';h.textContent=a.label+(tgt.x!==undefined?' at '+tgt.x+', '+tgt.z:' (defaults)');box.appendChild(h);
  [...a.props,...(tgt.x!==undefined?[['st','Stack level (0 = ground)','int0']]:[])].forEach(([k,label,type,opts])=>{
    const w=document.createElement('label');w.className=type=='bool'?'c':'f';let el;
    if(type=='sel'){el=document.createElement('select');opts.forEach(o=>{const op=document.createElement('option');op.value=o;op.textContent=k=='face'?(o=='z'?'+Z (down)':'+X (right)'):k=='rot'?ROT[o]:o;el.appendChild(op)});el.value=String(tgt[k])}
    else if(type=='area'){el=document.createElement('textarea');el.value=tgt[k];el.maxLength=120}
    else if(type=='bool'){el=document.createElement('input');el.type='checkbox';el.checked=!!tgt[k]}
    else if(type=='int'){el=document.createElement('input');el.type='number';el.step=1;el.min=1;el.max=24;el.value=tgt[k]}
    else if(type=='int0'){el=document.createElement('input');el.type='number';el.step=1;el.min=0;el.max=8;el.value=tgt[k]||0}
    else{el=document.createElement('input');el.type='number';Object.assign(el,{step:opts.step,min:opts.min,max:opts.max});el.value=tgt[k]}
    const set=()=>{const before=JSON.stringify(S);
      if(type=='bool')tgt[k]=el.checked;
      else if(type=='int')tgt[k]=Math.max(1,Math.min(24,Math.round(+el.value)||1));
      else if(type=='int0')tgt[k]=Math.max(0,Math.min(8,Math.round(+el.value)||0));
      else if(type=='num'){if(el.value==='')return;tgt[k]=Math.max(opts.min,Math.min(opts.max,+el.value||opts.min))}
      else tgt[k]=k=='rot'?+el.value:el.value;
      if(tgt.x!==undefined&&JSON.stringify(S)!==before){pushUndo(before);reindex()}save();draw()};
    el.addEventListener(type=='area'||type=='num'||type=='int'||type=='int0'?'input':'change',set);
    const s=document.createElement('span');s.textContent=label;if(type=='bool')w.append(el,s);else w.append(s,el);
    box.appendChild(w)})}

function zoneProps(box){
  const h=document.createElement('p');h.className='hint';
  h.textContent='Drag a rectangle on the grid to mark a puzzle area. In the game, RESET PUZZLE (Q) puts back only the things whose starting cell is inside the area the player is standing in.';box.appendChild(h);
  S.zones.forEach((z,k)=>{const w=document.createElement('div');w.style.cssText='display:grid;grid-template-columns:1fr auto;gap:.3rem;margin:0 0 .5rem;align-items:center';
    const inp=document.createElement('input');inp.value=z.name;inp.maxLength=24;inp.setAttribute('aria-label','Area name');inp.style.cssText='background:var(--bg);color:var(--ink);border:2px solid '+(k==zsel?'#9be37a':'var(--line)')+';padding:.3rem .4rem;font:inherit;min-width:0';
    inp.onfocus=()=>{zsel=k;draw()};inp.oninput=()=>{z.name=inp.value;save();draw()};
    const del=document.createElement('button');del.textContent='Delete';del.onclick=()=>{const b=JSON.stringify(S);S.zones.splice(k,1);zsel=-1;pushUndo(b);save();props();draw()};
    const info=document.createElement('span');info.className='hint';info.style.margin='0';info.textContent=z.w+' x '+z.d+' cells at '+z.x+', '+z.z;
    w.append(inp,del,info);box.appendChild(w)});
  if(!S.zones.length){const e=document.createElement('p');e.className='hint';e.textContent='No areas yet. With none, RESET PUZZLE resets the whole level.';box.appendChild(e)}}
