/* ============================================================
   Tiny Markdown renderer (no dependencies)
   - md(src)  Markdown text -> safe HTML string
   Supports: # headings, paragraphs, **bold**, *italic*, `code`,
   [links](url), ![images](url), - / 1. lists, > quotes, ---, ``` code ```
   ============================================================ */
const mdEsc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const mdUrl=u=>/^(https?:|mailto:|\/|\.|#|[\w-]+\/|[\w-]+\.\w+$)/i.test(u)&&!/^\s*javascript:/i.test(u)?u:'#';

/* inline: code, images, links, bold, italic */
function mdInline(t){
  const codes=[];
  t=mdEsc(t).replace(/`([^`]+)`/g,(_,c)=>{codes.push(c);return '\u0000'+(codes.length-1)+'\u0000'});
  t=t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,(_,a,u)=>`<img src="${mdUrl(u)}" alt="${a}">`)
     .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,a,u)=>`<a href="${mdUrl(u)}" target="_blank" rel="noopener">${a}</a>`)
     .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
     .replace(/(^|[^*])\*([^*]+)\*/g,'$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g,(_,i)=>'<code>'+codes[i]+'</code>');
}

/* block level */
function md(src){
  const lines=String(src).replace(/\r/g,'').split('\n'),out=[];let i=0;
  while(i<lines.length){
    const l=lines[i];
    if(!l.trim()){i++;continue}
    let m;
    if(/^```/.test(l)){const b=[];i++;while(i<lines.length&&!/^```/.test(lines[i]))b.push(lines[i++]);i++;out.push('<pre><code>'+mdEsc(b.join('\n'))+'</code></pre>');continue}
    if(m=l.match(/^(#{1,4})\s+(.*)$/)){out.push(`<h${m[1].length}>${mdInline(m[2])}</h${m[1].length}>`);i++;continue}
    if(/^(-{3,}|\*{3,})\s*$/.test(l)){out.push('<hr>');i++;continue}
    if(/^>\s?/.test(l)){const b=[];while(i<lines.length&&/^>\s?/.test(lines[i]))b.push(lines[i++].replace(/^>\s?/,''));out.push('<blockquote>'+mdInline(b.join(' '))+'</blockquote>');continue}
    if(/^\s*([-*+]|\d+\.)\s+/.test(l)){const ord=/^\s*\d+\./.test(l),b=[];
      while(i<lines.length&&/^\s*([-*+]|\d+\.)\s+/.test(lines[i]))b.push('<li>'+mdInline(lines[i++].replace(/^\s*([-*+]|\d+\.)\s+/,''))+'</li>');
      out.push((ord?'<ol>':'<ul>')+b.join('')+(ord?'</ol>':'</ul>'));continue}
    const b=[];while(i<lines.length&&lines[i].trim()&&!/^(#{1,4}\s|```|>|\s*([-*+]|\d+\.)\s+|-{3,}\s*$)/.test(lines[i]))b.push(lines[i++]);
    out.push('<p>'+mdInline(b.join(' '))+'</p>');
  }
  return out.join('\n');
}
