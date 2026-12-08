/* ============================================================
   Player: model loader, animation sampling, break-apart debris, dust puffs, pose
   - mkCube / mkNode  build the model
   - sample()  keyframe interpolation
   - explode() / stepDebris()  break apart and fall
   - puff() / stepParts()  dust
   - pose(dt)  animate the player each frame
   ============================================================ */
const PS=.056,DEG=Math.PI/180,pg=new THREE.Group(),flip=new THREE.Group(),mg=new THREE.Group();
pg.visible=false;flip.rotation.y=Math.PI;mg.scale.setScalar(PS);mg.position.z=-.75*PS;pg.add(flip);flip.add(mg);sc.add(pg);
const ptex=new THREE.TextureLoader().load(MODEL.tex);ptex.magFilter=ptex.minFilter=THREE.NearestFilter;
const pmat=new THREE.MeshLambertMaterial({map:ptex,alphaTest:.5}),bones={},els={},ANIM={};
MODEL.elements.forEach(e=>els[e.uuid]=e);MODEL.anims.forEach(a=>ANIM[a.name]=a);
function mkCube(e,o){
  const sz=[0,1,2].map(i=>Math.max(.02,e.to[i]-e.from[i])),g=new THREE.BoxGeometry(...sz),uv=g.attributes.uv,tw=MODEL.res[0],th=MODEL.res[1];
  ['east','west','up','down','south','north'].forEach((f,i)=>{const[a,b,c,d]=e.faces[f].uv;
    [[a,b],[c,b],[a,d],[c,d]].forEach(([u,v],j)=>uv.setXY(i*4+j,u/tw,1-v/th))});
  const m=new THREE.Mesh(g,pmat);m.position.set(...[0,1,2].map(i=>(e.from[i]+e.to[i])/2-o[i]));
  m.castShadow=sz.every(s=>s>.05);return m}
function mkNode(n,parent,po){
  if(typeof n=='string'){parent.add(mkCube(els[n],po));return}
  const g=new THREE.Group(),o=n.origin;g.rotation.order='ZYX';g.name=n.name;
  g.position.set(o[0]-po[0],o[1]-po[1],o[2]-po[2]);g.userData.p0=g.position.clone();
  bones[n.uuid]=g;parent.add(g);n.children.forEach(c=>mkNode(c,g,o))}
MODEL.outliner.forEach(n=>mkNode(n,mg,[0,0,0]));
/* Catmull-Rom keyframe sampling, wrapping neighbours for looping clips */
function sample(a,u,ch,t,def){
  const ks=a.an[u]&&a.an[u][ch];if(!ks)return def;const n=ks.length;
  if(n==1||t<=ks[0].t)return ks[0].v;if(t>=ks[n-1].t)return ks[n-1].v;
  let i=0;while(ks[i+1].t<t)i++;
  const k1=ks[i],k2=ks[i+1],s=(t-k1.t)/(k2.t-k1.t),s2=s*s,s3=s2*s,
    wrap=a.loop=='loop'&&ks[0].t==0&&ks[n-1].t==a.length&&n>2,
    k0=i>0?ks[i-1]:(wrap?ks[n-2]:k1),k3=i+2<n?ks[i+2]:(wrap?ks[1]:k2);
  return k1.v.map((_,c)=>{const p0=k0.v[c],p1=k1.v[c],p2=k2.v[c],p3=k3.v[c];
    return .5*(2*p1+(-p0+p2)*s+(2*p0-5*p1+4*p2-p3)*s2+(-p0+3*p1-3*p2+p3)*s3)})}
/* exit: the player shatters into its cubes, which tumble, settle and fade before the camera flies back */
const dm=new THREE.MeshLambertMaterial({map:ptex,transparent:true}),debris=[],_q=new THREE.Quaternion(),_v=new THREE.Vector3();let brk=-1,homing=false,checkpoint=null;
function explode(){
  pg.updateMatrixWorld(true);const c=new THREE.Vector3(pu.x,pu.y+.35,pu.z);dm.opacity=1;
  mg.traverse(o=>{if(!o.isMesh)return;
    const m=new THREE.Mesh(o.geometry,dm),P=o.geometry.parameters;o.matrixWorld.decompose(m.position,m.quaternion,m.scale);
    m.castShadow=o.castShadow;sc.add(m);
    const v=m.position.clone().sub(c).setY(0).normalize().multiplyScalar(1+Math.random()*1.6).add(new THREE.Vector3(pu.vx*.5,2.5+Math.random()*2.5,pu.vz*.5));
    debris.push({m,v,w:new THREE.Vector3((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14),r:Math.max(.02,(P.width+P.height+P.depth)/3*PS*.45)})});
  pg.visible=false;brk=0;
}
function stepDebris(dt){
  brk+=dt;
  debris.forEach(d=>{const p=d.m.position;d.v.y-=20*dt;p.addScaledVector(d.v,dt);
    const g=ground(p.x,p.z)+d.r;
    if(p.y<g){p.y=g;if(d.v.y<0)d.v.y*=-.35;if(Math.abs(d.v.y)<.8)d.v.y=0;d.v.x*=.75;d.v.z*=.75;d.w.multiplyScalar(.7)}
    const a=d.w.length()*dt;if(a>1e-4)d.m.quaternion.premultiply(_q.setFromAxisAngle(_v.copy(d.w).normalize(),a))});
  dm.opacity=cl(1-(brk-.9)/.7);
  if(brk>1.7){debris.forEach(d=>sc.remove(d.m));debris.length=0;brk=-1;if(homing){homing=false;const c=checkpoint?[(checkpoint.x0+checkpoint.x1)/2,(checkpoint.z0+checkpoint.z1)/2]:[0,0];pu=mkPlayer(c[0],c[1]);if(checkpoint)pu.fol=1;pg.visible=true;toast(checkpoint?'BACK TO CHECKPOINT':'BACK TO THE HOME PLATE')}else dir=-1}
}
/* dust puffs: little cubes tinted like the surface underfoot */
const parts=[],pgeo=new THREE.BoxGeometry(1,1,1),PL=new THREE.Plane(new THREE.Vector3(0,1,0),0),_h=new THREE.Vector3(),_p=new THREE.Vector3();
function surf(x,z){let c=0xd0d0d8,h=-1;SC.forEach(b=>{if(x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&(b.y0||0)+b.h>h){h=(b.y0||0)+b.h;c=b.c}});return c}
function puff(x,y,z,n,sp){const c=surf(x,z);
  for(let i=0;i<n;i++){const m=new THREE.Mesh(pgeo,new THREE.MeshLambertMaterial({color:c,transparent:true})),a=Math.random()*6.283,v=sp*(.5+Math.random()),s=.04+Math.random()*.05;
    m.scale.setScalar(s);m.position.set(x+Math.cos(a)*.1,y+.03,z+Math.sin(a)*.1);sc.add(m);
    parts.push({m,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:.8+Math.random()*1.6,l:0,life:.4+Math.random()*.35,s})}}
function stepParts(dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i],q=p.m.position;p.l+=dt;p.vy-=9*dt;
  q.x+=p.vx*dt;q.z+=p.vz*dt;q.y=Math.max(ground(q.x,q.z)+.02,q.y+p.vy*dt);p.m.rotation.y+=dt*5;
  const k=p.l/p.life;p.m.material.opacity=1-k;p.m.scale.setScalar(p.s*(1-.4*k));
  if(k>=1){sc.remove(p.m);p.m.material.dispose();parts.splice(i,1)}}}
const wr=a=>((a+Math.PI*3)%(Math.PI*2))-Math.PI;
function pose(dt){
  const w=Math.min(1,pu.asp/1.2),ws=w*w*(3-2*w);
  pu.wt=(pu.wt+dt*pu.asp*.75)%1;
  /* random blinking: irregular gaps, sometimes a quick double blink */
  if(pu.bt<0){pu.nb-=dt;if(pu.nb<=0){pu.bt=0;pu.nb=Math.random()<.2?.25+Math.random()*.2:1.2+Math.random()*4.8}}
  else{pu.bt+=dt;if(pu.bt>ANIM.blink.length)pu.bt=-1}
  for(const u in bones){const b=bones[u],r=[0,0,0],p=[0,0,0],s=[1,1,1];
    [[ANIM.walk,pu.wt,ws],[ANIM.blink,pu.bt,pu.bt>=0?1:0]].forEach(([a,t,k])=>{if(!k)return;
      const R=sample(a,u,'rotation',t,r),P=sample(a,u,'position',t,p),S=sample(a,u,'scale',t,s);
      for(let i=0;i<3;i++){r[i]+=R[i]*k;p[i]+=P[i]*k;s[i]*=1+(S[i]-1)*k}});
    b.rotation.set(-r[0]*DEG+(b.name=='head2'?pu.pit:0),-r[1]*DEG+(b.name=='head2'?pu.rel:0),r[2]*DEG);
    b.position.set(b.userData.p0.x-p[0],b.userData.p0.y+p[1],b.userData.p0.z+p[2]);
    b.scale.set(Math.max(.02,s[0]),Math.max(.02,s[1]),Math.max(.02,s[2]))}
}
