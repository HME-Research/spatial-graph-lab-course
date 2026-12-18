import extension from '../algorithms/strategic-extension.ts';
import circulation from '../algorithms/circulation-effort.ts';
import adaptability from '../algorithms/multi-exhibition.ts';
import { placements } from '../lib/placements.ts';

function check(ok, message) {
  if (!ok) throw new Error(message);
}

// Two separate gallery groups share an entrance and leave a one-cell gap.
function bridge() {
  const nodes = [1,2,3].map(id => ({
    id, function: id === 1 ? 'entrance' : 'gallery', custom: {},
    position: id === 1 ? [0,0,0] : [(id-2)*2,1,0], size: [id === 1 ? 3 : 1,1,1],
  }));
  const edges = [1,2].map(id => ({id, source:1, target:id+1, relationship:'access', custom:{}}));
  return {
    design: {nodes, edges}, customFields: {nodes:[{key:'connectable',default:true}],edges:[]},
    nodeCustom: id => ({connectable:true,...nodes.find(n => n.id === id).custom}),
    edgeCustom: id => edges.find(e => e.id === id).custom,
    metrics: {value(key,id) {
      if (key === 'resolution-status') return edges.find(e => e.id === id).status ?? 'direct';
      if (key === 'actual-area') {
        const n = nodes.find(room => room.id === id);
        return n.size[0]*n.size[1]*9;
      }
      throw new Error(key);
    }},
  };
}
function run(ctx, params = {}) {
  return extension.run({...ctx, params:{width:1,depth:1,maximum:'3',...params}});
}

const ctx = bridge();
const original = JSON.stringify(ctx.design);
const flexible = run(ctx);
const loop = run(ctx, {priority:'Circulation'});
check(JSON.stringify(ctx.design) === original, 'search changed original');
check(flexible.operations.length === 4 && loop.operations.length === 3, 'priorities choose different doors');
check(flexible.operations[0].position.join() === '1,1,0', 'gallery bridges the gap');
check(flexible.summary.includes('Feasible placements: 10. Evaluated candidates: 16. Equivalent graph evaluations reused: 9.'), 'cache counts');
check(flexible.summary.includes('Gallery: 18 → 27 m². Total modelled: 45 → 54 m². Gallery ratio: 40.0% → 50.0%'), 'floor areas');
check(flexible.summary.includes('wall lost: 4.40 m²') && flexible.summary.includes('openings: 11.00 m²'), 'existing and new surfaces');
check(loop.summary.includes('openings: 8.80 m²'), 'two gallery doors');

// Resolve the returned reference to a fresh, non-consecutive ID and rerun both analyses.
for (const plan of [flexible,loop]) {
  const applied = bridge();
  const [room,...links] = plan.operations;
  check(room.op === 'add-node' && room.function === 'gallery' && room.size.join() === '1,1,1', 'one gallery');
  applied.design.nodes.push({...room, id:42, custom:{}});
  const neighbours = new Set();
  for (const link of links) {
    check(link.op === 'add-edge' && link.target === room.ref && link.relationship === 'access', 'direct access ref');
    check(!neighbours.has(link.source) && [1,2,3].includes(link.source), 'unique neighbours');
    neighbours.add(link.source);
    applied.design.edges.push({...link, target:42, id:50+neighbours.size, custom:{}});
  }
  const c = circulation.run({...applied,inputs:[1]});
  const a = adaptability.run({...applied,inputs:[0]});
  check(c.value === 0 && c.text.includes('Tour Steps: 4. Gallery Revisits: 0.'), 'applied tour');
  check(plan.summary.includes('Repeated Connections: 2 → 0. Tour Steps: 4 → 4. Gallery Revisits: 0 → 0.'), 'predicted tour');
  check(plan.summary.includes('Total configurations: 1 → ' + a.value + '.'), 'configuration count');
  check(a.text.includes('Gallery 27 / all rooms 54 m² (50.0%)'), 'applied areas');
  check(a.value === (plan === flexible ? 3 : 2), 'independent total');
}

// The only two-cell bridge is vertical in plan. Without rotation there is no circulation gain.
check(!run(ctx,{priority:'Circulation',width:2,rotate:false}).operations.length, 'rotation off');
check(run(ctx,{priority:'Circulation',width:2,rotate:true}).operations[0].size.join() === '1,2,1', 'rotation on');
check(!run(ctx,{width:1.5}).operations.length, 'reject fractional dimensions');
check(!run(ctx,{minimum:10}).operations.length, 'minimum exhibition area');
check(run(ctx,{maximum:'2'}).operations.length === 3, 'two door maximum');
check(!run(ctx,{priority:'Circulation',maximum:'1'}).operations.length, 'no repeat reduction');
check(run(ctx,{maximum:'1'}).operations.length === 2, 'one door maximum');

// Inspect every site, including equal-area alternatives with different neighbours.
const sites = placements(ctx,new Map([[1,'direct'],[2,'direct']]),1,1,true);
check(sites.some(p => p.neighbours.length === 1) && sites.some(p => p.neighbours.length === 3), 'different contacts');
check(sites.every(p => !ctx.design.nodes.some(n => p.x >= n.position[0] && p.x < n.position[0]+n.size[0] &&
  p.y === n.position[1])), 'no overlap');
const reserved = bridge();
reserved.design.edges.push({id:3,source:2,target:3,status:'routed',custom:{walkable:false}});
check(!run(reserved,{priority:'Circulation'}).operations.length, 'protect non-walkable generated corridor');
check(!placements(reserved,new Map([[1,'direct'],[2,'direct'],[3,'routed']]),1,1,false)
  .some(p => p.x === 1 && p.y === 1), 'corridor gap excluded');
reserved.design.edges[2].status = 'unknown';
check(run(reserved).summary.includes('Search incomplete'), 'unknown clearance');
const locked = bridge();
locked.design.nodes[1].custom.connectable = false;
check(run(locked,{priority:'Circulation'}).operations.every(op => op.source !== 2), 'connectable');
locked.customFields.nodes[0].default = false;
check(!run(locked).operations.length, 'new room permissions');
const fixed = bridge();
fixed.customFields.edges.push({key:'sealable',default:false});
check(run(fixed).operations.length === 2, 'cannot split fixed doors');
fixed.customFields.edges.push({key:'walkable',default:false});
check(!run(fixed,{priority:'Circulation'}).operations.length, 'blocked new doors');

// Capacity cannot improve beyond four, even when more configurations are possible.
const four = bridge();
four.design.nodes[0].size[0] = 5;
for (const i of [4,5]) {
  four.design.nodes.push({id:i, function:'gallery',position:[i-1,1,0],size:[1,1,1],custom:{}});
  four.design.edges.push({id:i-1,source:1,target:i,custom:{}});
}
const capped = run(four);
check(!capped.operations.length && capped.summary.includes('Search complete.'), 'strict capacity improvement');

// A star with many galleries exceeds the tour budget before a decision is safe.
const large = bridge();
for (let id=4;id<=19;id++) {
  large.design.nodes.push({id, function:'gallery',position:[id-2,1,0],size:[1,1,1],custom:{}});
  large.design.edges.push({id:id-1,source:1,target:id,custom:{}});
}
large.design.nodes[0].size[0] = 18;
const limited = run(large);
check(!limited.operations.length && limited.summary.includes('Search incomplete'), 'incomplete search');
large.design.nodes.push({id:20,function:'corridor',position:[30,0,0],size:[1,1,1],custom:{}});
check(run(large).summary.includes('20-room limit'), 'room cap includes extension');
