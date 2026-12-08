/* ============================================================
   Shared puzzle logic (used by the game AND the level editor)
   - buildLogic(items,flc)  wires, buttons, sources, gates into nets
   - evalLogic(L,dt)  evaluate gates / timers
   - powered(src)  is a door/lamp/holo powered
   ============================================================ */
/* ===== shared puzzle logic (identical in the game and the editor) ===== */
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]],GATES=['and','or','not','xor','timer','toggle'],isGate=i=>GATES.includes(i.t),isCond=i=>i.t=='wire'||i.t=='button'||i.t=='source';
const lcells=i=>{const r=[];for(let a=0;a<(i.w||1);a++)for(let b=0;b<(i.d||1);b++)r.push([i.x+a,i.z+b]);return r};
const rotOf=g=>((g.rot|0)%4+4)%4;
/* flc: Map "x,z" -> [floor-layer items covering that cell]. Wires, buttons and power sources join into nets by touching;
   a gate reads the nets/gates on its three non-output sides and drives the net/gate on its output side. */
function buildLogic(items,flc){
  const key=(x,z)=>x+','+z,at=(x,z)=>flc.get(key(x,z))||[],nid=new Map(),nets=[],gates=items.filter(isGate);
  items.forEach(f=>{if(!isCond(f)||nid.has(f))return;
    const n={items:[f],buttons:[],src:false,drv:[],val:false,base:false},st=[f];nets.push(n);nid.set(f,n);
    while(st.length){const c=st.pop();if(c.t=='button')n.buttons.push(c);if(c.t=='source')n.src=true;
      lcells(c).forEach(([x,z])=>DIRS.forEach(([dx,dz])=>at(x+dx,z+dz).forEach(g=>{if(isCond(g)&&!nid.has(g)){nid.set(g,n);n.items.push(g);st.push(g)}})))}});
  gates.forEach(g=>{g.out=false;g.hold=0;g.tg=false;g.pin=false;g.ins=[];const r=rotOf(g);
    DIRS.forEach(([dx,dz],k)=>at(g.x+dx,g.z+dz).forEach(q=>{
      if(k==r){if(isCond(q))nid.get(q).drv.push(g);return}
      if(isCond(q))g.ins.push({net:nid.get(q)});
      else if(isGate(q)){const o=DIRS[rotOf(q)];if(q.x+o[0]==g.x&&q.z+o[1]==g.z)g.ins.push({gate:q})}}))});
  /* what powers a consumer (door, hologram, lamp): nets touching it, or a gate pointing at it */
  const srcOf=i=>{const nn=new Set(),gg=new Set(),cs=lcells(i),own=new Set(cs.map(([x,z])=>key(x,z)));
    cs.forEach(([x,z])=>{at(x,z).forEach(f=>{if(isCond(f))nn.add(nid.get(f))});
      DIRS.forEach(([dx,dz])=>{const qx=x+dx,qz=z+dz;if(own.has(key(qx,qz)))return;
        at(qx,qz).forEach(f=>{if(isCond(f))nn.add(nid.get(f));else if(isGate(f)){const o=DIRS[rotOf(f)];if(f.x+o[0]==x&&f.z+o[1]==z)gg.add(f)}})})});
    return{nets:[...nn],gates:[...gg]}};
  return{nets,gates,nid,srcOf,simple:false}}
const powered=s=>s.nets.some(n=>n.val)||s.gates.some(g=>g.out);
function evalLogic(L,dt){
  const iv=x=>x.net?x.net.val:x.gate.out,settle=()=>L.nets.forEach(n=>{n.val=n.base||n.drv.some(g=>g.out)});
  L.nets.forEach(n=>{n.base=n.src||n.buttons.some(b=>b.on)});settle();
  for(let p=0;p<3;p++){
    L.gates.forEach(g=>{if(g.t=='timer'||g.t=='toggle')return;
      const v=g.ins.map(iv),any=v.some(Boolean),cnt=v.filter(Boolean).length;
      g.out=g.t=='or'?any:g.t=='and'?(v.length>0&&v.every(Boolean)):g.t=='not'?!any:(cnt%2==1)});
    settle()}
  L.gates.forEach(g=>{if(g.t!='timer'&&g.t!='toggle')return;const any=g.ins.map(iv).some(Boolean);
    if(g.t=='timer'){if(any)g.hold=L.simple?0:(+g.dur||3);else if(g.hold>0)g.hold-=dt;g.out=any||g.hold>0}   /* stays on for dur seconds after the input goes off */
    else{if(any&&!g.pin)g.tg=!g.tg;g.out=!!g.tg}                                                      /* flips on every rising edge */
    g.pin=any});
  settle()}
/* ===== end shared logic ===== */
