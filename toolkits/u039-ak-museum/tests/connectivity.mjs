import { candidates } from '../lib/movement.ts';

// Supply small in-memory graphs with the app's contact and resolution answers.
function chain(n, walls = []) {
  const nodes = Array.from({ length: n }, (_, i) => ({
    id: i + 1, position: [i, 0, 0], size: [1, 1, 1], custom: { sharedCirculation: true },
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

// A closed edge still occupies its room pair.
const split = chain(4, ['2-3', '1-4']);
split.design.edges[1].custom.walkable = false;
check(candidates(split).length === 1 && candidates(split)[0].source === 1, 'non-walkable pair reserved');
split.design.edges[1].custom.walkable = true;
split.design.edges[1].status = 'unresolved';
check(candidates(split).length === 1, 'unresolved pair reserved');

// Exclude floor openings, excluded rooms and distant pairs.
const blocked = chain(5, ['1-4', '2-5']);
blocked.design.nodes[3].position[2] = 1;
blocked.design.nodes[4].custom.sharedCirculation = false;
check(!candidates(blocked).length, 'wall and permissions');
check(!candidates(chain(0)).length, 'empty');

const square = chain(4, ['1-4']);
square.design.nodes.forEach((room, i) => {
  room.position = [[0,0,0], [1,0,0], [1,1,0], [0,1,0]][i];
});
const original = JSON.stringify(square.design);
check(JSON.stringify(candidates(square)) === '[{"source":1,"target":4}]', 'single eligible pair');
check(JSON.stringify(square.design) === original, 'no design mutation');
square.canRelate = () => false;
check(!candidates(square).length, 'app disallows edge');
console.log('Passed door eligibility checks.');
