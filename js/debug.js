/* ============================================================
   Debug mode (toggle with Alt + P, remembered in this browser)
   - debug        true while debug mode is on
   - setDebug(on) switch it; shows/hides the dev buttons, messages, editor access, return sign
   - applyDebug() sync the page with the flag (body.debug class)
   Visitors never see any of these unless they know the shortcut.
   ============================================================ */
let debug=false;try{debug=localStorage.getItem('pf_debug')=='1'}catch(e){}
function applyDebug(){document.body.classList.toggle('debug',debug)}
function setDebug(on){
  debug=on;try{localStorage.setItem('pf_debug',on?'1':'0')}catch(e){}
  applyDebug();if(!on&&typeof editorOpen!='undefined'&&editorOpen)closeEditor();
  toast('DEBUG MODE '+(on?'ON':'OFF'),true)}
addEventListener('keydown',e=>{if(e.altKey&&e.code=='KeyP'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)setDebug(!debug)}},true);
