/* ============================================================
   Home page: the four-square grid, hover behaviour, "explore" prompt
   - hov(i)  expand a square on hover
   - hijack()  after all four were seen: prompt to explore
   ============================================================ */
const $=s=>document.querySelector(s),grid=$('#grid'),hero=$('#hero'),world=$('#world');
const SECS=['top','top','bot','bot'],COL=['--r','--g','--y','--b'];
/* Each section's text is loaded from content/section-N.md into its .body div (see content.js) */
grid.innerHTML=SECS.map((p,i)=>`<section class="cell ${p}" style="--c:var(${COL[i]})" tabindex="0" aria-label="Section ${i+1}"><span class="lab">[SECTION ${i+1}]</span><div class="body"></div></section>`).join('');
const cells=[...grid.children];
let mode='grid',locked=false,hijacked=false,lp=null;const seen=new Set();

let curHov=null;
function hov(i){
  curHov=i;
  const s=grid.style;
  if(i==null)['c1','c2','r1','r2'].forEach(k=>s.removeProperty('--'+k));
  else{const L=i%2==0,T=i<2;
    s.setProperty('--c1',L?'5fr':'1fr');s.setProperty('--c2',L?'1fr':'5fr');
    s.setProperty('--r1',T?'3.5fr':'1fr');s.setProperty('--r2',T?'1fr':'3.5fr');}
  cells.forEach((c,j)=>c.classList.toggle('on',j===i));
  hero.classList.toggle('off',i!=null);
  if(i!=null){seen.add(i);if(seen.size==4&&!hijacked){hijacked=true;setTimeout(hijack,900)}}
}
/* After all four are seen: take over hover for a few seconds and show the prompt */
function hijack(){
  if(mode!='grid')return;
  locked=true;document.body.classList.add('lock');hov(null);hero.dataset.s='explore';
  setTimeout(()=>{
    locked=false;document.body.classList.remove('lock');hero.dataset.s='welcome';document.body.classList.add('rh');if(mode!='grid'||!lp)return;
    const el=document.elementFromPoint(lp[0],lp[1]),i=cells.findIndex(c=>c.contains(el));if(i>=0)hov(i);
  },4500);
}
addEventListener('pointermove',e=>{lp=[e.clientX,e.clientY];if(e.pointerType=='mouse')mouse={x:e.clientX/innerWidth*2-1,y:-(e.clientY/innerHeight)*2+1,t:performance.now()}});
/* hover only reacts to real pointer movement, so a cursor parked over the page at load doesn't hide the welcome text */
const hv=e=>{if(mode!='grid'||locked)return;const c=e.target.closest&&e.target.closest('.cell'),i=cells.indexOf(c);if(i>=0&&i!==curHov)hov(i)};
grid.addEventListener('pointermove',hv);grid.addEventListener('pointerdown',hv);
cells.forEach((c,i)=>{
  c.addEventListener('focus',()=>mode=='grid'&&!locked&&hov(i));
});
grid.addEventListener('pointerleave',e=>{if(mode=='grid'&&!locked&&e.pointerType=='mouse')hov(null)});
