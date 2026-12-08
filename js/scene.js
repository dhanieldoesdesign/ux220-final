/* ============================================================
   Three.js scene, lights, the four home cubes and the return sign
   - paintSign()  text on the red cube
   ============================================================ */
/* ---------- 3D scene (three.js, orthographic, depth-buffered) ---------- */
const cv=$('#cv'),ren=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
ren.shadowMap.enabled=true;ren.setClearColor(0,0);
const sc=new THREE.Scene(),ca=new THREE.OrthographicCamera(-1,1,1,-1,-60,60);
sc.add(new THREE.AmbientLight(0xffffff,.42));
const sun=new THREE.DirectionalLight(0xffffff,.74),LV=new THREE.Vector3(-.5,1,.6).normalize();
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;
Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:40});sc.add(sun,sun.target);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.28}));
floor.receiveShadow=true;sc.add(floor);
/* x0,x1,z0,z1,height,colour — stairs are centred on the platform's front edge */
const SC=[[-1,0,-1,0,1,0xe24646],[0,1,-1,0,1,0x6edd62],[-1,0,0,1,1,0xf8d557],[0,1,0,1,1,0x4651e0],
 [-.5,.5,1,1.4,.75,0xe1e1e8],[-.5,.5,1.4,1.8,.5,0xe1e1e8],[-.5,.5,1.8,2.2,.25,0xe1e1e8]]
 .map(([x0,x1,z0,z1,h,c])=>({x0,x1,z0,z1,h,c}));
const bg=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
const meshes=SC.map(b=>{const m=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({color:b.c}));
  m.castShadow=m.receiveShadow=true;m.position.set((b.x0+b.x1)/2,0,(b.z0+b.z1)/2);sc.add(m);return m});
/* "RETURN TO HOME PAGE" painted flat on the red top */
const sg=document.createElement('canvas');sg.width=sg.height=256;
const st=new THREE.CanvasTexture(sg);st.minFilter=st.magFilter=THREE.NearestFilter;
function paintSign(){const g=sg.getContext('2d');g.clearRect(0,0,256,256);g.fillStyle='#fff';g.textAlign='center';
  g.font='20px "Press Start 2P",monospace';g.fillText('RETURN TO',128,92);g.fillText('HOME PAGE',128,122);
  g.fillRect(104,140,48,48);g.fillStyle='#111';g.font='28px "Press Start 2P",monospace';g.fillText('R',128,176);st.needsUpdate=true}
paintSign();document.fonts.load('20px "Press Start 2P"').then(paintSign);
const sign=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:st,transparent:true,depthWrite:false}));
sign.position.set(-.5,1,-.5);sc.add(sign);
