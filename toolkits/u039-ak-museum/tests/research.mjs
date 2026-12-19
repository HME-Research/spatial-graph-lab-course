import { space } from '../lib/space.ts';
import depth from '../algorithms/spatial-depth.ts';
import { candidates } from '../lib/movement.ts';
import toolkit from '../toolkit.ts';
import entrance from '../functions/entrance.ts';
import gallery from '../functions/gallery.ts';
import corridor from '../functions/corridor.ts';
import atrium from '../functions/atrium.ts';
import landing from '../functions/landing.ts';
import boh from '../functions/boh.ts';
import toilet from '../functions/toilet.ts';
import optimise from '../algorithms/add-optimal.ts';
import circulation from '../algorithms/circulation-effort.ts';
import adaptability from '../algorithms/multi-exhibition.ts';
import viewer from '../algorithms/partition-viewer.ts';

function check(ok, name) {
  if (!ok) throw new Error(name);
}

function summary(repeats, revisits, steps) {
  return `Minimum Repeated Connections: ${repeats}\u2028Gallery Revisits: ${revisits}\u2028Tour Steps: ${steps}\u2028Search complete.`;
}

// The entrance shares a long wall with four galleries in a row.
function layout(n = 4) {
  const nodes = Array.from({length:n+1}, (_,i) => ({
    id:i+1, function:i ? 'gallery' : 'entrance', custom:{},
    position:i ? [i-1,1,0] : [0,0,0], size:[i ? 1 : n,1,1],
  }));
  const edges = nodes.slice(1).map(({id}) => ({
    id:id-1, source:id-1, target:id, custom:{}, relationship:'access',
  }));
  return {
    design:{nodes, edges}, inputs:[], customFields:{edges:[]},
    nodeCustom:id => ({...nodes[id-1].custom}),
    edgeCustom:id => edges.find(e => e.id === id).custom,
    touches:(a,b) => a === 1 || b === a+1,
    canRelate:(a,b) => !edges.some(e => e.source === a && e.target === b),
    metrics:{value:(key,id) => key === 'actual-area' ? nodes[id-1].size[0]*9 : 'direct'},
  };
}
function run(ctx,priority,minimum = 0) {
  return optimise.run({...ctx,params:{priority,minimum}});
}

// Check the actual definitions, including the retained staircase ID.
const functions=[entrance,gallery,corridor,atrium,landing,boh,toilet];
check(functions.map(f=>f.id).join()==='entrance,gallery,corridor,atrium,landing,boh,toilet','function IDs');
check(functions.map(f=>Number(f.custom.sharedCirculation.default)).join()==='1,0,1,1,1,0,0','function defaults');
check(Object.keys(toolkit.custom.nodes).sort().join()==='exhibitionStatus,sharedCirculation' &&
  Object.keys(toolkit.custom.edges).join()==='walkable' && toolkit.custom.nodes.sharedCirculation.default===false &&
  toolkit.custom.nodes.exhibitionStatus.default==='Temporary' && toolkit.custom.edges.walkable.default===true,'schema');

// E–service–G–G with a second entrance door to the last gallery for the exhibition test.
for (const service of [boh,toilet]) {
  const ctx=layout(3);
  const [e,s,g,h]=ctx.design.nodes;
  e.custom.sharedCirculation=false;
  s.function=service.id;
  g.custom.sharedCirculation=true;
  h.custom.sharedCirculation=false;
  check(depth.run({...ctx,functions,inputs:[1]}).nodeValues[4]===3,'all rooms in depth');
  check(circulation.run(ctx).text.includes('Unreachable galleries: 3, 4'),'filtered reachability');
  const walls={...ctx,touches:()=>true};
  check(candidates(walls).map(d=>d.source+'-'+d.target).join()==='1-3,1-4','service excluded');
  s.custom.sharedCirculation=true;
  check(candidates(walls).length===3 && circulation.run(ctx).text.startsWith('Minimum Repeated Connections: 3'),'override and required galleries');
  ctx.design.edges.push({id:4,source:1,target:4,relationship:'access',custom:{}});
  const view=()=>viewer.run({...ctx,inputs:[2,1,9]});
  const count=()=>adaptability.run({...ctx,inputs:[9]});
  check(count().value===1 && view().value===1 && circulation.run(ctx).text.startsWith('Minimum Repeated Connections: 0'),'shared independent access');
  s.custom.sharedCirculation=false;
  check(count().value===0 && !view().value && circulation.run(ctx).text.startsWith('Minimum Repeated Connections: 2'),'gallery cannot serve as shared path');
  check(space(ctx).gallery === 18 && space(ctx).total === 54,'service area retained');
  const plan=run(ctx,'Adaptability',9);
  check(plan.operations[0]?.target===3 && plan.operations[0].relationship==='access','repair independent access');
  s.function='corridor';
  check(count().value===0,'private corridor override');
  delete s.custom.sharedCirculation;
  check(count().value===1,'public corridor default');
  const link=ctx.design.edges[2];
  link.relationship='open';
  check(count().value===0 && !view().value,'walkable Open prevents splitting');
  link.custom.walkable=false;
  check(count().value===1 && view().value===1,'visual Open ignored');
  link.custom.walkable=true;
  const metrics=ctx.metrics;
  ctx.metrics={value:(key,id)=>key==='resolution-status' && id===3?'unresolved':metrics.value(key,id)};
  check(count().value===1 && view().value===1,'unresolved Open ignored');
}

// N/A belongs to non-gallery rooms. The project-wide enum can still be selected on a gallery.
for (const fn of functions) {
  const status = fn.custom.exhibitionStatus;
  check(status.values.join() === 'Temporary,Permanent,N/A' &&
    status.default === (fn.id==='gallery'?'Temporary':'N/A'),fn.id+' exhibition status');
}
const classified=layout();
const results=()=>[adaptability.run(classified),viewer.run({...classified,inputs:[2,1,0]}),
  run(classified,'Adaptability'),run(classified,'Circulation'),circulation.run(classified)];
const legacy=JSON.stringify(results());
classified.design.nodes[0].custom.exhibitionStatus='N/A';
classified.design.nodes[1].custom.exhibitionStatus='Temporary';
check(JSON.stringify(results())===legacy,'explicit Temporary and non-gallery N/A preserve results');
classified.design.nodes[1].custom.exhibitionStatus='N/A';
const [analysis,view,proposal,statusDoor,network]=results();
check([analysis.text,view.text,proposal.summary].every(t=>t.includes('Gallery 2') && t.includes('Temporary or Permanent'))
  && !proposal.operations.length && analysis.value===undefined && view.value===undefined,'reject unclassified gallery');
check(JSON.stringify([statusDoor,network])===JSON.stringify(JSON.parse(legacy).slice(3)),'circulation independent of status');

// Compare all priorities on the same unchanged graph.
const base = layout();
const original = JSON.stringify(base.design);
const branches=layout();
branches.design.edges.splice(1,3,{id:2,source:1,target:3,custom:{}});
const depths=depth.run({...branches,functions,inputs:[1]});
check(depths.value===1 && depths.text==='Maximum Depth: 1 step\u2028Unreachable Rooms: 2\u2028Deepest Rooms: Gallery 2, Gallery 3','depth headline and ties');
check(depth.run({...branches,functions,inputs:[4]}).value===0,'zero depth headline');
check(depth.run({...branches,functions,inputs:[]}).text==='Select a starting space.','missing start');
const one = run(base,'Circulation');
const two = run(base,'Adaptability');
check(!('maximum' in optimise.parameters),'no maximum input');
check(one.operations.length === 1 && one.operations[0].target === 5, 'shortest intervention for circulation');
check(two.operations.length === 1 && two.operations[0].target===5, 'one best door');
check(JSON.stringify(base.design) === original, 'no mutation');
const areas = space(base);
check(areas.gallery === 36 && areas.total === 72 && areas.ratio === '50.0%', 'built area ratio');
check(!/floor area|all rooms/i.test(adaptability.run(base).text), 'hide floor area metrics');

// Apply each returned edge to a fresh in-memory graph and recount.
function apply(plan) {
  const ctx = layout();
  for (const edge of plan.operations) {
    check(edge.op === 'add-edge' && edge.relationship === 'access', 'valid operation');
    check(ctx.touches(edge.source,edge.target) && ctx.canRelate(edge.source,edge.target), 'unique wall');
    ctx.design.edges.push({...edge,id:ctx.design.edges.length+1,custom:{}});
  }
  return ctx;
}
const loop = apply(one);
check(circulation.run(loop).text === summary(0,0,5), 'revisit-free');
check(!run(loop,'Circulation').operations.length, 'already zero');
check(adaptability.run(loop).text.includes('Maximum Feasible Exhibitions (2–4): 2'), 'two exhibitions');
const next = run(loop,'Adaptability');
check(next.summary.includes('max exhibitions 3'), 'two to three');
check(adaptability.run(apply(two)).value===3,'one-door recount');
const again=apply(two);
for(let i=0;i<2;i++){
  const plan=run(again,'Adaptability');
  check(plan.operations.length===1,'manual repeat adds one');
  again.design.edges.push({...plan.operations[0],id:again.design.edges.length+1,custom:{}});
}
check(adaptability.run(again).value===7 && !run(again,'Adaptability').operations.length,'no more walls');

// Use the identical threshold in the analysis, viewer and optimisation.
check(adaptability.run({...loop,inputs:[18]}).value === 1, 'area threshold');
const pattern = viewer.run({...loop,inputs:[2,1,18]});
check(pattern.text.includes('Pattern 1/1') && !pattern.text.includes('m²'), 'filtered viewer');
check(!run(loop,'Adaptability',18).operations.length, 'no extra valid splits');
loop.metrics.value = key => key === 'actual-area' ? null : 'direct';
check(space(loop).ratio === 'N/A' && !adaptability.run(loop).text.includes('N/A'), 'missing measurement');
check(adaptability.run({...loop,inputs:[1]}).text.includes('Gallery area missing'), 'warn when minimum requires area');
check(!run(loop,'Adaptability',1).operations.length, 'cannot enforce missing measurement');

// Check defaults, permissions, project overrides and incomplete searches.
const fixed = layout();
fixed.design.edges.slice(1).forEach(e => e.relationship = 'open');
check(!run(fixed,'Adaptability').operations.length, 'fixed edges');
fixed.customFields.edges.push({key:'walkable',default:false});
check(!run(fixed,'Circulation').operations.length, 'project defaults');
const dense = layout(19);
for (let i=3;i<=20;i++) dense.design.edges.push({id:20+i,source:1,target:i,custom:{}});
const longTie=depth.run({...dense,functions,inputs:[1]});
check(longTie.text.includes('Gallery') && longTie.text.endsWith('20') && longTie.text.length<=300,'deepest gallery labels');
// All 18 cut positions are available. Choose one, two or three of them.
check(adaptability.run(dense).value===18+153+816,'19-gallery chain completes');
const manyDoors = layout(19);
const limited = run(manyDoors,'Adaptability');
check(!limited.operations.length && limited.summary.includes('incomplete after 2 of 18'),'shared budget protects incomplete proposals');

// A dense graph exceeds the edge-aware state limit.
for(let a=2;a<=20;a++) for(let b=a+2;b<=20;b++)
  dense.design.edges.push({id:100+a*20+b,source:a,target:b,custom:{}});
const capped = run(dense,'Circulation');
check(!capped.operations.length && capped.summary.includes('Baseline: Search incomplete.') && capped.summary.includes('limit reached'),'circulation limit');

// The first wall closes a triangle. The second opens a large optional component.
// Failure on that later trial must discard the provisional winning door.
const partial=layout(19);
partial.design.nodes.slice(3).forEach(n=>n.function='corridor');
partial.design.edges.splice(2);
for(let a=4;a<=20;a++) for(let b=a+1;b<=20;b++)
  partial.design.edges.push({id:100+a*20+b,source:a,target:b,custom:{}});
partial.touches=(a,b)=>a===1 && (b===3 || b===4);
const rejected=run(partial,'Circulation');
check(!rejected.operations.length && rejected.summary.includes('1 of 2 locations completed') && rejected.summary.includes('limit reached'),'discard provisional door');

// A chain requires three revisits. Common spaces receive no gallery colour.
const chain = circulation.run(base);
check(chain.text === summary(4,3,8), 'chain revisits');
check(chain.highlightEdges.length === 4 && chain.nodeValues[1] === undefined, 'route highlights');
check([2,3,4,5].map(id => chain.nodeValues[id]).join() === '2,2,2,1', 'visit colours');
check(one.summary.includes('Before: 4 repeated traversals') && one.summary.includes('After: 0 repeated traversals'), 'chain scores agree');
check(!/sequence|m²|wall/i.test(chain.text) && !/Gallery .*all rooms/.test(two.summary) &&
  !adaptability.run(base).text.includes('Net walls'), 'display scope');

// Check gallery-facing wall loss in the selected proposals across all priorities.
check(one.summary.includes('1–5: 2.20 m². Total: 2.20 m²'), 'one gallery face');
check(two.summary.includes('1–5: 2.20 m². Total: 2.20 m²'),'adaptability door loss');
const internal = layout();
internal.touches = (a,b) => a === 2 && b === 5;
check(run(internal,'Circulation').summary.includes('2–5: 4.40 m². Total: 4.40 m²'), 'two gallery faces');
const shared = layout();
shared.design.nodes[3].function = 'corridor';
shared.touches = (a,b) => a === 1 && b === 4;
check(run(shared,'Circulation').summary.includes('1–4: 0.00 m². Total: 0.00 m²'), 'no gallery faces');

// A five-step loop avoids the revisit on the shorter four-step tour.
const trade = layout();
trade.design.nodes[3].function = 'landing';
trade.design.nodes[4].function = 'corridor';
trade.design.edges.push({id:5,source:5,target:1,custom:{}});
const direct = circulation.run(trade);
check(direct.text === summary(0,0,5) && direct.highlightEdges.length === 5, 'repeats first');
trade.design.edges.push({id:6,source:3,target:1,custom:{}});
const shorter = circulation.run({...trade, inputs:[2]});
check(shorter.text === summary(0,0,3) && shorter.highlightEdges.length === 0, 'no repeats to highlight');

// A single gallery beyond common rooms has no gallery revisits but repeats every link.
const spur = layout(3);
spur.design.nodes[1].function = 'corridor';
spur.design.nodes[2].function = 'landing';
const out = circulation.run(spur);
check(out.text === summary(3,0,6), 'common spaces');
check(out.value === 3 && out.highlightEdges.length === 3, 'numeric headline retains network');
const door = run(spur,'Circulation');
check(door.operations[0]?.target === 4 && door.summary.includes('After: 0 repeated traversals'), 'zero revisits can improve');

// One shared approach leads to a gallery loop. Only the approach repeats.
const approach = layout();
approach.design.nodes[1].function = 'corridor';
approach.design.edges.push({id:5,source:5,target:2,custom:{}});
const mixed = circulation.run({...approach, inputs:[2]});
const complete = circulation.run({...approach, inputs:[1]});
check(JSON.stringify(complete) === JSON.stringify(circulation.run(approach)), 'complete tour by default');
check(complete.highlightEdges.length === 5, 'all five tour connections highlighted');
check(JSON.stringify({...complete, highlightEdges:mixed.highlightEdges}) === JSON.stringify(mixed),
  'only the edge highlights change between modes');
check(mixed.text === summary(1,0,6) && mixed.highlightEdges.join() === '1', 'only repeated edge highlighted');
approach.design.edges.reverse();
check(circulation.run(approach).text === mixed.text, 'stable network across input order');

// One run cannot take the shorter two-door shortcut.
const singleDoor = run(approach,'Circulation');
check(singleDoor.summary.includes('After: 0 repeated traversals, 0 gallery revisits, 5 steps'), 'single door route');
check(singleDoor.operations.length===1,'one opening only');

// Two triangles share gallery 2. Completing a longer bypass saves a gallery revisit.
const bypass = layout(6);
bypass.design.nodes.slice(5).forEach(n => n.function = 'corridor');
bypass.design.edges.splice(0,6,...[[1,2],[2,3],[3,1],[2,4],[4,5],[5,2],[3,6],[6,7]]
  .map(([source,target],i)=>({id:i+1,source,target,custom:{}})));
bypass.touches = (a,b) => a===4 && b===7;
check(circulation.run(bypass).text === summary(0,1,6),'two loops');
const bypassPlan = run(bypass,'Circulation');
check(bypassPlan.operations.length===1 && bypassPlan.summary.includes('After: 0 repeated traversals, 0 gallery revisits, 7 steps'),'revisits before steps');
bypass.design.edges.push({...bypassPlan.operations[0],id:9,custom:{}});
check(circulation.run(bypass).text === summary(0,0,7),'applied bypass');
const shortcut = layout();
shortcut.design.nodes.slice(3).forEach(n=>n.function='corridor');
shortcut.design.edges.push({id:5,source:5,target:1,custom:{}});
check(run(shortcut,'Circulation').operations[0]?.target===3,'steps alone can improve');
check(run(trade,'Circulation').operations.length===0,'shortest zero-repeat solution');
check(optimise.parameters.priority.values.join()==='Circulation,Adaptability','two priorities only');

// All six consecutive galleries have an independent door to the entrance.
function mark(ctx,...ids) {
  for (const n of ctx.design.nodes) n.custom.exhibitionStatus = ids.includes(n.id) ? 'Permanent' : 'Temporary';
}
const six = layout(6);
for (let target=3;target<=7;target++) six.design.edges.push({id:10+target,source:1,target,custom:{}});
check(adaptability.run(six).value===25,'legacy 5 + 10 + 10');
const temporaryView=viewer.run({...six,inputs:[4,1,0]});
for(const result of [temporaryView,adaptability.run(six)]) {
  check([...new Set(Object.values(result.nodeValues))].sort().join()==='TA,TB,TC,TD','short temporary labels');
}
check(temporaryView.text.includes('Temporary D:'),'full temporary summary');
mark(six,1);
check(adaptability.run(six).value===25,'ignore status outside galleries');
mark(six,2,3);
const fixedGroup = adaptability.run(six);
check(fixedGroup.value===7 && fixedGroup.text.includes('4 Exhibitions (1P+3T): 3'),'fixed 1 + 3 + 3');
for (const [k,count] of [[2,1],[3,3],[4,3]]) {
  for(let index=1;index<=count;index++) {
    const v=viewer.run({...six,inputs:[k,index,0]});
    check(v.text.includes('Pattern '+index+'/'+count) && v.text.includes('Permanent:') && v.text.includes('Temporary A:') && v.nodeValues[2]==='P' &&
      v.nodeValues[3]==='P' && [4,5,6,7].every(i=>/^T[ABC]$/.test(v.nodeValues[i])),'fixed viewer');
    if(k===4 && index===1) check(JSON.stringify(v.nodeValues)===JSON.stringify(fixedGroup.nodeValues),'same example');
  }
}
function invalid(reason,minimum=0) {
  const a=adaptability.run({...six,inputs:[minimum]});
  check(a.value===0 && a.text.includes(reason) && viewer.run({...six,inputs:[2,1,minimum]}).text.includes(reason),reason);
}
invalid('below minimum',19);
six.design.edges[2].relationship='open';
invalid('walkable Open');
six.design.edges[2].relationship='access';
mark(six,2,4);
invalid('disconnected');
mark(six,3,4);
six.design.edges.filter(e=>e.source===1 && [3,4].includes(e.target)).forEach(e=>e.custom.walkable=false);
invalid('no independent');
mark(six,2,3,4,5,6,7);
check(adaptability.run(six).value===0,'no temporary galleries');

// Two eligible doors tie on adaptability. Smaller IDs win even though the far door improves circulation more.
const tie = layout();
mark(tie,2,3);
const selectedDoor=run(tie,'Adaptability',18);
check(selectedDoor.operations[0]?.target===4 && selectedDoor.summary.includes('max exhibitions 2, 1 configurations'),'ID tie without circulation');
const applied=apply(selectedDoor);
mark(applied,2,3);
check(adaptability.run({...applied,inputs:[18]}).value===1,'same fixed group and minimum');
check(!run(tie,'Adaptability',19).operations.length,'permanent too small');
check(run(tie,'Circulation',19).operations[0].target===5,'independent circulation score');
check(!run(applied,'Adaptability',18).operations.length,'equal metrics give no change');

// Time a complete 20-room search over six eligible doors, one trial per door.
const bench=layout(19);
bench.design.nodes.slice(15).forEach(n=>n.function='corridor');
bench.touches=(a,b)=>a===1 && b>=10 && b<=15;
for(const priority of ['Circulation','Adaptability']){
  const times=[];
  for(let i=0;i<6;i++){
    const start=performance.now();
    const plan=run(bench,priority);
    if(i) times.push(performance.now()-start);
    check(plan.operations.length>0,plan.summary);
  }
  console.log(priority,'20 rooms, 6 doors, median ms',times.sort((a,b)=>a-b)[2].toFixed(2));
}
console.log('Research alignment passed');
