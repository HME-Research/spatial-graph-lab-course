import efficiencyTool from '../algorithms/spatial-efficiency.ts';
import potential from '../algorithms/missing-link.ts';
import transform from '../algorithms/add-optimal.ts';
import { movement, routes, efficiency, study, proposal } from '../lib/movement.ts';

// Supply small in-memory graphs with the app's contact and resolution answers.
function chain(n, walls = []) {
  const nodes = Array.from({ length: n }, (_, i) => ({
    id: i + 1, position: [i, 0, 0], size: [1, 1, 1], custom: { connectable: true },
  }));
  const edges = nodes.slice(1).map(({ id }) => ({
    id, source: id - 1, target: id, custom: { walkable: true }, status: 'direct',
  }));
  return {
    design: { nodes, edges },
    canRelate: (a, b) => a !== b && !edges.some(e => [e.source, e.target].includes(a) && [e.source, e.target].includes(b)),
    touches: (a, b) => walls.includes(a + '-' + b),
    metrics: { value: (key, id) => key === 'resolution-status' && edges.find(e => e.id === id).status },
    nodeCustom: id => nodes.find(n => n.id === id).custom,
    edgeCustom: id => edges.find(e => e.id === id).custom,
  };
}

function check(ok, name) {
  if (!ok) throw new Error(name);
}

const stats = ctx => efficiency(routes(movement(ctx)));

// A four-room chain becomes a loop after one supported operation.
const path = chain(4, ['1-4', '1-2']);
check(routes(movement(path)).get(1).get(4) === 3 && stats(path).mean === 10 / 6, 'chain');
const plan = proposal(path);
check(JSON.stringify(plan.operations) === JSON.stringify([
  { op: 'add-edge', source: 1, target: 4, relationship: 'access' },
]), 'one access edge');
check(path.design.edges.length === 3 && study(path).trials.length === 1, 'preview and duplicates');
path.design.edges.push({ ...plan.operations[0], id: 5, custom: { walkable: true }, status: 'direct' });
check(stats(path).mean === 8 / 6 && stats(path).max === 2 && !proposal(path).operations.length, 'loop');

// A closed edge still occupies its room pair.
const split = chain(4, ['2-3', '1-4']);
split.design.edges[1].custom.walkable = false;
check(stats(split).pairs === 2 && stats(split).unreachable === 4, 'disconnected');
check(study(split).trials.length === 1 && !proposal(split).operations.length, 'no mean reduction');
split.design.edges[1].custom.walkable = true;
split.design.edges[1].status = 'unresolved';
check(stats(split).pairs === 2, 'unresolved');
split.design.edges[1].status = 'routed';
check(stats(split).max === 3, 'routed');

// Check each ranking rule independently.
check(study(chain(6, ['1-4', '2-5'])).best.source === 2, 'greatest mean gain');
const tied = study(chain(8, ['1-6', '1-8']));
check(tied.ties.length === 2 && tied.best.target === 8 && tied.best.maxGain === 3, 'maximum tie-break');
const equal = chain(5, ['1-4', '2-5']);
equal.design.nodes.reverse();
check(study(equal).ties.length === 2 && study(equal).best.source === 1, 'numeric order');

// Exclude floor openings, locked rooms and distant pairs.
const blocked = chain(5, ['1-4', '2-5']);
blocked.design.nodes[3].position[2] = 1;
blocked.design.nodes[4].custom.connectable = false;
check(!study(blocked).best, 'wall and permissions');
check(!proposal(chain(0)).operations.length, 'empty');
const isolated = chain(2, ['1-2']);
isolated.design.edges.pop();
check(!proposal(isolated).operations.length, 'undefined baseline');


// Compare both analysis entry points with the transform on a square of rooms.
const square = chain(4, ['1-4']);
square.design.nodes.forEach((room, i) => {
  room.position = [[0,0,0], [1,0,0], [1,1,0], [0,1,0]][i];
});
const analysis = { design: square.design, metrics: square.metrics, touches: square.touches };
const original = JSON.stringify(square.design);
const baseline = efficiencyTool.run(analysis);
const preview = potential.run(analysis);
const result = transform.run(square);
check(baseline.value === 10 / 6 && Math.abs(preview.value - 1 / 3) < 1e-10, 'analysis values');
check(result.kind === 'transformation' && JSON.stringify(result.operations) === JSON.stringify(plan.operations), 'transform');
check(JSON.stringify(square.design) === original, 'no design mutation');
square.canRelate = () => false;
check(!transform.run(square).operations.length, 'app disallows edge');

// Preserve the museum default for projects with no explicit walkable value.
delete square.design.edges[0].custom.walkable;
check(efficiencyTool.run(analysis).value === baseline.value, 'legacy walkable');
square.edgeCustom = () => ({ walkable: false });
square.canRelate = () => true;
check(!transform.run(square).operations.length, 'project edge defaults');
