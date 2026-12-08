/* ============================================================
   X-ray: things blocking the player fade out with hatch, outline and dotted verticals
   - xApply()  fade a whole object
   - xrayUpdate(dt)  cast rays, fade ground cells per cell
   ============================================================ */
/* ---------- x-ray: whatever stands between the camera and the player (or a moving object) turns see-through,
   showing a dotted outline and a hatched floor where it stands ---------- */
const xg=new THREE.Group();sc.add(xg);
const hatchTex=(()=>{const c=mkc(64,64),g=c.getContext('2d');g.lineCap='square';
  [[7,'rgba(20,20,30,.85)'],[3,'rgba(255,255,255,.95)']].forEach(([w,col])=>{g.strokeStyle=col;g.lineWidth=w;for(let k=-64;k<=128;k+=16){g.beginPath();g.moveTo(k,64);g.lineTo(k+64,0);g.stroke()}});
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const xray=new THREE.Raycaster(),_xd=new THREE.Vector3(),_xo=new THREE.Vector3(),_xr=new THREE.Vector3();let FDT=.016;
function xEntry(m,flat){return m.userData.xe||(m.userData.xe={m,flat,k:0,orig:m.material})}
function xApply(e,tg,dt){
  e.k+=(tg-e.k)*Math.min(1,dt*9);
  if(e.k<.02){if(e.on){e.m.material=e.orig;e.on=false;e.h.visible=e.l.visible=false;if(e.vl)e.vl.visible=false}return}
  if(!e.mat){const fm=o=>new THREE.MeshLambertMaterial({color:o.color.getHex(),map:o.map||null,transparent:true,depthWrite:false,side:o.side});e.mat=Array.isArray(e.orig)?e.orig.map(fm):fm(e.orig);
    e.ht=hatchTex.clone();e.ht.needsUpdate=true;e.hm=new THREE.MeshBasicMaterial({map:e.ht,transparent:true,depthWrite:false});
    if(e.cells){const hp=[],hu=[],U=CELL;e.cells.forEach(([x,z])=>{const a=x*U,b=(x+1)*U,c=z*U,d=(z+1)*U,y=e.y+.012;
        hp.push(a,y,c,a,y,d,b,y,d,a,y,c,b,y,d,b,y,c);hu.push(a/.28,c/.28,a/.28,d/.28,b/.28,d/.28,a/.28,c/.28,b/.28,d/.28,b/.28,c/.28)});
      const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));hg.setAttribute('uv',new THREE.Float32BufferAttribute(hu,2));e.h=new THREE.Mesh(hg,e.hm)}
    else e.h=new THREE.Mesh(flatG,e.hm);e.lm=new THREE.LineDashedMaterial({color:0xffffff,dashSize:.03,gapSize:.05,transparent:true,depthWrite:false});
    e.lg=new THREE.BufferGeometry();e.lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(Math.max(72,e.segs?e.segs.length:0)),3));
    if(e.segs){e.lg.getAttribute('position').array.set(e.segs);e.lg.setDrawRange(0,e.segs.length/3);e.lg.getAttribute('position').needsUpdate=true}
    e.l=new THREE.LineSegments(e.lg,e.lm);e.h.frustumCulled=e.l.frustumCulled=false;e.h.renderOrder=2;e.l.renderOrder=3;xg.add(e.h,e.l)}
  e.on=true;e.m.material=e.mat;[].concat(e.mat).forEach(q=>q.opacity=1-.88*e.k);e.h.visible=e.l.visible=true;
  if(e.cells){e.hm.opacity=.6*e.k;e.lm.opacity=.9*e.k;if(!e.ld){e.l.computeLineDistances();e.ld=1}
    /* vertical dotted edges from the see-through plane's corners down to the player's level: shows how far above you it is */
    const yb=pu?pu.y:e.y;
    if(e.cor.length&&e.y>yb+.3){
      if(!e.vl){e.vg=new THREE.BufferGeometry();e.vg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(e.cor.length*3),3));
        e.vl=new THREE.LineSegments(e.vg,e.lm);e.vl.frustumCulled=false;e.vl.renderOrder=3;xg.add(e.vl)}
      const a=e.vg.getAttribute('position').array;let n=0;for(let i=0;i<e.cor.length;i+=2){a[n++]=e.cor[i];a[n++]=e.y;a[n++]=e.cor[i+1];a[n++]=e.cor[i];a[n++]=yb;a[n++]=e.cor[i+1]}
      e.vg.setDrawRange(0,n/3);e.vg.getAttribute('position').needsUpdate=true;e.vl.computeLineDistances();e.vl.visible=true}
    else if(e.vl)e.vl.visible=false;
    return}
  const [x0,x1,z0,z1,y0,y1]=e.box;
  e.h.position.set((x0+x1)/2,(e.flat?y1:y0)+.012,(z0+z1)/2);e.h.scale.set(x1-x0,1,z1-z0);e.ht.repeat.set((x1-x0)/.28,(z1-z0)/.28);e.hm.opacity=.6*e.k;e.lm.opacity=.9*e.k;
  const p=e.lg.attribute?0:0,a=e.lg.getAttribute('position').array;let n=0;
  const seg=(ax,ay,az,bx,by,bz)=>{a[n++]=ax;a[n++]=ay;a[n++]=az;a[n++]=bx;a[n++]=by;a[n++]=bz};
  const ring=y=>{seg(x0,y,z0,x1,y,z0);seg(x1,y,z0,x1,y,z1);seg(x1,y,z1,x0,y,z1);seg(x0,y,z1,x0,y,z0)};
  ring(y1);if(!e.flat){ring(y0);seg(x0,y0,z0,x0,y1,z0);seg(x1,y0,z0,x1,y1,z0);seg(x1,y0,z1,x1,y1,z1);seg(x0,y0,z1,x0,y1,z1)}
  e.lg.setDrawRange(0,n/3);e.lg.getAttribute('position').needsUpdate=true;e.l.computeLineDistances()}
/* ground and dug floors are x-rayed cell by cell: the cells between the camera and the player (plus a ring around them) fade out,
   and a hatched floor, a dotted outline of the opening and vertical dotted edges at its corners fade in in their place */
const xcells=new Map(),xhm=new THREE.MeshBasicMaterial({map:hatchTex.clone(),transparent:true,opacity:.6,vertexColors:true,depthWrite:false}),
  xlm=new THREE.LineDashedMaterial({color:0xffffff,dashSize:.03,gapSize:.05,transparent:true,opacity:.9,depthWrite:false});
xhm.map.needsUpdate=true;
const xhG=new THREE.BufferGeometry(),xlG=new THREE.BufferGeometry(),xvG=new THREE.BufferGeometry();
const xhM=new THREE.Mesh(xhG,xhm),xlM=new THREE.LineSegments(xlG,xlm),xvM=new THREE.LineSegments(xvG,xlm);
[xhM,xlM,xvM].forEach(o=>{o.frustumCulled=false;o.visible=false;sc.add(o)});xhM.renderOrder=2;xlM.renderOrder=3;xvM.renderOrder=3;
let xdirty=false,xCorners=[],xOrder=[],xYb=1e9,xf=0,xEs=[],xBl=new Set();
const XR=2;/* how many extra cells the opening reaches around what is actually blocked */
function xCut(c,v){const a=c.m.geometry.getAttribute('aCut');for(let i=0;i<6;i++)a.array[c.i*6+i]=v;a.needsUpdate=true}
function xReset(){xcells.forEach(c=>{try{xCut(c,0)}catch(e){}});xcells.clear();xCorners=[];xOrder=[];xdirty=false;xEs=[];xBl.clear();xhM.visible=xlM.visible=xvM.visible=false}
function xRebuild(){
  const u=CELL,byY=new Map();xcells.forEach(c=>{if(!byY.has(c.y))byY.set(c.y,[]);byY.get(c.y).push(c)});
  const hp=[],hu=[],hc=[],sg=[];xCorners=[];xOrder=[];
  byY.forEach((cs,y)=>{const set=new Set(cs.map(c=>c.x+','+c.z)),has=(x,z)=>set.has(x+','+z)?1:0,yy=y+.012,seen=new Set();
    cs.forEach(c=>{const {x,z}=c,a=x*u,b=(x+1)*u,e=z*u,d=(z+1)*u;xOrder.push(c);
      hp.push(a,yy,e,a,yy,d,b,yy,d,a,yy,e,b,yy,d,b,yy,e);hu.push(a/.28,e/.28,a/.28,d/.28,b/.28,d/.28,a/.28,e/.28,b/.28,d/.28,b/.28,e/.28);
      for(let q=0;q<6;q++)hc.push(1,1,1,c.a);
      if(!has(x+1,z))sg.push(b,yy,e,b,yy,d);if(!has(x-1,z))sg.push(a,yy,e,a,yy,d);if(!has(x,z+1))sg.push(a,yy,d,b,yy,d);if(!has(x,z-1))sg.push(a,yy,e,b,yy,e);
      [[x,z],[x+1,z],[x,z+1],[x+1,z+1]].forEach(([vx,vz])=>{const k=vx+','+vz;if(seen.has(k))return;seen.add(k);
        const n=has(vx-1,vz-1)+has(vx,vz-1)+has(vx-1,vz)+has(vx,vz);
        if(n==1||n==3||(n==2&&has(vx-1,vz-1)==has(vx,vz)))xCorners.push([vx*u,y,vz*u])})})});
  xhG.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));xhG.setAttribute('uv',new THREE.Float32BufferAttribute(hu,2));xhG.setAttribute('color',new THREE.Float32BufferAttribute(hc,4));
  xlG.setAttribute('position',new THREE.Float32BufferAttribute(sg,3));if(sg.length)xlM.computeLineDistances();
  xhM.visible=xlM.visible=hp.length>0;xYb=1e9}
function xrayUpdate(dt){
  if(mode!='world'){if(xcells.size)xReset();return}
  if(!pu||A<1)return;
  const L=LVL,now=performance.now()/1000;
  /* the rays are cast every other frame; the fades in between keep it smooth */
  if((xf^=1)){
    const es=[];
    HUB.forEach((b,i)=>{const m=meshes[i];if(!m.visible)return;const e=xEntry(m,false);e.box=[b.x0,b.x1,b.z0,b.z1,0,b.h*ext[i]];es.push(e)});
    if(L)L.solids.forEach(b=>{if(!b.m.visible||b.h<.06)return;const e=xEntry(b.m,false);e.box=[b.x0,b.x1,b.z0,b.z1,b.y0,b.y0+b.h];es.push(e)});
    const meshesL=es.map(e=>e.m),blocked=new Set(),cm=L&&L.cellMap?L.chunks:null;
    ca.updateMatrixWorld();ca.getWorldDirection(_xd).negate();_xr.setFromMatrixColumn(ca.matrixWorld,0);xray.near=.02;xray.far=120;
    const cast=(x,y,z,own,cells)=>{_xo.set(x,y,z);xray.set(_xo,_xd);xray.intersectObjects(meshesL,false).forEach(h=>{if(h.object!==own)blocked.add(h.object)});
      if(cells&&cm)xray.intersectObjects(cm,false).forEach(h=>{const xc=h.object.userData.xc,c=xc.cells[Math.floor(h.faceIndex/2)];if(!c)return;
        for(let dx=-XR;dx<=XR;dx++)for(let dz=-XR;dz<=XR;dz++){if(Math.abs(dx)+Math.abs(dz)>XR+1)continue;
          const k=(c[0]+dx)+','+(c[1]+dz)+','+xc.y,cc=L.cellMap.get(k);if(!cc)continue;
          let e=xcells.get(k);if(!e){e={m:cc.m,i:cc.i,x:cc.x,z:cc.z,y:cc.y,a:0,cv:0,t:now};xcells.set(k,e);xdirty=true}e.t=now}})};
    /* rays across the player's silhouette: 4 heights x 3 widths */
    [.1,.4,.7,1.0].forEach(o=>[-.17,0,.17].forEach(w=>cast(pu.x+_xr.x*w,pu.y+o+_xr.y*w,pu.z+_xr.z*w,null,true)));
    if(L)L.solids.forEach(b=>{if((b.mv||0)>0)cast((b.x0+b.x1)/2,b.y0+b.h/2,(b.z0+b.z1)/2,b.m,true)});
    xEs=es;xBl=blocked}
  xEs.forEach(e=>xApply(e,xBl.has(e.m)?1:0,dt));
  if(!xcells.size)return;
  /* fade every open cell towards open (still being hit) or closed (not hit for a moment) */
  let ach=false,mx=0;
  xcells.forEach((c,k)=>{const tg=now-c.t<.3?1:0,na=c.a+(tg-c.a)*Math.min(1,dt*7);c.a=tg?(na>.97?1:na):(na<.03?0:na);
    const cv=c.a>.95?1:c.a;if(Math.abs(cv-c.cv)>.004){xCut(c,cv);c.cv=cv;ach=true}
    if(c.a>mx)mx=c.a;if(!tg&&c.a==0){xCut(c,0);xcells.delete(k);xdirty=true}});
  if(xdirty){xdirty=false;xRebuild()}
  else if(ach){const ca4=xhG.getAttribute('color');if(ca4){xOrder.forEach((c,j)=>{for(let q=0;q<6;q++)ca4.array[(j*6+q)*4+3]=c.a});ca4.needsUpdate=true}}
  xhm.opacity=.6*mx;xlm.opacity=.9*mx;
  if(!xcells.size){xhM.visible=xlM.visible=xvM.visible=false;return}
  /* vertical dotted edges from the opening's corners down to the player's level */
  if(Math.abs(pu.y-xYb)>.01){xYb=pu.y;const vp=[];xCorners.forEach(([x,y,z])=>{if(y>pu.y+.3)vp.push(x,y+.012,z,x,pu.y,z)});
    xvG.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));xvM.visible=vp.length>0;if(vp.length)xvM.computeLineDistances()}
}
