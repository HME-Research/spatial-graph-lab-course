import { circulation, circulationResult } from '../lib/circulation.ts';

// Room 0 is the entrance. IDs after the galleries are common spaces.
function run(n, links, limit) {
  const galleries = Array.from({ length: n }, (_, i) => i + 1);
  const graph = new Map();
  for (const [a, b] of links) {
    if (!graph.has(a)) graph.set(a, new Set());
    if (!graph.has(b)) graph.set(b, new Set());
    graph.get(a).add(b);
    graph.get(b).add(a);
  }
  return circulationResult(circulation(graph, galleries, 0, limit), n);
}

// Check both the large number and the smaller result text.
function check(result, count, status, ratio) {
  if (result.value !== count || result.text.length > 300 ||
      !result.text.includes('Revisit-free: ' + status) ||
      !result.text.includes('Diversity ratio: ' + ratio) ||
      result.text.includes('Route: ') !== (status === 'Possible')) {
    throw new Error(JSON.stringify(result));
  }
}

// Two common spaces give alternate paths to the same four galleries.
const hub = [0, 1, 2, 3, 4].flatMap(id => [[id, 5], [id, 6]]);
check(run(4, hub), 24, 'Possible', '100.00%');

// A loop can be traversed in either direction only with a second exit.
const loop = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]];
check(run(4, loop), 0, 'Impossible', '0.00%');
check(run(4, [...loop, [4, 0]]), 2, 'Possible', '8.33%');

// An interrupted search can prove possibility but cannot prove impossibility.
for (const limit of [1, 5]) {
  const result = run(4, hub, limit);
  check(result, undefined, limit === 1 ? 'Unknown' : 'Possible', 'unavailable');
  if (!result.text.includes('Valid sequences: unavailable')) throw new Error(result.text);
}

// Two valid orders among eight galleries give a very small positive ratio.
const ring = n => Array.from({ length: n + 1 }, (_, i) => [i, (i + 1) % (n + 1)]);
check(run(8, ring(8)), 2, 'Possible', '<0.01%');

// A long route must end with an explicit omission inside the panel limit.
const long = run(100, ring(100));
check(long, 2, 'Possible', '<0.01%');
if (!long.text.endsWith('…')) throw new Error(long.text);
console.log('Passed all 7 circulation cases.');
