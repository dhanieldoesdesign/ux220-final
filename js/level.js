/* ============================================================
   Level building and simulation: items, doors, holos, gates, gravity, stacking, pushing, reset
   - makeSolid()  item factory (swap for custom models)
   - buildLevel(d)  level JSON to scene
   - supOf(r)  what a thing rests on
   - pushCrate()  push up to 3 crates in a row
   - lvUpdate(dt)  buttons, logic, doors, gravity
   - lvReset() / resetLevel()  reset puzzle areas
   - lvDraw()  write simulation to meshes
   ============================================================ */
const SOLIDS=['block','crate','crate2','door'],isFloor=i=>isCond(i)||isGate(i),GL={and:'AND',or:'OR',not:'NOT',xor:'XOR',timer:'TIME',toggle:'TGL'};
function crateTop(axis){const c=mkc(128,128),g=c.getContext('2d');g.fillStyle='#e8913a';g.fillRect(0,0,128,128);
  g.strokeStyle='#b4631d';g.lineWidth=8;g.strokeRect(4,4,120,120);g.fillStyle='#fff1d2';g.translate(64,64);
  const arrow=()=>{g.fillRect(-34,-6,68,12);g.beginPath();g.moveTo(-52,0);g.lineTo(-30,-19);g.lineTo(-30,19);g.fill();
    g.beginPath();g.moveTo(52,0);g.lineTo(30,-19);g.lineTo(30,19);g.fill()};
  if(axis!='z')arrow();if(axis!='x'){g.rotate(Math.PI/2);arrow()}
  const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;return t}
function makeSolid(kind,it){
  if(kind=='crate'||kind=='crate2'){const s=new THREE.MeshLambertMaterial({color:kind=='crate2'?0xc9702a:0xd9822f});
    return new THREE.Mesh(bg,[s,s,new THREE.MeshLambertMaterial({map:crateTop(kind=='crate2'?'xz':it.axis=='z'?'z':'x')}),s,s,s])}
  return new THREE.Mesh(bg,new THREE.MeshLambertMaterial({color:kind=='door'?0x8d6bf0:lvcol(it.c)}))}
function paintHolo(h){
  const g=h.cv.getContext('2d'),w=512,hh=256,gr=g.createLinearGradient(0,0,0,hh);
  g.clearRect(0,0,w,hh);gr.addColorStop(0,'rgba(24,120,255,.66)');gr.addColorStop(1,'rgba(10,48,170,.5)');
  g.fillStyle=gr;g.fillRect(0,0,w,hh);g.strokeStyle='rgba(130,225,255,.16)';g.lineWidth=1;
  for(let x=0;x<=w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,hh);g.stroke()}
  for(let y=0;y<=hh;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  g.fillStyle='rgba(0,20,70,.22)';for(let y=0;y<hh;y+=4)g.fillRect(0,y,w,2);
  g.strokeStyle='#7fe9ff';g.lineWidth=3;g.strokeRect(5,5,w-10,hh-10);g.lineWidth=7;
  [[5,5,1,1],[w-5,5,-1,1],[5,hh-5,1,-1],[w-5,hh-5,-1,-1]].forEach(([x,y,a,b])=>{g.beginPath();g.moveTo(x+a*34,y);g.lineTo(x,y);g.lineTo(x,y+b*34);g.stroke()});
  g.fillStyle='#eafcff';g.shadowColor='#4fd8ff';g.shadowBlur=10;g.textBaseline='top';g.font='18px "Press Start 2P",monospace';
  const words=String(h.text||'').toUpperCase().split(/\s+/),lines=[];let cur='';
  words.forEach(wd=>{const t=cur?cur+' '+wd:wd;if(g.measureText(t).width>w-70&&cur){lines.push(cur);cur=wd}else cur=t});if(cur)lines.push(cur);
  lines.slice(0,6).forEach((l,i)=>g.fillText(l,34,34+i*31));
  h.tex.needsUpdate=true}
function paintGate(g){const c=g.cv.getContext('2d'),on=!!g.out;g.shown=on;c.clearRect(0,0,96,96);
  c.fillStyle=on?'#0d4a58':'#2b3040';c.fillRect(0,0,96,96);c.strokeStyle=on?'#56e8ff':'#5b6275';c.lineWidth=6;c.strokeRect(5,5,86,86);
  c.fillStyle=on?'#c9faff':'#aab1c4';c.textAlign='center';c.textBaseline='middle';c.font='bold 17px "Press Start 2P",monospace';c.fillText(GL[g.t],48,60);
  c.beginPath();c.moveTo(48,10);c.lineTo(63,32);c.lineTo(33,32);c.closePath();c.fill();g.tex.needsUpdate=true}
function clearLevel(){if(!LVL)return;[...LVL.solids,...LVL.rim].forEach(b=>{const i=SC.indexOf(b);if(i>=0)SC.splice(i,1)});lvGroup.clear();xg.clear();xReset();floor.visible=true;checkpoint=null;LVL=null}
const ovl=(a,b)=>a.x0<b.x1-1e-4&&a.x1>b.x0+1e-4&&a.z0<b.z1-1e-4&&a.z1>b.z0+1e-4;
/* what a thing rests on: the highest solid whose base is below it (or level with it and "earlier" in the stack) under its footprint */
function supOf(r){let s=floorH(r);
  for(const o of SC){if(o===r||!ovl(o,r))continue;
   if(!r.sol&&o.crate)continue;
    const dy=o.y0-r.y0,under=dy<-.005||(Math.abs(dy)<=.005&&((o.st??-1)<r.st||(o.door&&r.sol&&!r.door)));
    if(under)s=Math.max(s,o.y0+o.h)}
  return s}
function buildLevel(d){
  clearLevel();
  const u=CELL,L={holes:new Map(),rim:[],chunks:[],gm:null,em:[],solids:[],recs:[],buttons:[],holos:[],lamps:[],doors:[],gates:[],cps:[],zones:[],spawn:Array.isArray(d.spawn)&&d.spawn.length==2?[Math.round(d.spawn[0]),Math.round(d.spawn[1])]:null},
    n1=(v,a,b,def)=>Math.max(a,Math.min(b,Number.isFinite(+v)&&v!==null&&v!==''?+v:def)),
    TYPES=[...SOLIDS,'holo','lamp','checkpoint','wire','button','source',...GATES],
    items=d.items.filter(i=>i&&TYPES.includes(i.t)).map(i=>{const o=Object.assign({},i,{x:Math.round(+i.x||0),z:Math.round(+i.z||0)});
      const one=i.t=='wire'||i.t=='source'||i.t=='lamp'||i.t=='checkpoint'||GATES.includes(i.t);
      o.w=one?1:Math.round(n1(i.w,1,24,1));o.d=one?1:Math.round(n1(i.d,1,24,1));o.h=n1(i.h,.1,8,.5);o.s=n1(i.s,.2,4,.6);o.th=n1(i.th,.1,1,.3);
      o.st=Math.round(n1(i.st,0,8,0));o.rot=((Math.round(+i.rot||0)%4)+4)%4;o.dur=n1(i.dur,.2,60,3);return o}),
    fg=new THREE.Group(),sg2=new THREE.Group(),key=(x,z)=>x+','+z,flc=new Map(),coc=new Map();
  L.fg=fg;lvGroup.add(fg,sg2);
  (Array.isArray(d.zones)?d.zones:[]).forEach((z,k)=>{if(!z)return;const o={name:String(z.name||'AREA '+(k+1)).slice(0,24),x:Math.round(+z.x||0),z:Math.round(+z.z||0),w:Math.max(1,Math.round(+z.w||1)),d:Math.max(1,Math.round(+z.d||1))};L.zones.push(o)});
  (Array.isArray(d.ground)?d.ground:[]).forEach(g=>{if(!Array.isArray(g))return;const x=Math.round(+g[0]),z=Math.round(+g[1]),dp=Math.max(1,Math.min(4,Math.round(+g[2]||1)));
    if(Number.isFinite(x)&&Number.isFinite(z)&&!resv(x,z))L.holes.set(x+','+z,dp)});
  items.forEach(i=>{
    if(isFloor(i))lcells(i).forEach(([x,z])=>{const k=key(x,z);if(!flc.has(k))flc.set(k,[]);flc.get(k).push(i)});
    else if(!SOLIDS.includes(i.t))lcells(i).forEach(([x,z])=>coc.set(key(x,z),i))});
  const LG=buildLogic(items,flc);L.lg=LG;
  const home=(r,i)=>{r.hc=[i.x+i.w/2,i.z+i.d/2];r.st=i.st;r.vy=0;r.sq=0;r.sqv=0;r.t=i.t;r.y0=i.st>0?99:0;L.recs.push(r)};
  /* solids: blocks, crates, doors */
  items.forEach(i=>{if(!SOLIDS.includes(i.t))return;
    const b={x0:i.x*u,x1:(i.x+i.w)*u,z0:i.z*u,z1:(i.z+i.d)*u,h:i.h,hmax:i.h,c:i.t=='door'?0x8d6bf0:i.t=='block'?lvcol(i.c):0xd9822f,m:makeSolid(i.t,i),sol:1};
    b.hx=b.x0;b.hz=b.z0;home(b,i);
    if(i.t=='block'&&i.c=='terrain'){const em=new THREE.LineBasicMaterial({color:lvEdge()});L.em.push(em);b.m.add(new THREE.LineSegments(new THREE.EdgesGeometry(bg),em))}
    b.m.castShadow=b.m.receiveShadow=true;sg2.add(b.m);
    if(i.t=='crate'||i.t=='crate2'){b.crate=true;b.axis=i.t=='crate2'?'xz':(i.axis=='z'?'z':'x')}
    if(i.t=='door'){b.door=1;i.b=b;L.doors.push(i)}
    SC.push(b);L.solids.push(b)});
  /* floor-level things: wire strips, button plates, power sources, logic gates, holograms, lamps (every one is a record that obeys gravity) */
  items.forEach(f=>{if(SOLIDS.includes(f.t))return;
    f.x0=f.x*u;f.x1=(f.x+f.w)*u;f.z0=f.z*u;f.z1=(f.z+f.d)*u;f.sol=0;home(f,f);
    const g=new THREE.Group(),ig=new THREE.Group();g.position.set((f.x+f.w/2)*u,0,(f.z+f.d/2)*u);ig.position.y=.012;g.add(ig);fg.add(g);f.g=g;
    if(f.t=='wire'){
      const n=LG.nid.get(f);if(!n.mat)n.mat=new THREE.MeshBasicMaterial({color:0x5b6275});
      const seg=(sx,sz,px,pz)=>{const m=new THREE.Mesh(flatG,n.mat);m.scale.set(sx*u,1,sz*u);m.position.set(px*u,0,pz*u);ig.add(m)};
      seg(f.th,f.th,0,0);
      FACE.forEach(([dx,dz])=>{const q=key(f.x+dx,f.z+dz),o=(flc.get(q)||[])[0],c=coc.get(q);let len=0;
        if(o&&o!==f)len=.5;else if(c)len=c.w*c.d==1?1:.5;
        if(len)seg(dx?len:f.th,dz?len:f.th,dx*len/2,dz*len/2)})}
    else if(f.t=='button'){
      const base=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({color:0x2e3342})),pad=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({color:0xff9d3c}));
      base.scale.set(f.w*u*.94,.05,f.d*u*.94);pad.scale.set(f.w*u*.68,.1,f.d*u*.68);pad.position.y=.05;base.receiveShadow=pad.castShadow=true;ig.add(base,pad);
      f.pad=pad;f.padM=pad.material;f.on=false;f.pk=0;L.buttons.push(f)}
    else if(f.t=='source'){
      const base=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({color:0x2e3342})),core=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0x56e8ff}));
      base.scale.set(u*.9,.06,u*.9);core.scale.set(u*.42,.09,u*.42);core.position.y=.06;base.receiveShadow=true;ig.add(base,core)}
    else if(isGate(f)){
      f.cv=mkc(96,96);f.tex=new THREE.CanvasTexture(f.cv);paintGate(f);
      const base=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({color:0x232733})),top=new THREE.Mesh(flatG,new THREE.MeshBasicMaterial({map:f.tex}));
      base.scale.set(u*.9,.04,u*.9);top.scale.set(u*.84,1,u*.84);top.position.y=.042;top.rotation.y=-(f.rot+1)*Math.PI/2;base.receiveShadow=true;ig.add(base,top);L.gates.push(f)}
    else if(f.t=='holo'){
      const r=Math.min(f.w,f.d)*u*.42,
        ped=new THREE.Mesh(new THREE.CylinderGeometry(r*.9,r,.1,18),new THREE.MeshLambertMaterial({color:0x1d2436})),
        ring=new THREE.Mesh(new THREE.RingGeometry(r*.55,r*.8,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x2c5a6b}));
      ped.position.y=.05;ring.position.y=.098;ped.castShadow=ped.receiveShadow=true;ig.add(ped,ring);
      f.cv=mkc(512,256);f.tex=new THREE.CanvasTexture(f.cv);f.text=f.text||'';paintHolo(f);
      f.pm=new THREE.MeshBasicMaterial({map:f.tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:0});
      f.panel=new THREE.Mesh(new THREE.PlaneGeometry(2.2*f.s,1.1*f.s).translate(0,.55*f.s,0),f.pm);
      f.panel.position.y=.3;f.panel.rotation.y=f.face=='x'?Math.PI/2:0;f.panel.visible=false;ig.add(f.panel);
      f.ring=ring;f.k=0;L.holos.push(f)}
    else if(f.t=='checkpoint'){
      const r=u*.4,ped=new THREE.Mesh(new THREE.CylinderGeometry(r*.8,r,.22,20),new THREE.MeshLambertMaterial({color:0x232b3d})),
        top=new THREE.Mesh(new THREE.CylinderGeometry(r*.62,r*.62,.03,20),new THREE.MeshBasicMaterial({color:0x3a4358})),
        orb=new THREE.Mesh(new THREE.OctahedronGeometry(r*.38),new THREE.MeshBasicMaterial({color:0x3a4358}));
      f.hm=new THREE.MeshBasicMaterial({color:0x7dff9b,transparent:true,opacity:0,depthWrite:false});
      const halo=new THREE.Mesh(new THREE.RingGeometry(r*.7,r*1.5,28).rotateX(-Math.PI/2),f.hm);
      ped.position.y=.11;top.position.y=.235;orb.position.y=.42;halo.position.y=.006;ped.castShadow=ped.receiveShadow=true;
      ig.add(ped,top,orb,halo);f.top=top;f.orb=orb;f.k=0;f.on=false;L.cps.push(f)}
    else if(f.t=='lamp'){
      const r=u*.3,post=new THREE.Mesh(new THREE.CylinderGeometry(r*.35,r*.5,.16,12),new THREE.MeshLambertMaterial({color:0x2e3342}));
      f.bm=new THREE.MeshLambertMaterial({color:0x4a4f5e});const bulb=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),f.bm);
      post.position.y=.08;bulb.position.y=.16+r*.8;post.castShadow=bulb.castShadow=true;
      f.hm=new THREE.MeshBasicMaterial({color:0xffd866,transparent:true,opacity:0,depthWrite:false});
      const halo=new THREE.Mesh(new THREE.CircleGeometry(u*1.5,28).rotateX(-Math.PI/2),f.hm);halo.position.y=.004;ig.add(post,bulb,halo);f.k=0;L.lamps.push(f)}});
  L.doors.forEach(i=>i.src=LG.srcOf(i));L.holos.forEach(i=>i.src=LG.srcOf(i));L.lamps.forEach(i=>i.src=LG.srcOf(i));
  /* settle everything instantly onto what it is stacked on */
  LVL=L;buildGround(L,items,fg);floor.visible=!L.holes.size;
  [...L.recs].sort((a,b)=>a.st-b.st).forEach(r=>{r.y0=r.st>0?supOf(r):floorH(r);r.iy=r.y0;r.top0=r.y0});
  document.fonts.load('18px "Press Start 2P"').then(()=>{if(LVL===L){L.holos.forEach(paintHolo);L.gates.forEach(paintGate)}});
}
function resetRec(r){
  if(r.sol){const w=r.x1-r.x0,dd=r.z1-r.z0;r.x0=r.hx;r.x1=r.hx+w;r.z0=r.hz;r.z1=r.hz+dd;if(r.door)r.h=r.hmax}
  r.y0=r.iy;r.vy=0;r.top0=r.iy;r.sq=r.sqv=0;
  if(r.t=='button'){r.on=false;r.pk=0}
  if(isGate(r)){r.out=false;r.hold=0;r.tg=false;r.pin=false}
  if(r.t=='holo'||r.t=='lamp')r.k=0}
function resetLevel(){if(LVL)LVL.recs.forEach(resetRec)}
/* RESET PUZZLE: only the area(s) the player stands in (or the whole level when the level has no areas) */
function lvReset(){const L=LVL;if(!L){toast('NO LEVEL LOADED');return}
  let sel=L.recs,msg='PUZZLE RESET';
  if(L.zones.length){
    const px=pu?pu.x/CELL:0,pz=pu?pu.z/CELL:0,zs=L.zones.filter(z=>px>=z.x&&px<z.x+z.w&&pz>=z.z&&pz<z.z+z.d);
    if(!zs.length){toast('STAND INSIDE A PUZZLE AREA TO RESET IT');return}
    sel=L.recs.filter(r=>zs.some(z=>r.hc[0]>=z.x&&r.hc[0]<z.x+z.w&&r.hc[1]>=z.z&&r.hc[1]<z.z+z.d));
    msg='RESET: '+zs.map(z=>z.name.toUpperCase()).join(', ')}
  sel.forEach(resetRec);toast(msg)}
/* everything resting on b (recursively) moves with it */
function ridersOf(b,out){out=out||new Set([b]);
  for(const r of LVL.solids){if(out.has(r)||Math.abs(r.y0-(b.y0+b.h))>.03||!ovl(r,b))continue;out.add(r);ridersOf(r,out)}
  return out}
function pushCrate(b,dir,amt,ax,sp){
  /* a crate pushes whatever rides on it, and up to two more crates in a row in front of it (each one slower), as long as the whole chain can move */
  if(amt<=0)return 0;
  const G=[...ridersOf(b)],bases=[b];let a=amt;
  for(let pass=0;pass<4;pass++){let grew=false;
    for(let gi=0;gi<G.length;gi++){const m=G[gi],t={x0:m.x0,x1:m.x1,z0:m.z0,z1:m.z1};
      if(ax==0){t.x0+=dir*a;t.x1+=dir*a}else{t.z0+=dir*a;t.z1+=dir*a}
      for(const o of SC){if(G.includes(o))continue;
        if(o.y0>=m.y0+m.h-.01||o.y0+o.h<=m.y0+.01)continue;
        if(!ovl(t,o))continue;
        if(o.crate&&bases.length<3&&(o.axis=='xz'||o.axis==(ax?'z':'x'))){bases.push(o);ridersOf(o).forEach(r=>{if(!G.includes(r))G.push(r)});a=Math.min(a,sp?sp[bases.length-1]:a);grew=true}
        else return 0}}
    if(!grew)break}
  a=Math.min(a,amt);if(sp)a=Math.min(a,sp[bases.length-1]);
  G.forEach(m=>{m.mv=.5;if(ax==0){m.x0+=dir*a;m.x1+=dir*a}else{m.z0+=dir*a;m.z1+=dir*a}});return a}
function lvUpdate(dt){
  const L=LVL;if(!L||!pu)return;const u=CELL,pad=.16;
  L.buttons.forEach(b=>{
    /* generous press zone: the whole plate plus a margin all round */
    const x0=b.x*u-pad,x1=(b.x+b.w)*u+pad,z0=b.z*u-pad,z1=(b.z+b.d)*u+pad;
    let p=(b.latch&&b.on)||(pu.landed&&Math.abs(pu.y-b.y0)<.2&&pu.x>x0&&pu.x<x1&&pu.z>z0&&pu.z<z1);
    if(!p)p=L.solids.some(s=>{if(!s.crate||Math.abs(s.y0-b.y0)>.15)return false;const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2;return cx>x0&&cx<x1&&cz>z0&&cz<z1});
    b.on=!!p;b.pk+=((b.on?1:0)-b.pk)*Math.min(1,dt*18);
    b.pad.scale.y=.1-.07*b.pk;b.padM.color.setHex(b.on?0x5df0ff:0xff9d3c)});
  evalLogic(L.lg,dt);
  L.lg.nets.forEach(n=>{if(n.mat)n.mat.color.setHex(n.val?0x56e8ff:0x5b6275)});
  L.gates.forEach(g=>{if(g.shown!==!!g.out)paintGate(g)});
  L.doors.forEach(i=>{const tg=powered(i.src)?0:i.b.hmax;i.b.h+=cl(tg-i.b.h,-3*dt,3*dt)});
  L.holos.forEach(i=>{const on=!!i.auto||powered(i.src);i.k+=((on?1:0)-i.k)*Math.min(1,dt*7);
    i.ring.material.color.setHex(on?0x7ff3ff:0x2c5a6b);i.panel.visible=i.k>.02;i.panel.scale.set(1,Math.max(.01,i.k),1);
    i.pm.opacity=i.k*(.9+.08*Math.sin(performance.now()/55+i.x*3))});
  L.cps.forEach(f=>{f.k+=((f.on?1:0)-f.k)*Math.min(1,dt*6);const k=f.k,t=performance.now()/1000;
    f.top.material.color.setRGB(.23+.25*k,.26+.7*k,.34+.3*k);f.orb.material.color.setRGB(.23+.27*k,.26+.74*k,.34+.33*k);
    f.orb.position.y=.42+.05*k*Math.sin(t*3);f.orb.rotation.y=t*(.6+2*k);f.hm.opacity=k*(.35+.15*Math.sin(t*4))});
  L.lamps.forEach(i=>{const on=powered(i.src);i.k+=((on?1:0)-i.k)*Math.min(1,dt*9);
    i.bm.color.setRGB(.29+.71*i.k,.31+.63*i.k,.37-.05*i.k);i.bm.emissive.setRGB(i.k,.78*i.k,.25*i.k);i.hm.opacity=i.k*.3});
  /* gravity: everything falls until it rests on a solid; a long fall squashes it a little */
  let gs=0;L.recs.forEach(r=>{gs+=r.x0*1.3+r.z0*1.7+r.y0*2.1+(r.h||0)*2.9+(r.x1||0)+(r.z1||0)+r.vy});
  const still=gs===L.gsig;L.gsig=gs;
  (still?L.recs:[...L.recs].sort((a,b)=>a.y0-b.y0||a.st-b.st)).forEach(r=>{
    if(still&&r.vy===0&&r.mv<=0){r.sqv+=(-240*r.sq-14*r.sqv)*dt;r.sq=cl(r.sq+r.sqv*dt,-.06,.3);return}
    const s=supOf(r);
    if(r.mv>0)r.mv-=dt;
    if(r.y0>s+1e-4){r.mv=.5;r.vy-=22*dt;r.top0=Math.max(r.top0,r.y0);r.y0+=r.vy*dt;
      if(r.y0<=s){const drop=r.top0-s,v=-r.vy;r.y0=s;r.vy=0;r.top0=s;
        if(drop>.4)r.sqv=Math.min(5,v*.4);
        if(drop>1)puff((r.x0+r.x1)/2,s,(r.z0+r.z1)/2,6,.5)}}
    else{r.y0=s;r.vy=0;r.top0=s}
    r.sqv+=(-240*r.sq-14*r.sqv)*dt;r.sq=cl(r.sq+r.sqv*dt,-.06,.3)})}
function lvDraw(){const L=LVL;if(!L)return;const e=eo(cl((A-.62)/.3));
  L.fg.visible=e>.01;L.fg.scale.set(1,Math.max(.01,e),1);
  L.solids.forEach(b=>{b.m.visible=e>.01;const q=b.sq;
    b.m.scale.set((b.x1-b.x0)*(1+.5*q),Math.max(.004,b.h*e*(1-q)),(b.z1-b.z0)*(1+.5*q));b.m.position.set((b.x0+b.x1)/2,b.y0*e,(b.z0+b.z1)/2)});
  L.recs.forEach(r=>{if(!r.sol&&r.g){r.g.position.y=r.y0;r.g.scale.set(1+.5*r.sq,1-r.sq,1+.5*r.sq)}})}
