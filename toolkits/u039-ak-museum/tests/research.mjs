import optimise from '../algorithms/add-optimal.ts';
import circulation from '../algorithms/circulation-effort.ts';
import adaptability from '../algorithms/multi-exhibition.ts';
import viewer from '../algorithms/partition-viewer.ts';

function check(ok, name) {
  if (!ok) throw new Error(name);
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
    nodeCustom:id => ({connectable:true, ...nodes[id-1].custom}),
    edgeCustom:id => edges.find(e => e.id === id).custom,
    touches:(a,b) => a === 1 || b === a+1,
    canRelate:(a,b) => !edges.some(e => e.source === a && e.target === b),
    metrics:{value:(key,id) => key === 'actual-area' ? nodes[id-1].size[0]*9 : 'direct'},
  };
}
function run(ctx,priority,maximum = '2',minimum = 0) {
  return optimise.run({...ctx,params:{priority,maximum,minimum}});
}

// Compare all priorities on the same unchanged graph.
const base = layout();
const original = JSON.stringify(base.design);
const one = run(base,'Circulation');
const two = run(base,'Adaptability');
const three = run(base,'Adaptability','3');
check(one.operations.length === 1 && one.operations[0].target === 5, 'shortest intervention for circulation');
check(two.operations.length === 2 && three.operations.length === 3, 'different capacities');
check(run(base,'Minimum Intervention').operations.length === 1, 'both improve');
check(run(base,'Minimum Intervention','2',30).operations.length === 0, 'no joint gain');
check(JSON.stringify(base.design) === original, 'no mutation');
check(adaptability.run(base).text.includes('Gallery 36 / all rooms 72 m² (50.0%)'), 'built area ratio');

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
check(circulation.run(loop).value === 0 && circulation.run(loop).text.includes('Tour Steps: 5. Gallery Revisits: 0.'), 'revisit-free');
check(!run(loop,'Circulation').operations.length, 'already zero');
check(adaptability.run(loop).text.includes('feasible: 2'), 'two exhibitions');
const next = run(loop,'Adaptability','1');
check(next.summary.includes('max exhibitions 3'), 'two to three');
check(adaptability.run(apply(two)).value === 5 && adaptability.run(apply(three)).value === 7, 'recount');
check(!run(apply(three),'Adaptability').operations.length, 'no more walls');

// Use the identical threshold in the analysis, viewer and optimisation.
check(adaptability.run({...loop,inputs:[18]}).value === 1, 'area threshold');
const pattern = viewer.run({...loop,inputs:[2,1,18]});
check(pattern.text.includes('Pattern 1/1') && !pattern.text.includes('m²'), 'filtered viewer');
check(!run(loop,'Adaptability','3',18).operations.length, 'no extra valid splits');
loop.metrics.value = key => key === 'actual-area' ? null : 'direct';
check(adaptability.run(loop).text.includes('N/A'), 'missing measurement');
check(!run(loop,'Adaptability','2',1).operations.length, 'cannot enforce missing measurement');

// Check defaults, permissions, project overrides and incomplete searches.
const locked = layout();
locked.design.nodes[0].custom.connectable = false;
check(!run(locked,'Circulation').operations.length, 'connectable');
const fixed = layout();
fixed.design.edges.slice(1).forEach(e => e.custom.sealable = false);
check(!run(fixed,'Adaptability').operations.length, 'fixed edges');
fixed.customFields.edges.push({key:'walkable',default:false});
check(!run(fixed,'Circulation').operations.length, 'project defaults');
const dense = layout(19);
for (let i=3;i<=20;i++) dense.design.edges.push({id:20+i,source:1,target:i,custom:{}});
const limited = run(dense,'Adaptability');
check(!limited.operations.length && limited.summary.includes('incomplete'), 'search limit');

// A chain requires three revisits. Common spaces receive no gallery colour.
const chain = circulation.run(base);
check(chain.value === 4 && chain.text.includes('Tour Steps: 8. Gallery Revisits: 3.'), 'chain revisits');
check(chain.highlightEdges.length === 4 && chain.nodeValues[1] === undefined, 'route highlights');
check([2,3,4,5].map(id => chain.nodeValues[id]).join() === '2,2,2,1', 'visit colours');
check(one.summary.includes('Before: 4 repeated traversals') && one.summary.includes('After: 0 repeated traversals'), 'chain scores agree');
check(!/sequence|m²|wall/i.test(chain.text) && !/Gallery .*all rooms/.test(two.summary) &&
  !adaptability.run(base).text.includes('Net walls'), 'display scope');

// Check gallery-facing wall loss in the selected proposals across all priorities.
check(one.summary.includes('1–5: 2.20 m². Total: 2.20 m²'), 'one gallery face');
check(two.operations.every(d => two.summary.includes(d.source + '–' + d.target + ': 2.20 m²')) &&
  two.summary.includes('Total: 4.40 m²'), 'both doors and sum');
check(three.summary.includes('Total: 6.60 m²'), 'three-door sum');
check(run(base,'Minimum Intervention').summary.includes('Total: 2.20 m²'), 'minimum intervention loss');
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
check(direct.value === 0 && direct.text.includes('Tour Steps: 5. Gallery Revisits: 0.') && direct.highlightEdges.length === 5, 'repeats first');
trade.design.edges.push({id:6,source:3,target:1,custom:{}});
const shorter = circulation.run({...trade, inputs:[2]});
check(shorter.value === 0 && shorter.text.includes('Steps: 3.') && shorter.highlightEdges.length === 0, 'no repeats to highlight');

// A single gallery beyond common rooms has no gallery revisits but repeats every link.
const spur = layout(3);
spur.design.nodes[1].function = 'corridor';
spur.design.nodes[2].function = 'landing';
const out = circulation.run(spur);
check(out.value === 3 && out.text.includes('Tour Steps: 6. Gallery Revisits: 0.'), 'common spaces');
check(out.text.includes('1–2: 2 visits, 2–3: 2 visits, 3–4: 2 visits'), 'reverse traversal counts');
const door = run(spur,'Circulation','1');
check(door.operations[0]?.target === 4 && door.summary.includes('After: 1 repeated traversals'), 'zero revisits can improve');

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
check(mixed.value === 1 && mixed.highlightEdges.join() === '1' && mixed.text.includes('1–2: 2 visits.'), 'only repeated edge highlighted');
approach.design.edges.reverse();
check(circulation.run(approach).text === mixed.text, 'stable network across input order');
check(run(approach,'Minimum Intervention','1').operations.length === 0, 'one door cannot improve both');
check(run(approach,'Minimum Intervention','2').operations.length === 2, 'joint gain with zero revisits');

// Both proposals eliminate repeats. The shorter tour wins even with an extra door.
const singleDoor = run(approach,'Circulation','1');
const pair = run(approach,'Circulation','2');
check(singleDoor.summary.includes('After: 0 repeated traversals, 5 steps'), 'single door route');
check(pair.operations.length === 2 && pair.summary.includes('After: 0 repeated traversals, 4 steps'), 'steps before door count');
