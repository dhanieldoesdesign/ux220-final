/* ============================================================
   Level setup: cell size, colours, level group
   - lvcol() / lvEdge()  colours (terrain colour follows the page)
   ============================================================ */
/* ---------- levels: built from the JSON made by level-editor.html (cells are half a home-cube wide) ---------- */
/* makeSolid() and the item-building code in buildLevel() are the visual "factory": swap them for your own models later. */
const CELL=.5,HUB=SC.slice(),LVC={white:0xe1e1e8,red:0xe24646,green:0x6edd62,yellow:0xf8d557,blue:0x4651e0},FACE=[[1,0],[-1,0],[0,1],[0,-1]];
HUB.forEach(b=>{b.y0=0;b.st=-1;b.sol=1});
/* "terrain" = the page's own ground colour, so blocks of it melt into the infinite plane (the top face matches under our lighting) */
const lvcol=c=>{if(c=='terrain'){try{return new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--far').trim()).getHex()}catch(e){return 0x6d6d6d}}return LVC[c]||LVC.white};
const lvEdge=()=>new THREE.Color(lvcol('terrain')).lerp(new THREE.Color(0xffffff),.5);   /* highlight for things that would blend into the ground */
const lvGroup=new THREE.Group(),flatG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);sc.add(lvGroup);
let LVL=null;
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
