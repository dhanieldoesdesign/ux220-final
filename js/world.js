/* ============================================================
   Shared runtime state, easing helpers, resize, ground height lookup
   - size()  resize renderer / camera
   - ground(x,z,yMax)  surface height under a point
   ============================================================ */
let gf=0,W,Hh,K,A=0,dir=0,run=0,tm=0,cam={x:0,z:0,y:0},pu=null,ext=[],shE=8;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,eo=t=>1-Math.pow(1-t,3),cl=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
function size(){W=innerWidth;Hh=innerHeight;ren.setPixelRatio(devicePixelRatio||1);ren.setSize(W,Hh,false);K=Math.min(W,Hh)*.2}
addEventListener('resize',()=>{if(run)size()});
/* highest surface under (px,pz) that starts no higher than yMax (so things overhead don't count as floor) */
const ground=(px,pz,yMax=1e9)=>SC.reduce((g,b)=>px>=b.x0&&px<=b.x1&&pz>=b.z0&&pz<=b.z1&&(b.y0||0)<=yMax?Math.max(g,(b.y0||0)+b.h):g,holeFloorAt(px,pz));
