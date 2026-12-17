// Build a compact diagram model. No project text is inserted as markup.
export function diagram(design, model, data) {
  const rooms = [...design.nodes].sort((a,b) => a.id - b.id);
  const labels = { gallery:'Gallery', entrance:'Entrance', landing:'Staircase', corridor:'Corridor', atrium:'Atrium' };
  const placed = rooms.every(r => r.position?.length === 3 && r.position.every(Number.isFinite));
  const levels = placed ? [...new Set(rooms.map(r => r.position[2]))].sort((a,b) => a-b) : [];
  const nodes = rooms.map((r,i) => {
    const angle = 2 * Math.PI * i / rooms.length;
    const label = labels[r.function] ?? r.function;
    if (!placed) return { id:r.id, label, x:Math.cos(angle), y:Math.sin(angle), level:0 };
    const [x,y,z] = r.position;
    return { id:r.id, label, x:x + (r.size?.[0] ?? 0)/2, y:y + (r.size?.[1] ?? 0)/2, level:z };
  });

  // Separate storeys horizontally. Preserve relative plan positions within each.
  const extent = key => {
    const values = nodes.map(n => n[key]);
    return [Math.min(...values), Math.max(...values)];
  };
  const [x0,x1] = extent('x'), [y0,y1] = extent('y');
  const panel = 480 / Math.max(1, levels.length);
  const scale = Math.min((panel-50)/(x1-x0 || 1), 220/(y1-y0 || 1));
  for (const n of nodes) {
    const column = placed ? levels.indexOf(n.level) : 0;
    n.x = Math.round(panel*(column+0.5) + (n.x-(x0+x1)/2)*scale);
    n.y = Math.round(201 - (n.y-(y0+y1)/2)*scale);
  }

  const edges = model.edges.map(({id,source,target}) => ({id,source,target}));
  const patterns = data.rows.flatMap(r => r.patterns.map((p,i) =>
    ({...p, k:r.k, index:r.truncated ? null : i+1})));
  const warnings = data.rows.filter(r => !r.complete || r.truncated)
    .map(r => r.k + (r.complete ? ' exhibitions: sample only' : ' exhibitions: incomplete search'));
  return { nodes, edges, levels, patterns, warnings };
}

// Self-contained SVG, shared by the printable sheet and interactive preview.
export function sheet(model, list, title) {
  const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const colours = ['#146653','#315d99','#944971','#966017'];
  const columns = Math.min(3, Math.max(1,list.length));
  const width = columns*500+40;
  const height = Math.ceil(list.length/columns)*420+138;
  const nodes = new Map(model.nodes.map(n => [n.id,n]));
  const parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" font-family="Arial, sans-serif" fill="#203436">'];
  function text(x,y,content,size=13,extra='') {
    parts.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" '+extra+'>'+escape(content)+'</text>');
  }
  parts.push('<rect width="100%" height="100%" fill="#f4f4ef"/>');
  text(30,34,'DESIGNING FOR CHANGE',14,'font-weight="bold" letter-spacing="2"');
  text(30,62,title,20,'font-weight="bold"');
  text(30,86,'Grey = shared    /    Red dashed = close    /    Only walkable links shown',13);
  text(30,107,model.warnings.join(' · ') || (model.levels.length ? 'Room centres by base level' : 'Schematic layout · positions unavailable'),12);
  for (const [i,p] of list.entries()) {
    parts.push('<g transform="translate('+(30+i%columns*500)+' '+(124+Math.floor(i/columns)*420)+')">');
    parts.push('<rect width="480" height="400" rx="10" fill="white" stroke="#d8deda"/>');
    text(18,26,p.k+' exhibitions   /   '+(p.index ? 'Pattern '+p.index : 'Sample')+'   /   '+p.sizes.join(' + '),17,'font-weight="bold"');
    text(18,48,p.cuts.length+' closures',13);
    model.levels.forEach((z,j) => text((j+0.5)*480/model.levels.length,69,'L'+z,11,'text-anchor="middle"'));
    for (const e of model.edges) {
      const a=nodes.get(e.source), b=nodes.get(e.target), cut=p.cuts.includes(e.id);
      parts.push('<line data-edge="'+e.id+'" x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" '+
        (cut ? 'stroke="#cc382a" stroke-width="4" stroke-dasharray="7 4"' : 'stroke="#8d9b9e" stroke-width="2"')+
        '><title>Edge '+e.id+(cut ? ' · close' : '')+'</title></line>');
    }
    for (const n of model.nodes) {
      const group=p.groups.findIndex(g => g.includes(n.id));
      const name=group<0 ? n.label : 'Gallery '+ 'ABCD'[group];
      parts.push('<circle data-room="'+n.id+'" data-group="'+group+'" cx="'+n.x+'" cy="'+n.y+'" r="15" fill="'+(colours[group] ?? '#606b73')+'"/>');
      text(n.x,n.y+5,n.id,14,'text-anchor="middle" fill="white" font-weight="bold"');
      text(n.x,n.y+28,name,11,'text-anchor="middle" paint-order="stroke" stroke="white" stroke-width="3"');
    }
    const lines = ['Close edges: '+(p.cuts.join(', ') || 'none')];
    const words = lines[0].split(' ');
    let line = '', y = 364;
    for (const word of words) {
      if (line.length+word.length>65) { text(18,y,line,12); y+=15; line=''; }
      if (y>394) { text(442,390,'…'); break; }
      line+=word+' ';
    }
    if (y<=394) text(18,y,line,12);
    parts.push('</g>');
  }
  parts.push('</svg>');
  return parts.join('');
}


// Generate only the current page of diagrams, even when thousands of patterns exist.
export function html(model) {
  const safe = JSON.stringify(model).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Designing for Change · Exhibition patterns</title>
<style>
body{margin:0;background:#f4f4ef;color:#203436;font:15px Arial,sans-serif}
main{max-width:1420px;margin:auto;padding:2vw}nav{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
button,select{padding:9px;border:1px solid #adbbb3;border-radius:5px;background:white;color:inherit}
button{cursor:pointer;background:#146653;color:white}button:disabled{opacity:.45}
svg{display:block;width:100%;height:auto}#single{max-width:640px;margin:auto}
#grid svg>g{cursor:pointer}#grid svg>g:hover rect{stroke:#146653;stroke-width:3}
#details{text-align:center;line-height:1.6}#pages{justify-content:center;margin:20px}
@media print{nav,#single,#details{display:none}main{padding:0}svg{max-height:95vh} @page{size:landscape;margin:8mm}}
</style><main>
<nav><label>Exhibitions <select id="k"><option value="">All</option><option>2</option><option>3</option><option>4</option></select></label>
<label>Sizes <select id="size"></select></label>
<label>Order <select id="sort"><option>Pattern</option><option>Fewest closures</option><option>Most closures</option></select></label>
<button id="prev">Previous</button><output id="counter"></output><button id="next">Next</button><button onclick="window.print()">Print grid</button></nav>
<div id="single"></div><p id="details"></p><div id="grid"></div>
<nav id="pages"><button id="back">Previous page</button><button id="forward">Next page</button></nav></main>
<script>
const model=${safe};
${sheet.toString()}
const el=id=>document.getElementById(id);
let list=[],at=0;
function render(){
 const p=list[at], start=Math.floor(at/6)*6;
 el('counter').textContent=(p?at+1:0)+' / '+list.length;
 el('prev').disabled=at===0;el('next').disabled=at+1>=list.length;
 el('back').disabled=start===0;el('forward').disabled=start+6>=list.length;
 el('single').innerHTML=p?sheet(model,[p],'Selected configuration'):'';
 el('details').textContent=p?p.groups.map((g,i)=>'Exhibition '+'ABCD'[i]+' — '+g.join(', ')).join('  ·  ')+'  |  Close edges — '+(p.cuts.join(', ')||'none'):'';
 el('grid').innerHTML=sheet(model,list.slice(start,start+6),p?'Patterns '+(start+1)+'–'+Math.min(start+6,list.length)+' of '+list.length:'No matching patterns');
 el('grid').querySelectorAll('svg>g').forEach((g,i)=>g.onclick=()=>{at=start+i;render();el('single').scrollIntoView()});
}
function filter(reset){
 list=model.patterns.filter(p=>!el('k').value||p.k===Number(el('k').value));
 if(reset){el('size').replaceChildren(new Option('All',''));for(const s of new Set(list.map(p=>p.sizes.join('+'))))el('size').add(new Option(s,s))}
 if(el('size').value)list=list.filter(p=>p.sizes.join('+')===el('size').value);
 const order=el('sort').selectedIndex;
 if(order)list.sort((a,b)=>(order===1?1:-1)*(a.cuts.length-b.cuts.length));
 at=0;render()
}
el('prev').onclick=()=>{at--;render()};el('next').onclick=()=>{at++;render()};
el('back').onclick=()=>{at=Math.floor(at/6)*6-6;render()};el('forward').onclick=()=>{at=Math.floor(at/6)*6+6;render()};
el('k').onchange=()=>filter(true);el('size').onchange=el('sort').onchange=()=>filter(false);filter(true)
</script></html>`;
}
