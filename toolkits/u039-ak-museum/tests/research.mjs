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
check(two.summary.includes('Gallery 36 / all rooms 72 m² (50.0%)'), 'built area ratio');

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
check(circulation.run(loop).text.includes('Min revisits 0. Revisit-free sequences 2.'), 'revisit-free');
check(!run(loop,'Circulation').operations.length, 'already zero');
check(adaptability.run(loop).text.includes('feasible: 2'), 'two exhibitions');
const next = run(loop,'Adaptability','1');
check(next.summary.includes('max exhibitions 3'), 'two to three');
check(adaptability.run(apply(two)).value === 5 && adaptability.run(apply(three)).value === 7, 'recount');
check(!run(apply(three),'Adaptability').operations.length, 'no more walls');

// Use the identical threshold in the analysis, viewer and optimisation.
check(adaptability.run({...loop,inputs:[18]}).value === 1, 'area threshold');
check(viewer.run({...loop,inputs:[2,1,18]}).text.includes('A 18 m²'), 'group area');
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
