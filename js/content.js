/* ============================================================
   Section text: each home square loads its own Markdown file
   - SECTION_FILES  which .md file belongs to which square
   - loadSection(i) fetch + render into that square's .body
   - titleFromHeading(i) first # heading -> the square's label
   ============================================================ */
const SECTION_FILES=['content/section-1.md','content/section-2.md','content/section-3.md','content/section-4.md'];

/* the first top-level heading of the file becomes the square's always-visible label (replacing "[SECTION n]") */
function titleFromHeading(i){
  const body=cells[i].querySelector('.body'),h=body.firstElementChild;
  if(h&&h.tagName=='H1'){cells[i].querySelector('.lab').textContent=h.textContent;h.remove()}
}

function loadSection(i){
  const body=cells[i].querySelector('.body'),file=SECTION_FILES[i];
  fetch(file).then(r=>{if(!r.ok)throw 0;return r.text()})
    .then(t=>{body.innerHTML=md(t);titleFromHeading(i)})
    .catch(()=>{body.innerHTML=md('# SECTION '+(i+1)+'\n\nCould not load `'+file+'`.'+(location.protocol=='file:'?' Browsers block loading files when a page is opened straight from disk: serve the folder instead (for example `python3 -m http.server`).':''))});
}
SECTION_FILES.forEach((_,i)=>loadSection(i));
