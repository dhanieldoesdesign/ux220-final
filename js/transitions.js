/* ============================================================
   Transitions between the flat home page and the 3D world
   - enter()
   - leave()
   - finish()
   ============================================================ */
/* ---------- transitions: flat 2D grid <-> camera tilt + extrusion into 3D ---------- */
function enter(){
  if(mode!='grid')return;mode='busy';locked=false;document.body.classList.remove('lock');hov(null);size();
  document.body.classList.add('far');
  grid.style.transform=`scale(${2*K/W},${2*K/Hh})`; /* grid shrinks to exactly the top-down squares */
  setTimeout(()=>{
    if(LVL)resetLevel();brk=-1;debris.forEach(d=>sc.remove(d.m));debris.length=0;parts.forEach(p=>sc.remove(p.m));parts.length=0;A=0;dir=1;run=1;tm=0;cam={x:0,z:0,y:0};pu=null;zoom=zt=1;pg.visible=false;
    world.style.display='block';draw();grid.style.visibility='hidden';requestAnimationFrame(tick);
  },850);
}
function leave(){
  if(mode!='world')return;mode='busy';explode();pu=null;zt=1;keys.clear();world.classList.remove('ready');
}
function finish(){
  hero.dataset.s='welcome';document.body.classList.add('rh');
  run=0;world.style.display='none';grid.style.visibility='';
  document.body.classList.remove('far');grid.style.transform='';
  setTimeout(()=>mode='grid',800);
}
/* ---------- startup ---------- */
/* default level: levels/default.json is loaded for everybody; in debug mode a level uploaded from the editor (kept in this browser) replaces it */
function loadDefaultLevel(){
  fetch('levels/default.json').then(r=>r.ok?r.text():Promise.reject()).then(t=>importLevel(t,true,true)).catch(()=>{})
    .then(()=>{if(debug)try{const t=localStorage.getItem('lvl');if(t)importLevel(t,true,true)}catch(e){}});
}
applyDebug();loadDefaultLevel();
