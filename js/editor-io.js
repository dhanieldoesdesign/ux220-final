/* ============================================================
   Files, JSON overlay, messages to the portfolio page, startup
   - send(type)  Test / Upload to portfolio
   ============================================================ */
/* ---------- file / json / portfolio ---------- */
$('#name').addEventListener('input',e=>{S.name=e.target.value;save()});
$('#new').onclick=()=>{if(S.items.length&&!confirm('Start a new level? Unsaved changes will be lost.'))return;load({name:'my level',items:[]})};
$('#undo').onclick=undo;
$('#sim').onclick=()=>{sim=!sim;$('#sim').setAttribute('aria-pressed',sim);if(!sim)pressed.clear();simSt.clear();draw()};
$('#open').addEventListener('change',e=>{const f=e.target.files[0];if(f)f.text().then(t=>{try{load(JSON.parse(t))}catch(x){alert('That file is not a level.')}});e.target.value=''});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)f.text().then(t=>{try{load(JSON.parse(t))}catch(x){alert('That file is not a level.')}})});
$('#save').onclick=async()=>{
  const t=JSON.stringify(exportObj(),null,1),fn=(S.name.replace(/[^A-Za-z0-9._-]+/g,'-')||'level')+'.json';
  try{const dl=window.claude&&await claude.use('downloads');
    if(dl){await dl.save({filename:fn,data:new Blob([t],{type:'application/json'})});return}}catch(e){if(e&&e.code=='declined')return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=fn;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}catch(e){$('#json').click()}};
$('#json').onclick=()=>{$('#ta').value=JSON.stringify(exportObj(),null,1);$('#ov').hidden=false;$('#ta').focus()};
$('#ovClose').onclick=()=>$('#ov').hidden=true;
$('#ovApply').onclick=()=>{try{load(JSON.parse($('#ta').value));$('#ov').hidden=true}catch(x){alert('That JSON is not a level.')}};
$('#ovCopy').onclick=()=>{const t=$('#ta');t.select();try{navigator.clipboard.writeText(t.value).catch(()=>document.execCommand('copy'))}catch(x){try{document.execCommand('copy')}catch(y){}}};
/* the portfolio page hosts this editor in an overlay and listens for these messages */
const send=type=>{if(framed)parent.postMessage({type,json:JSON.stringify(exportObj())},'*')};
$('#test').onclick=()=>send('level-test');$('#up').onclick=()=>send('level-upload');
$('#back').onclick=()=>parent.postMessage({type:'editor-close'},'*');
if(framed)$('#back').hidden=false;
else[$('#test'),$('#up')].forEach(b=>{b.disabled=true;b.title='Open the editor from the portfolio page (press E there) to use this'});

/* ---------- start ---------- */
try{const t=localStorage.getItem('editor_level');if(t)load(JSON.parse(t));else load({name:'my level',items:[]})}catch(e){load({name:'my level',items:[]})}
setTool('block');fit();
if(framed)parent.postMessage({type:'editor-ready'},'*');
