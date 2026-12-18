import { museum } from '../lib/graph.ts';
import { circulationNetwork as cycles } from './cycle-reference.ts';
import { circulationNetwork, searchStats, circulationBudget, moveLimit, stateLimit } from '../lib/edge-search.ts';

function check(ok, message) {
  if (!ok) throw new Error(message);
}

// All examples use synthetic rooms in memory. Edge order supplies stable IDs.
function layout(types, links) {
  const roles = { E:'entrance', G:'gallery', C:'corridor', S:'landing', A:'atrium' };
  const nodes = [...types].map((t,i) => ({id:i+1, function:roles[t]}));
  const edges = links.map(([source,target,flag],i) =>
    ({id:i+1, source, target, custom:{walkable:flag !== 'off'}}));
  return museum({nodes,edges}, id => links[id-1][2] === 'blocked' ? 'unresolved' : 'direct');
}

// Independent oracle: assign 0, 1 or 2 uses to every edge directly, with no cycle basis.
function score(m, counts) {
  const adjacent = new Map([...m.graph.keys()].map(id => [id,[]]));
  let steps = 0, repeats = 0;
  for (const e of m.edges) {
    const uses = counts.get(e.id) ?? 0;
    for (let j=0; j<uses; j++) {
      adjacent.get(e.source).push(e.target);
      adjacent.get(e.target).push(e.source);
      steps++;
      if (j) repeats++;
    }
  }
  const reached = new Set([m.entrance]);
  for (const id of reached) for (const other of adjacent.get(id)) reached.add(other);
  for (const [id,list] of adjacent) {
    if (list.length % 2 || (list.length && !reached.has(id))) return;
  }
  if (!m.galleries.every(id => reached.has(id))) return;
  const revisits = m.galleries.reduce((n,id) => n + adjacent.get(id).length/2 - 1, 0);
  return [repeats, steps, revisits];
}

function exhaustive(m) {
  let best;
  for (let code=0; code<3**m.edges.length; code++) {
    let number = code;
    const counts = new Map();
    for (const edge of m.edges) {
      counts.set(edge.id,number % 3);
      number = Math.floor(number/3);
    }
    const s = score(m,counts);
    if (s && (!best || s[0]<best[0] || (s[0]===best[0] &&
        (s[2]<best[2] || (s[2]===best[2] && s[1]<best[1]))))) best=s;
  }
  return best;
}

// Verify both the optimum and the actual connection multiplicities returned.
function verify(m, expected = exhaustive(m)) {
  const a = circulationNetwork(m);
  const old = cycles(m);
  check([old.repeats,old.steps,old.revisits].join()===expected.join(),'cycle reference');
  const label = JSON.stringify([m.galleries,m.edges]);
  check(typeof a !== 'string',label);
  check([a.repeats,a.steps,a.revisits].join() === expected.join(),label);
  check(score(m,a.counts)?.join() === expected.join(),label);
  for (const g of m.galleries) {
    const degree = m.edges.filter(e => e.source===g || e.target===g)
      .reduce((sum,e) => sum+(a.counts.get(e.id) ?? 0),0);
    check(a.visits[g] === degree/2,label);
  }
  return a;
}

const line = [[1,2],[2,3],[3,4]];
const square = [...line,[4,1]];
verify(layout('EGGG',line),[3,6,2]);
verify(layout('EGGC',square),[0,4,0]);
verify(layout('EGGCC',[...line,[4,5],[5,1]]),[0,5,0]);
verify(layout('ECGGG',[...square,[4,5]]),[1,6,1]);
verify(layout('EGSSG',[...line,[4,5]]),[4,8,1]);
verify(layout('EGGGC',[...line,[1,4,'off'],[1,3,'blocked']]),[3,6,2]);

// A seven-edge loop beats two triangles revisiting their shared gallery.
verify(layout('EGGGGCC',[[1,2],[2,3],[3,1],[2,4],[4,5],[5,2],[3,6],[6,7],[7,4]]),[0,7,0]);

// The optimal perimeter skips the shared edge.
const perimeter = verify(layout('EGGGGG',[...square,[3,5],[5,6],[6,4]]),[0,6,0]);
check(!perimeter.counts.has(3),'shared edge failed to cancel');
const joined = verify(layout('EGGGGG',[[1,2],[2,3],[3,1],[3,4],[4,5],[5,6],[6,4]]),[1,8,2]);
check(joined.counts.get(4)===2,'two disjoint cycles need the doubled bridge');

// Two equal triangles share the same required rooms. Reverse storage order, keeping IDs.
const tie = layout('EGCC',[[1,2],[2,3],[3,1],[2,4],[4,1]]);
const selected = verify(tie,[0,3,0]);
const reordered = museum({nodes:[1,2,3,4].map(id => ({id,function: ['entrance','gallery','corridor','corridor'][id-1]})).reverse(),
  edges:[...tie.edges].reverse()}, () => 'direct');
check(JSON.stringify([...selected.counts])===JSON.stringify([...verify(reordered).counts]),'deterministic tie');
check(circulationNetwork(layout('EGG',[[1,2]])).includes('Unreachable'),'unreachable');
const startTime = performance.now();
const deadline = circulationBudget().deadline;
check(deadline >= startTime + 10000 && deadline <= performance.now() + 10000,'10-second deadline');
const shared = circulationBudget(20);
check(shared.deadline >= startTime + 20000 && shared.deadline <= performance.now() + 20000,'20-second shared deadline');
check(moveLimit === 4000000 && stateLimit === 1800000,'per-evaluation work and storage limits');
check(circulationNetwork(tie,6).includes('Attempted-movement limit reached (6)'),'cutoff must discard partial results');

check(circulationNetwork(tie,undefined,{...circulationBudget(),deadline:0}).includes('Elapsed-time limit reached (10 seconds)'),'deadline');
check(circulationNetwork(tie,undefined,{...shared,deadline:0}).includes('Elapsed-time limit reached (20 seconds)'),'shared deadline');
check(circulationNetwork(tie,undefined,undefined,undefined,2).includes('Stored-state limit reached (2)'),'state limit');

// Force the return edge into bit 31 and bit 32. Other edges are outside the entrance component.
for(const size of [32,33]){
  const filler = Array.from({length:9},(_,i)=>Array.from({length:i},(_,j)=>[i+4,j+4])).flat();
  const triangle = layout('EGG'+'C'.repeat(9),[[1,2],[2,3],...filler.slice(0,size-3),[3,1]]);
  const route = verify(triangle,[0,3,0]);
  check(route.counts.get(size)===1,'edge mask width '+size);
}

// Compare every connected simple graph up to five rooms and six edges, for every gallery subset.
let checked = 0;
for (let n=2; n<=5; n++) {
  const possible = [];
  for (let i=1; i<=n; i++) for (let j=1; j<i; j++) possible.push([j,i]);
  for (let mask=1; mask<2**possible.length; mask++) {
    const links = possible.filter((_,i) => mask & (1<<i));
    if (links.length<n-1 || links.length>6) continue;
    const connected = new Set([1]);
    for (const v of connected) for (const [a,b] of links) {
      if (v===a) connected.add(b);
      if (v===b) connected.add(a);
    }
    if (connected.size!==n) continue;
    for (let g=1; g<2**(n-1); g++) {
      const roles = Array.from({length:n-1},(_,i) => g & (1<<i) ? 'G' : 'C');
      verify(layout('E'+roles.join(''),links));
      checked++;
    }
  }
}
console.log('Exact network comparisons passed:',checked);

// Time the implemented search on synthetic graphs and compare completed cycle references.
function benchmark(name, width, roles, omit = [], stairs = []) {
  const links = [];
  const perLevel = stairs.length ? roles.length/2 : roles.length;
  for (let i=0; i<roles.length; i++) {
    if (i%width) links.push([i,i+1]);
    if (i%perLevel>=width) links.push([i-width+1,i+1]);
  }
  const m = layout(roles,[...links.filter(e => !omit.includes(e.join('-'))),...stairs]);
  const stats = searchStats();
  const start = performance.now();
  const answer = circulationNetwork(m,undefined,undefined,stats);
  const ms = performance.now()-start;
  const old = cycles(m);
  const score = a => typeof a==='string' ? a : [a.repeats,a.revisits,a.steps].join('/');
  if (typeof old!=='string') check(score(answer)===score(old),name+' reference');
  console.log(name,m.graph.size,m.edges.length,m.galleries.length,ms.toFixed(2),score(answer),stats,score(old));
  return answer;
}
benchmark('Chain',1,'EGGCGGGGCGGGCGGCGGGG');
benchmark('A',4,'EGGGCGGGCGGCGGGG',['1-2','3-7','6-10','10-14','11-12']);
benchmark('B',4,'EACSGGGGGCCSGGGG',['2-6','9-10','11-12'],[[4,12]]);
benchmark('Grid minus one edge',4,'EGGCGGGGCGGGCGGCGGGG',['16-20']);
benchmark('Grid',4,'EGGCGGGGCGGGCGGCGGGG');
const vertical = Array.from({length:9},(_,i) => [i+1,i+10]);
const stress = benchmark('Two dense levels',3,'E'+'C'.repeat(16)+'G',[],vertical);
check(stress.steps===10 && stress.repeats===0 && stress.revisits===0,'two levels');
const dense=layout('E'+'G'.repeat(19),Array.from({length:20},(_,i)=>
  Array.from({length:i},(_,j)=>[j+1,i+1])).flat());
check(circulationNetwork(dense).includes('incomplete'),'dense limit');
console.log('Process peak RSS MiB',Math.round(process.resourceUsage().maxRSS/1024));
