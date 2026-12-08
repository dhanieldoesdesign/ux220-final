/* ============================================================
   Dug ground: pit floors, walls, lips, per-cell ground meshes
   - floorH() / holeFloorAt()  heights in pits
   - buildGround(L,items,fg)  ground meshes
   ============================================================ */
/* ---------- pits: ground cells dug out by the editor (depth 1-4 units below the home-cube floor) ---------- */
const resv=(x,z)=>(x>=-2&&x<=1&&z>=-2&&z<=1)||(x>=-1&&x<=0&&z>=2&&z<=4);
function floorH(r){const H=LVL&&LVL.holes;if(!H||!H.size)return 0;const u=CELL;let m=-99;
  for(let cx=Math.floor(r.x0/u+1e-6);cx<Math.ceil(r.x1/u-1e-6);cx++)for(let cz=Math.floor(r.z0/u+1e-6);cz<Math.ceil(r.z1/u-1e-6);cz++)m=Math.max(m,-(H.get(cx+','+cz)||0));
  return m<-90?0:m}
const holeFloorAt=(px,pz)=>{const H=LVL&&LVL.holes;return H&&H.size?-(H.get(Math.floor(px/CELL)+','+Math.floor(pz/CELL))||0):0};
function buildGround(L,items,fg){
  const H=L.holes,u=CELL;if(!H.size)return;L.cellMap=new Map();
  const gm=new THREE.MeshLambertMaterial({color:lvcol('terrain')}),gt=new THREE.MeshLambertMaterial({color:lvcol('terrain'),side:THREE.DoubleSide});L.gm=[gm,gt];
  /* individual cells can be switched off (x-ray) through a per-vertex flag */
  gt.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aCut;\nvarying float vCut;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCut=aCut;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCut;').replace('void main() {','void main() {\nif(vCut>=.999||vCut>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;')};
  /* solid rim around every pit: stops the player and crates, and is what things stand on at ground level */
  const rimK=new Set();
  H.forEach((_,k)=>{const [x,z]=k.split(',').map(Number);FACE.forEach(([dx,dz])=>{const q=(x+dx)+','+(z+dz);if(!H.has(q))rimK.add(q)})});
  /* solid boxes: the rim at ground level, plus one block per dug cell topped at its floor, so a step up of 1 unit or more is a wall.
     Cells are merged into as few boxes as possible (fewer things to test every frame). */
  const mergeRects=ks=>{const rows=new Map();ks.forEach(k=>{const [x,z]=k.split(',').map(Number);if(!rows.has(z))rows.set(z,[]);rows.get(z).push(x)});
    const runs=[];[...rows.keys()].sort((p,q)=>p-q).forEach(z=>{const xs=rows.get(z).sort((p,q)=>p-q);let st=xs[0],pv=st;
      for(let i=1;i<xs.length;i++){if(xs[i]==pv+1){pv=xs[i];continue}runs.push({x0:st,x1:pv,z0:z,z1:z});st=pv=xs[i]}runs.push({x0:st,x1:pv,z0:z,z1:z})});
    runs.sort((p,q)=>p.x0-q.x0||p.x1-q.x1||p.z0-q.z0);const out=[];
    runs.forEach(r=>{const l=out[out.length-1];if(l&&l.x0==r.x0&&l.x1==r.x1&&l.z1+1==r.z0)l.z1=r.z1;else out.push({...r})});return out};
  const addBox=(m,top)=>{const b={x0:m.x0*u,x1:(m.x1+1)*u,z0:m.z0*u,z1:(m.z1+1)*u,y0:-8,h:8+top,st:-1,sol:1,rim:1,c:0x6d6d6d};SC.push(b);L.rim.push(b)};
  mergeRects(rimK).forEach(m=>addBox(m,0));
  {const byD=new Map();H.forEach((d,k)=>{if(!byD.has(d))byD.set(d,new Set());byD.get(d).add(k)});byD.forEach((ks,d)=>mergeRects(ks).forEach(m=>addBox(m,-d)))}
  const P=[],N=[],quad=(a,b,c,d,n)=>{const tri=(p,q,r)=>{
      const e1=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],e2=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];
      if(cx*n[0]+cy*n[1]+cz*n[2]<0){const t=q;q=r;r=t}P.push(...p,...q,...r);N.push(...n,...n,...n)};tri(a,b,c);tri(a,c,d)};
  const WP=[],WN=[];
  H.forEach((d,k)=>{const [x,z]=k.split(',').map(Number);
    quad([x*u,-d,z*u],[x*u,-d,(z+1)*u],[(x+1)*u,-d,(z+1)*u],[(x+1)*u,-d,z*u],[0,1,0]);
    FACE.forEach(([dx,dz])=>{const dn=H.get((x+dx)+','+(z+dz))||0;if(dn>=d)return;
      const sv=[P.length,N.length];
      if(dx){const ex=(x+(dx>0?1:0))*u;quad([ex,-dn,z*u],[ex,-dn,(z+1)*u],[ex,-d,(z+1)*u],[ex,-d,z*u],[-dx,0,0])}
      else{const ez=(z+(dz>0?1:0))*u;quad([x*u,-dn,ez],[(x+1)*u,-dn,ez],[(x+1)*u,-d,ez],[x*u,-d,ez],[0,0,-dz])}
      WP.push(...P.splice(sv[0]));WN.push(...N.splice(sv[1]))})});
  /* a light strip along the top edge of every pit wall, so the lip never melts into the ground */
  const LP=[],LN=[];
  H.forEach((d,k)=>{const [x,z]=k.split(',').map(Number);
    FACE.forEach(([dx,dz])=>{const dn=H.get((x+dx)+','+(z+dz))||0;if(dn>=d)return;const y=-dn+.004,w=.045;
      const sv=[P.length,N.length];
      if(dx){const ex=(x+(dx>0?1:0))*u,o=ex+dx*w;quad([ex,y,z*u],[ex,y,(z+1)*u],[o,y,(z+1)*u],[o,y,z*u],[0,1,0])}
      else{const ez=(z+(dz>0?1:0))*u,o=ez+dz*w;quad([x*u,y,ez],[(x+1)*u,y,ez],[(x+1)*u,y,o],[x*u,y,o],[0,1,0])}
      LP.push(...P.splice(sv[0]));LN.push(...N.splice(sv[1]))})});
  if(LP.length){const em=new THREE.MeshBasicMaterial({color:lvEdge()});L.em.push(em);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(LP,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(LN,3));fg.add(new THREE.Mesh(g,em))}
  const mk=(pp,nn,mat,cast)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=cast;fg.add(m)};
  if(WP.length)mk(WP,WN,gm,true);
  /* the visible ground top, cut into 4x4-cell chunks (so only the part in the way turns see-through) with the pits left out */
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const ex=(x,z)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)};
  H.forEach((_,k)=>{const [x,z]=k.split(',').map(Number);ex(x,z)});
  items.forEach(i=>{ex(i.x,i.z);ex(i.x+i.w,i.z+i.d)});ex(-2,-2);ex(2,5);
  let M=12;if((x1-x0+2*M)*(z1-z0+2*M)>30000)M=8;const CH=16;
  x0=Math.floor((x0-M)/CH)*CH;z0=Math.floor((z0-M)/CH)*CH;x1=Math.ceil((x1+M)/CH)*CH;z1=Math.ceil((z1+M)/CH)*CH;
  /* one see-through-able piece per 4x4 chunk: the ground top (y 0) and the floor of each dug level (y -depth) */
  const piece=(cells,y)=>{const pp=[],nn=[],cut=[];
    cells.forEach(([x,z])=>{pp.push(x*u,y,z*u,x*u,y,(z+1)*u,(x+1)*u,y,(z+1)*u,x*u,y,z*u,(x+1)*u,y,(z+1)*u,(x+1)*u,y,z*u);for(let q=0;q<6;q++){nn.push(0,1,0);cut.push(0)}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));
    g.setAttribute('aCut',new THREE.BufferAttribute(new Float32Array(cut),1));
    const m=new THREE.Mesh(g,gt);m.receiveShadow=true;m.userData.xc={cells,y};cells.forEach(([x,z],i)=>L.cellMap.set(x+','+z+','+y,{m,i,x,z,y}));fg.add(m);L.chunks.push(m)};
  for(let cx=x0;cx<x1;cx+=CH)for(let cz=z0;cz<z1;cz+=CH){const top=[],lv=new Map();
    for(let x=cx;x<cx+CH;x++)for(let z=cz;z<cz+CH;z++){const d=H.get(x+','+z);if(!d)top.push([x,z]);else{if(!lv.has(d))lv.set(d,[]);lv.get(d).push([x,z])}}
    if(top.length)piece(top,0);lv.forEach((cells,d)=>piece(cells,-d))}}
