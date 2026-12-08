/* ============================================================
   Editor lock: opened directly (not from the portfolio's debug mode) it shows a locked screen.
   Turn debug mode on with Alt + P on the portfolio page, then open the editor again.
   (This only hides the editor; static hosting cannot truly protect a file.)
   ============================================================ */
(function(){
  let ok=false;try{ok=localStorage.getItem('pf_debug')=='1'}catch(e){}
  if(window.parent!==window||ok)return;
  const d=document.createElement('div');
  d.style.cssText='position:fixed;inset:0;z-index:999;background:#2b2b32;color:#fff;display:grid;place-items:center;text-align:center;padding:2rem;font:.7rem/2 "Press Start 2P",monospace';
  d.textContent='LEVEL EDITOR LOCKED. OPEN THE PORTFOLIO AND PRESS ALT+P TO ENABLE DEBUG MODE.';
  document.body.appendChild(d);
})();
