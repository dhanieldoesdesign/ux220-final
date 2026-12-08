/* ============================================================
   Canvas drawing of the level, pits, zones, footprint warnings
   - draw() / drawNow()
   - foot() / footWarn()
   ============================================================ */
/* ---------- drawing ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');let dpr=1,VW=0,VH=0,first=true;
function fit(){const r=$('#stage').getBoundingClientRect();dpr=devicePixelRatio||1;VW=r.width;VH=r.height;cv.width=VW*dpr;cv.height=VH*dpr;cv.style.width=VW+'px';cv.style.height=VH+'px';
  if(first&&VW){first=false;V.ox=VW/2;V.oy=VH*.22}draw()}
function label(t,x,y,s,col){ctx.fillStyle=col||'#111';ctx.font='600 '+s+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y)}
let drawPend=0;
function draw(){if(drawPend)return;drawPend=1;requestAnimationFrame(()=>{drawPend=0;drawNow()})}
function drawNow(){
  const g=ctx,cs=V.cs;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,VW,VH);
  const LG=logic(),X=x=>V.ox+x*cs,Z=z=>V.oy+z*cs;
  const x0=Math.floor(-V.ox/cs),x1=Math.ceil((VW-V.ox)/cs),z0=Math.floor(-V.oy/cs),z1=Math.ceil((VH-V.oy)/cs);
  g.lineWidth=1;
  for(let x=x0;x<=x1;x++){g.strokeStyle=x==0?'#7a7a8d':(x%2?'#35353f':'#3d3d49');g.beginPath();g.moveTo(X(x)+.5,0);g.lineTo(X(x)+.5,VH);g.stroke()}
  for(let z=z0;z<=z1;z++){g.strokeStyle=z==0?'#7a7a8d':(z%2?'#35353f':'#3d3d49');g.beginPath();g.moveTo(0,Z(z)+.5);g.lineTo(VW,Z(z)+.5);g.stroke()}
  /* home: four 2x2 colour tiles (the 4x4 area) and the stairs below */
  [[-2,-2,'#e24646'],[0,-2,'#6edd62'],[-2,0,'#f8d557'],[0,0,'#4651e0']].forEach(([x,z,c])=>{g.fillStyle=c;g.globalAlpha=.55;g.fillRect(X(x),Z(z),cs*2,cs*2)});
  g.fillStyle='#e1e1e8';g.fillRect(X(-1),Z(2),cs*2,cs*2.4);g.globalAlpha=1;
  g.strokeStyle='#8a8a9c';g.setLineDash([5,4]);g.strokeRect(X(-2)+1,Z(-2)+1,cs*4-2,cs*7-2);g.setLineDash([]);
  if(cs>=14)label('HOME',X(0),Z(-2)-9,Math.max(9,cs*.4),'#a3a2b3');
  /* pits (ground cells dug out): only what's on screen, one filled path per depth and one outline path in total */
  {const gnd=S.ground,vis=[];
    for(const k in gnd){const c=k.indexOf(','),gx=+k.slice(0,c),gz=+k.slice(c+1);if(gx<x0-1||gx>x1||gz<z0-1||gz>z1)continue;vis.push([gx,gz,gnd[k]])}
    if(vis.length){const gv=view=='ground';
      for(let n=1;n<=4;n++){g.beginPath();let any=false;vis.forEach(([gx,gz,d])=>{if(d==n){g.rect(X(gx),Z(gz),cs,cs);any=true}});
        if(any){g.fillStyle=gv?'rgba(86,232,255,'+(.1+.07*n).toFixed(2)+')':'rgba(0,0,0,'+(.16+.08*n).toFixed(2)+')';g.fill()}}
      g.beginPath();vis.forEach(([gx,gz,d])=>{const a=X(gx),b=Z(gz);
        if((gnd[ck(gx+1,gz)]||0)!=d){g.moveTo(a+cs,b);g.lineTo(a+cs,b+cs)}if((gnd[ck(gx-1,gz)]||0)!=d){g.moveTo(a,b);g.lineTo(a,b+cs)}
        if((gnd[ck(gx,gz+1)]||0)!=d){g.moveTo(a,b+cs);g.lineTo(a+cs,b+cs)}if((gnd[ck(gx,gz-1)]||0)!=d){g.moveTo(a,b);g.lineTo(a+cs,b)}});
      g.strokeStyle=gv?'rgba(86,232,255,.7)':'rgba(255,255,255,.22)';g.lineWidth=gv?2:1;g.stroke();
      /* depth numbers: every cell when there are few, otherwise one per 4x4 block */
      if(cs>=14){const sparse=vis.length>80;vis.forEach(([gx,gz,d])=>{if(sparse&&(((gx%4)+4)%4||((gz%4)+4)%4))return;
        label('-'+d,X(gx)+cs/2,Z(gz)+cs/2,gv?cs*.42:cs*.26,gv?'#b8f4ff':'rgba(255,255,255,.45)')})}}}
  if(view=='ground')g.globalAlpha=.3;
  /* everything else, lowest stack level first (floor-level things under objects of the same level) */
  const val=i=>{const c=LG.by.get(i);if(!c)return false;if(isGate(c))return !!c.out;const n=LG.L.nid.get(c);return !!(n&&n.val)};
  const order=S.items.slice().sort((a,b)=>(a.st||0)-(b.st||0)||(ASSETS[a.t].layer=='obj')-(ASSETS[b.t].layer=='obj'));
  order.forEach(i=>{
    const A=ASSETS[i.t],x=X(i.x),y=Z(i.z),w=fw(i)*cs,d=fd(i)*cs,p=Math.max(1,cs*.05),cx=x+w/2,cy=y+d/2,m=Math.min(w,d),st=i.st||0;
    if(st>0){g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x+p+2+st,y+p+2+st,w-p*2,d-p*2)}
    if(A.layer=='floor'){
      const on=val(i);
      g.fillStyle='#23232c';g.fillRect(x+1,y+1,w-1,d-1);
      if(i.t=='wire'){g.strokeStyle=g.fillStyle=on?'#56e8ff':'#5b6275';g.lineWidth=Math.max(2,cs*i.th);const th=cs*i.th;
        FACE.forEach(([dx,dz])=>{const col=colM.get(ck(i.x+dx,i.z+dz))||[],o=col.find(q=>q!==i&&ASSETS[q.t].layer=='floor'),c=col.find(q=>CONS.includes(q.t));let len=0;
          if(o)len=.5;else if(c)len=fw(c)*fd(c)==1?1:.5;
          if(len){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+dx*cs*len,cy+dz*cs*len);g.stroke()}});
        g.fillRect(cx-th/2,cy-th/2,th,th)}
      else if(i.t=='button'){g.fillStyle='#2e3342';g.fillRect(x+w*.04,y+d*.04,w*.92,d*.92);g.fillStyle=pressed.has(i)?'#5df0ff':'#ff9d3c';
        g.fillRect(x+w*.16,y+d*.16,w*.68,d*.68);if(i.latch&&cs>=14)label('L',cx,cy,Math.min(w,d)*.3)}
      else if(i.t=='source'){g.fillStyle='#2e3342';g.fillRect(x+w*.06,y+d*.06,w*.88,d*.88);g.fillStyle='#56e8ff';g.fillRect(x+w*.28,y+d*.28,w*.44,d*.44);
        if(cs>=14){g.fillStyle='#071118';g.beginPath();g.moveTo(cx+m*.05,cy-m*.17);g.lineTo(cx-m*.09,cy+m*.02);g.lineTo(cx,cy+m*.02);g.lineTo(cx-m*.05,cy+m*.17);g.lineTo(cx+m*.09,cy-m*.02);g.lineTo(cx,cy-m*.02);g.fill()}}
      else{ /* logic gate: tile, name, and an arrow on the output side */
        g.fillStyle=on?'#0d4a58':'#2b3040';g.fillRect(x+w*.06,y+d*.06,w*.88,d*.88);g.strokeStyle=on?'#56e8ff':'#6a7088';g.lineWidth=2;g.strokeRect(x+w*.06,y+d*.06,w*.88,d*.88);
        if(cs>=14)label(GL[i.t],cx,cy,Math.min(m*.27,m*3.2/GL[i.t].length*.27+2),on?'#c9faff':'#aab1c4');
        const [dx,dz]=DIRS[((i.rot|0)%4+4)%4],tx=cx+dx*m*.46,tz=cy+dz*m*.46;g.fillStyle=on?'#56e8ff':'#ff9d3c';g.beginPath();
        g.moveTo(tx,tz);g.lineTo(tx-dx*m*.2+dz*m*.14,tz-dz*m*.2+dx*m*.14);g.lineTo(tx-dx*m*.2-dz*m*.14,tz-dz*m*.2-dx*m*.14);g.fill()}}
    else{
      const pw=CONS.includes(i.t)&&LG.by.get(i)?powered(LG.L.srcOf(LG.by.get(i))):false,open=pw;
      if(i.t=='block'){g.fillStyle=BC[i.c]||BC.white;g.fillRect(x+p,y+p,w-p*2,d-p*2);g.fillStyle='rgba(0,0,0,'+(.4*(1-Math.min(i.h,4)/4)).toFixed(2)+')';g.fillRect(x+p,y+p,w-p*2,d-p*2)}
      else if(i.t=='crate'||i.t=='crate2'){g.fillStyle=i.t=='crate2'?'#c9702a':'#e8913a';g.fillRect(x+p,y+p,w-p*2,d-p*2);g.strokeStyle='#8f4d12';g.lineWidth=2;g.strokeRect(x+p+1,y+p+1,w-p*2-2,d-p*2-2);
        g.strokeStyle=g.fillStyle='#fff1d2';g.lineWidth=Math.max(1.5,m*.09);const L=m*.3,H=m*.13;
        const axes=i.t=='crate2'?[[1,0],[0,1]]:[i.axis=='z'?[0,1]:[1,0]];
        axes.forEach(ax=>{g.beginPath();g.moveTo(cx-ax[0]*L,cy-ax[1]*L);g.lineTo(cx+ax[0]*L,cy+ax[1]*L);g.stroke();
          [-1,1].forEach(s=>{g.beginPath();g.moveTo(cx+s*ax[0]*(L+H),cy+s*ax[1]*(L+H));g.lineTo(cx+s*ax[0]*L+ax[1]*H,cy+s*ax[1]*L+ax[0]*H);g.lineTo(cx+s*ax[0]*L-ax[1]*H,cy+s*ax[1]*L-ax[0]*H);g.fill()})})}
      else if(i.t=='door'){g.save();g.globalAlpha=open?.35:1;g.fillStyle='#8d6bf0';g.fillRect(x+p,y+p,w-p*2,d-p*2);g.beginPath();g.rect(x+p,y+p,w-p*2,d-p*2);g.clip();
        g.strokeStyle='#5e43c4';g.lineWidth=Math.max(2,cs*.2);for(let k=-d;k<w+d;k+=cs*.6){g.beginPath();g.moveTo(x+k,y+d);g.lineTo(x+k+d,y);g.stroke()}g.restore()}
      else if(i.t=='checkpoint'){g.fillStyle='#232b3d';g.beginPath();g.arc(cx,cy,m*.42,0,7);g.fill();g.fillStyle='#7dff9b';g.beginPath();g.moveTo(cx,cy-m*.28);g.lineTo(cx+m*.2,cy);g.lineTo(cx,cy+m*.28);g.lineTo(cx-m*.2,cy);g.fill()}
      else if(i.t=='lamp'){g.fillStyle='#10202b';g.beginPath();g.arc(cx,cy,m*.42,0,7);g.fill();g.fillStyle=pw?'#ffd866':'#4a4f5e';g.beginPath();g.arc(cx,cy,m*.26,0,7);g.fill();
        if(pw){g.strokeStyle='rgba(255,216,102,.5)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,m*.4,0,7);g.stroke()}}
      else{g.fillStyle='#10202b';g.beginPath();g.arc(cx,cy,m*.42,0,7);g.fill();g.strokeStyle=i.auto||open?'#7ff3ff':'#2f8a9c';g.lineWidth=Math.max(2,m*.08);g.stroke();
        g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+(i.face=='x'?1:0)*m*.42,cy+(i.face=='z'?1:0)*m*.42);g.stroke();if(m>=14)label('T',cx,cy,m*.34,'#7ff3ff')}
      if(SOL.includes(i.t)&&m>=14)label(String(+i.h),x+w-p-m*.2,y+p+m*.17,Math.max(8,m*.22),i.t=='block'&&i.c!='white'&&i.c!='yellow'&&i.c!='terrain'?'#fff':'#111')}
    if(st>0&&cs>=14){g.fillStyle='#071118';g.fillRect(x+p,y+d-p-m*.3,m*.5,m*.3);label('+'+st,x+p+m*.25,y+d-p-m*.15,Math.max(8,m*.22),'#56e8ff')}});
  g.globalAlpha=1;
  /* reset areas */
  S.zones.forEach((z,k)=>{const x=X(z.x),y=Z(z.z),w=z.w*cs,d=z.d*cs,on=tool=='zone'&&k==zsel;
    g.fillStyle=on?'rgba(155,227,122,.2)':'rgba(155,227,122,.09)';g.fillRect(x,y,w,d);g.strokeStyle=on?'#c6ffa8':'#9be37a';g.lineWidth=2;g.setLineDash([7,4]);g.strokeRect(x+1,y+1,w-2,d-2);g.setLineDash([]);
    g.font='600 11px system-ui,sans-serif';g.textAlign='left';g.textBaseline='top';g.fillStyle='#9be37a';g.fillText(z.name,x+5,y+4)});
  if(drag&&drag.m=='zone'){const a=drag.a,b=drag.b,x=Math.min(a[0],b[0]),z=Math.min(a[1],b[1]),w=Math.abs(a[0]-b[0])+1,d=Math.abs(a[1]-b[1])+1;
    g.fillStyle='rgba(155,227,122,.25)';g.fillRect(X(x),Z(z),w*cs,d*cs);g.strokeStyle='#c6ffa8';g.lineWidth=2;g.strokeRect(X(x)+1,Z(z)+1,w*cs-2,d*cs-2)}
  if(drag&&drag.m=='area'){const r=areaRect(drag),col=tool=='erase'?'#ff6b6b':tool=='floor'?'#a08560':(ASSETS[tool]?ASSETS[tool].color:'#fff');
    g.globalAlpha=.4;g.fillStyle=col;g.fillRect(X(r.x),Z(r.z),r.w*cs,r.d*cs);g.globalAlpha=1;g.strokeStyle=col;g.lineWidth=2;g.strokeRect(X(r.x)+1,Z(r.z)+1,r.w*cs-2,r.d*cs-2);
    if(cs>=14)label(r.w+' x '+r.d,X(r.x)+r.w*cs/2,Z(r.z)+r.d*cs/2,Math.max(10,cs*.4),'#fff')}
  if(csel||(drag&&drag.m=='copy')){const r=drag&&drag.m=='copy'?{x:Math.min(drag.a[0],drag.b[0]),z:Math.min(drag.a[1],drag.b[1]),w:Math.abs(drag.a[0]-drag.b[0])+1,d:Math.abs(drag.a[1]-drag.b[1])+1}:csel;
    g.fillStyle='rgba(245,197,66,.14)';g.fillRect(X(r.x),Z(r.z),r.w*cs,r.d*cs);g.strokeStyle='#f5c542';g.lineWidth=2;g.setLineDash([6,4]);g.strokeRect(X(r.x)+1,Z(r.z)+1,r.w*cs-2,r.d*cs-2);g.setLineDash([])}
  if(tool=='paste'&&clip&&hover){g.globalAlpha=.55;clip.ground.forEach(([dx,dz,n])=>{g.fillStyle='rgba(86,232,255,.35)';g.fillRect(X(hover[0]+dx),Z(hover[1]+dz),cs,cs)});
    clip.items.forEach(c=>{g.fillStyle=ASSETS[c.t].color;g.fillRect(X(hover[0]+c.x)+2,Z(hover[1]+c.z)+2,fw(c)*cs-4,fd(c)*cs-4)});
    g.globalAlpha=1;g.strokeStyle='#f5c542';g.lineWidth=2;g.setLineDash([6,4]);g.strokeRect(X(hover[0])+1,Z(hover[1])+1,clip.w*cs-2,clip.d*cs-2);g.setLineDash([])}
  if(S.spawn){const x=X(S.spawn[0]),y=Z(S.spawn[1]);g.fillStyle='#ff8fb8';g.fillRect(x+cs*.1,y+cs*.1,cs*.8,cs*.8);if(cs>=14)label('P',x+cs/2,y+cs/2,cs*.5)}
  /* hover ghost (full footprint) + selection */
  if(hover&&!drag){const a=ASSETS[tool],def=a?DEF[tool]:null,w=def?(def.w||1):1,d=def?(def.d||1):1,
      col=a?a.color:tool=='spawn'?'#ff8fb8':tool=='erase'?'#ff6b6b':'#ffffff',bad=a&&cellsOf({x:hover[0],z:hover[1],w,d}).some(([cx,cz])=>reserved(cx,cz));
    g.globalAlpha=bad?.15:.35;g.fillStyle=bad?'#ff6b6b':col;g.fillRect(X(hover[0]),Z(hover[1]),cs*w,cs*d);g.globalAlpha=1}
  if(sel&&tool=='select'){g.strokeStyle='#56e8ff';g.lineWidth=2;g.setLineDash([5,3]);g.strokeRect(X(sel.x)+1,Z(sel.z)+1,fw(sel)*cs-2,fd(sel)*cs-2);g.setLineDash([])}
  foot(LG)}
function foot(LG){
  if(!LG.warn)LG.warn=footWarn(LG);
  const w=LG.warn,f=$('#foot'),sig=(hover?hover[0]+','+hover[1]:'')+'|'+S.items.length+'|'+w.join('|');
  if(f.dataset.sig===sig)return;f.dataset.sig=sig;f.innerHTML='';
  const a=document.createElement('span');a.textContent=(hover?'Cell '+hover[0]+', '+hover[1]+'   ':'')+S.items.length+' items';f.appendChild(a);
  w.forEach(t=>{const s2=document.createElement('span');s2.className='w';s2.textContent=t;f.appendChild(s2)})}
function footWarn(LG){
  const {L,by}=LG,w=[],used=new Set(),nm=i=>ASSETS[i.t].label+' at '+i.x+', '+i.z;
  S.items.forEach(i=>{if(!CONS.includes(i.t))return;const s2=L.srcOf(by.get(i));s2.nets.forEach(n=>used.add(n));
    if(i.t=='holo'&&i.auto)return;
    if(!s2.nets.length&&!s2.gates.length)w.push(nm(i)+' has nothing wired to it');
    else if(!s2.gates.length&&!s2.nets.some(n=>n.buttons.length||n.src||n.drv.length))w.push(nm(i)+' is wired to something with no power source')});
  L.gates.forEach(g=>g.ins.forEach(x=>{if(x.net)used.add(x.net)}));
  L.nets.forEach(n=>{if(n.buttons.length&&!used.has(n))w.push('Button at '+n.buttons[0].x+', '+n.buttons[0].z+' is not wired to anything')});
  L.gates.forEach(g=>{if(!g.ins.length)w.push(GL[g.t]+' gate at '+g.x+', '+g.z+' has no input')});
  if(!S.spawn)w.push('No spawn set: the player drops onto the home cubes');
  return w}
