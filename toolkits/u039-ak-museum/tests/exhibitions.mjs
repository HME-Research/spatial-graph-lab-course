import { museum } from '../lib/graph.ts';
import { multi, stirling } from '../lib/partitions.ts';
import { partitions } from './split-reference.ts';
let checks = 0;
function check(actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(JSON.stringify({ actual, expected }));
  }
  checks++;
}

// Use explicit attributes. Room zero is the entrance and the last room is shared.
function layout(n, links) {
  const functions = ['entrance', ...Array(n).fill('gallery'), 'atrium'];
  const nodes = functions.map((fn,id) => ({ id, function: fn, size:[1,1,1], position:[id%3,Math.floor(id/3),0] }));
  const edges = links.map(([source,target,access=true,walkable=true],i) =>
    ({ id:i+1, source, target, relationship:access?'access':'open', custom:{ walkable } }));
  const design = {nodes,edges};
  return { design, m:museum(design, () => 'direct') };
}
const counts = data => data.rows.map(r => r.count);
const pairs = layout(8,[[0,9],[9,1],[9,3],[9,5],[9,7],[1,2],[3,4],[5,6],[7,8]]);
const separate = multi(pairs.m);
check(counts(separate),[0,0,1]);
check(separate.rows[2].example.groups,[[1,2],[3,4],[5,6],[7,8]]);
check(separate.rows[2].min,0);
check([2,3,4].map(k=>stirling(9,k)),[255,3025,7770]);
check(stirling(3,4),0);

// Every split of a four-gallery line is a choice of internal cuts when every gallery has an entry.
const doors = [[0,1],[0,2],[0,3],[0,4]];
const line = [[1,2],[2,3],[3,4]];
const {m} = layout(4,[...doors,...line]);
const data = multi(m);
check(counts(data),[3,3,1]);
check(data.rows.map(r=>r.theoretical),[7,6,1]);
check(data.rows[0].example.groups,[[1,2],[3,4]]);
check(data.rows[0].sizes,partitions(m).sizes);
check(counts(multi(layout(4,[...doors,[1,2],[2,3,false],[3,4]]).m)),[2,1,0]);
check(counts(multi(layout(4,[...doors,[1,2],[2,3,false,false],[3,4]]).m)),[1,2,1]);
check(counts(multi(layout(4,[[0,1],...line]).m)),[0,0,0]);
check(counts(multi(layout(4,doors).m)),[0,0,1]);
check(multi(m,{trials:0}).total,null);

// Only the permanent group passes. Seven subsets exhaust the budget exactly.
for (const [requested,countsOnly] of [[[2,3,4],false],[[2],false],[[2,3,4],true]]) {
  const budget = { trials: 7 };
  const evaluate = b => multi(m,b,countsOnly,requested,g => g.length === 1 && g[0] === 1,[1]);
  const empty = evaluate(budget);
  check([empty.invalid,empty.total,budget.trials],[undefined,0,0]);
  check(counts(empty),requested.map(() => 0));
  const partial = evaluate({trials:6});
  check(partial.total,null);
  check(counts(partial),requested.map(() => null));
}
check(counts(multi(layout(1,[[0,1]]).m)),[0,0,0]);

// All subsets of a complete gallery graph pass the first three checks.
// Observe each area check exactly once across all three requested totals.
const six = Array.from({length:6},(_,i)=>i+1);
const complete = layout(6,six.flatMap(id=>Array.from({length:id},(_,j)=>[j,id]))).m;
for (const fixed of [[],[2,5]]) {
  const seen = [];
  const data = multi(complete,undefined,false,[2,3,4],group=>{
    seen.push(group.join(','));
    return true;
  },fixed);
  check(counts(data),fixed.length ? [1,7,6] : [31,90,65]);
  check(seen.length,fixed.length ? 16 : 63);
  check(new Set(seen).size,seen.length);
  if(fixed.length) check(seen[0],'2,5');
}

// Six consecutive galleries with separate entrances. Compare complete memberships
// against an independent construction that simply cuts the five internal links.
for(const permanent of [[],[1,2],[3,4]]) for(const minimum of [0,18,27]) for(const open of [0,2,4]) {
  const line = layout(6,[...six.map(id=>[0,id]),...six.slice(1).map(id=>[id-1,id,id!==open])]).m;
  const results = multi(line,undefined,false,[2,3,4],group=>9*group.length>=minimum,permanent);
  for(const row of results.rows) {
    const key = groups=>groups.map(g=>g.join(',')).sort().join('|');
    const expected=[];
    for(let cuts=0;cuts<32;cuts++){
      const groups=[[1]];
      for(let id=2;id<=6;id++){
        if(cuts & (1<<(id-2))) groups.push([]);
        groups.at(-1).push(id);
      }
      if(groups.length!==row.k || groups.some(g=>g.length*9<minimum)) continue;
      if(open && groups.some(g=>g[0]===open)) continue;
      if(permanent.length && !groups.some(g=>g.join()===permanent.join())) continue;
      expected.push(key(groups));
    }
    check(row.patterns.map(p=>key(p.groups)).sort(),expected.sort());
    check(row.count,expected.length);
  }
}

// A partial group catalogue cannot be used. Exhaustion during combination also hides totals.
check(multi(complete,{trials:62}).rows.map(r=>r.count),[null,null,null]);
check(multi(complete,{trials:64}).total,null);

// Compare the 3 by 3 example against a separate enumeration of all two-way splits.
const grid = [[1,2],[2,3],[4,5],[5,6],[7,8],[8,9],[1,4],[4,7],[2,5],[5,8],[3,6],[6,9]];
const a = layout(9,[...grid,[0,1],[0,2]]).m;
const two = multi(a).rows[0];
check(two.count,13);
check(two.sizes['3+6'],4);
check([two.min,two.mean.toFixed(2),two.max],[2,'3.85',5]);
const previous = [];
partitions(a,p=>previous.push(p.a.join(',')));
check(two.patterns.map(p=>p.groups[0].join(',')).sort(),previous.sort());

const patterns = data.rows.flatMap(r=>r.patterns);
check(new Set(patterns.map(p=>JSON.stringify(p.groups))).size,7);
for (const p of patterns) {
  const group = id => p.groups.findIndex(g=>g.includes(id));
  check(p.groups.flat().sort(),[1,2,3,4]);
  check(p.cuts,m.edges.filter(e=>e.source && group(e.source)!==group(e.target)).map(e=>e.id));
}
console.log('Passed '+checks+' exhibition checks.');

// Independent reference: assign every labelled group, then divide by k!.
// Walk directly from the entrance inside each group plus common space, and
// separately inside the galleries of that group without any common rooms.
function reference(model,k) {
  const ids=model.galleries, labels=[];
  function connected(start,allowed,group) {
    const seen=new Set([start]);
    for (const room of seen) {
      for(const next of model.graph.get(room)) if(allowed.includes(next)) seen.add(next);
    }
    return group.every(id=>seen.has(id));
  }
  let count=0;
  function assign() {
    if(labels.length<ids.length) {
      for(let i=0;i<k;i++) {
        labels.push(i);
        assign();
        labels.pop();
      }
      return;
    }
    for(const edge of model.edges) {
      const x=ids.indexOf(edge.source), y=ids.indexOf(edge.target);
      if(x>=0 && y>=0 && labels[x]!==labels[y] && edge.relationship==='open') return;
    }
    const shared=[...model.graph.keys()].filter(id=>!ids.includes(id));
    for(let i=0;i<k;i++) {
      const group=ids.filter((_,j)=>labels[j]===i);
      if(!group.length || !connected(group[0],group,group) ||
          !connected(model.entrance,[...shared,...group],group)) return;
    }
    count++;
  }
  assign();
  return count / ({2:2,3:6,4:24})[k];
}

// Vary the entrance, common links and fixed openings reproducibly.
let seed=39;
function random() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
for(let trial=0;trial<30;trial++) {
  const links=[];
  for(let i=0;i<7;i++) for(let j=0;j<i;j++) {
    if(random()<0.55) links.push([i,j,random()<0.8,random()<0.85]);
  }
  const model=layout(5,links).m;
  check(counts(multi(model)),[2,3,4].map(k=>reference(model,k)));
}
console.log('Passed 30 independent labelled-assignment comparisons.');
