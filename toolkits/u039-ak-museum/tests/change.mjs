import { museum } from '../lib/graph.ts';
import { circulation } from '../lib/circulation.ts';
import { tour } from '../lib/tours.ts';
import { closures } from '../lib/closures.ts';
import { partitions } from '../lib/partitions.ts';

// Room 0 is the entrance. Number the galleries first, then any common rooms.
function layout(n, links, common = []) {
  const types = ['entrance', ...Array(n).fill('gallery'), ...common];
  const nodes = types.map((fn, id) => ({ id, function: fn }));
  const edges = links.map(([source, target, walkable = true, sealable = true], id) =>
    ({ id, source, target, custom: { walkable, sealable } }));
  return museum({ nodes, edges }, () => 'direct');
}

let checks = 0;
function check(actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error('Got ' + JSON.stringify(actual) + ', expected ' + JSON.stringify(expected));
  }
  checks++;
}

const line = [[0,1], [1,2], [2,3], [3,4]];
const ring = [...line, [4,0]];
const chain = layout(4, line);
const loop = layout(4, ring);
const hub = layout(4, [[0,1], [0,2], [0,3], [0,4]]);

// Independently enumerate short walks without merging states or using a priority queue.
function verifyCosts(m, maxSteps) {
  const walks = [];
  function visit(path, seen, repeats) {
    const room = path.at(-1);
    if (room === 0 && seen.size === m.galleries.length) {
      walks.push([path.length - 1, repeats]);
      return;
    }
    if (path.length > maxSteps) return;
    for (const next of m.graph.get(room)) {
      const updated = new Set(seen);
      if (m.galleries.includes(next)) updated.add(next);
      visit([...path, next], updated, repeats + Number(seen.has(next)));
    }
  }
  visit([0], new Set(), 0);
  for (const mode of ['steps', 'revisits']) {
    const best = tour(m, mode);
    const first = mode === 'steps' ? 0 : 1;
    walks.sort((a,b) => a[first] - b[first] || a[1-first] - b[1-first]);
    check([best.steps, best.revisits], walks[0]);
    check(best.route[0] === 0 && best.route.at(-1) === 0, true);
    check(best.route.slice(1).every((id,i) => m.graph.get(best.route[i]).has(id)), true);
    check(m.galleries.every(id => best.route.includes(id)), true);
  }
}

// Each bridge of the chain or hub must be crossed twice. The ring needs one lap.
function counts(m) {
  return [circulation(m.graph, m.galleries, 0).count, tour(m,'steps').steps,
    tour(m,'revisits').revisits, partitions(m).count];
}
check(counts(chain), [0,8,3,0]);
check(counts(loop), [2,5,0,3]);
check(counts(hub), [24,8,0,0]);
for (const m of [chain, loop, hub]) verifyCosts(m, 8);

// E-A-B-A-E takes four steps. Returning through two common rooms takes five.
const trade = layout(2, [[0,1],[1,2],[2,3],[3,4],[4,0]], ['landing','corridor']);
check([tour(trade,'steps').revisits, tour(trade,'revisits').steps], [1,5]);
verifyCosts(trade, 5);
// Equal four-step routes can return through a common room instead of A.
const tied = layout(2, [[0,1],[1,2],[2,3],[3,0]], ['atrium']);
check(tour(tied,'steps').revisits, 0);
verifyCosts(tied, 4);
check(typeof tour(loop, 'steps', 1), 'string');

// In the chain, exactly the downstream galleries lose access.
const c = closures(chain);
check(c.isolation, {1:3,2:2,3:1,4:0});
check(c.minimum, 1);
check(c.details.map(r => r.combinations), [4,6,4]);
const single = c.details[0];
check([single.frequency,single.maxIsolation,single.meanIsolation,single.noComparison], [75,3,1.5,1]);
check(c.detour, {2:0,3:0,4:0});
check(closures(trade).detour, {1:1,2:0});
check(closures(trade).minimum, null);
const disconnected = layout(3, [[0,1],[1,2]]);
check(closures(disconnected).unreachable, [3]);
check(closures(disconnected).isolation, {1:1,2:0,3:0});
check(tour(disconnected,'steps').startsWith('Impossible'), true);
check(closures(layout(2, [])).details[0].meanDetour, null);

// Cutting the gallery chain at any of three links works in the loop.
const p = partitions(loop);
check(p.sizes, {'1+3':2,'2+2':1});
check([p.total,p.min,p.mean,p.max,p.distribution], [7,1,1,1,{1:3}]);
check(p.balanced.a, [1,2]);
const fixed = layout(4, [[0,1],[1,2],[2,3,true,false],[3,4],[4,0]]);
check(counts(fixed), [2,5,0,2]);
check(partitions(fixed).sizes, {'1+3':2,'2+2':0});

// Shared circulation gives both groups access but never joins a group internally.
const shared = [[0,5],[5,6],[5,1],[5,2],[6,3],[6,4]];
const common = ['atrium','landing'];
check(partitions(layout(4,shared,common)).count, 0);
check(partitions(layout(4,[...shared,[1,2],[3,4]],common)).distribution, {0:1});

// A non-walkable last connection must behave exactly like the missing edge.
const blocked = layout(4, [...line,[4,0,false,false]]);
check(counts(blocked), counts(chain));
check([...blocked.baseline], [...chain.baseline]);
check(closures(blocked), c);
check(partitions(blocked), partitions(chain));
check(counts(layout(1,[[0,1]])), [1,2,0,0]);
check(typeof layout(0,[]), 'string');
check(typeof layout(2,[],['entrance']), 'string');
check(typeof museum({nodes:[{id:1,function:'gallery'}],edges:[]},()=> 'direct'), 'string');
check(typeof layout(20,[]), 'string');
// Triangle 1-2-3 with a tail at 4. Balance cuts two edges, minimum effort cuts one.
const triangle = [[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,1],[3,4]];
const choices = partitions(layout(4, triangle));
check(choices.distribution, {1:1,2:3});
check(choices.mean, 1.75);
check(choices.balanced.a, [1,2]);
check(choices.cheapest.a, [1,2,3]);
check(choices.cheapest.cuts, [7]);
check(partitions(layout(4, [[0,1],[0,2]])).count, 0);
check(partitions(layout(2, [[0,1],[0,2],[1,2,false,false]])).mean, 0);
check(closures(loop).details[0].meanDetour, 0.5);
check(closures(chain).details[1].worstIsolation, [1,2]);
console.log('Passed ' + checks + ' Designing for Change checks.');
