import { defineDesignAnalysis } from '@student-api';

export default defineDesignAnalysis({
  id: 'bfs-depth',
  label: 'BFS depth from a room',
  description:
    'Breadth-first search from the selected room: colours every room by its number of steps from it. Rooms that cannot be reached get no value.',
  // One node input: the analysis runs on the room you select (Analyse › Node).
  inputs: [{ kind: 'node', label: 'Start room' }],

  run(ctx) {
    // 1. Read the start room chosen by the user.
    const start = ctx.inputs[0]!;

    // 2. Build a list of neighbours for every room (connections work both ways).
    const neighbours = new Map<number, number[]>();
    for (const room of ctx.design.nodes) neighbours.set(room.id, []);
    for (const edge of ctx.design.edges) {
      neighbours.get(edge.source)?.push(edge.target);
      neighbours.get(edge.target)?.push(edge.source);
    }

    // 3. Give the start room depth 0 and put it in the queue.
    const depth: Record<number, number> = { [start]: 0 };
    const queue: number[] = [start];

    // 4. Take rooms from the front of the queue until it is empty.
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head]!;
      // 5. Every neighbour not visited yet is one step deeper: record it and add it to the queue.
      for (const next of neighbours.get(current) ?? []) {
        if (depth[next] === undefined) {
          depth[next] = depth[current]! + 1;
          queue.push(next);
        }
      }
    }

    // 6. Find the greatest depth and the room(s) at that depth.
    const maxDepth = Math.max(...Object.values(depth));
    const deepest = ctx.design.nodes.filter((room) => depth[room.id] === maxDepth).map((room) => room.id);

    // 7. Count the rooms the search never reached.
    const unreachable = ctx.design.nodes.filter((room) => depth[room.id] === undefined).map((room) => room.id);

    // 8. Write the text: deepest room(s) with their Function, and the unreachable count.
    const name = (id: number) => {
      const fn = ctx.design.nodes.find((room) => room.id === id)?.function ?? '';
      return `${id} ${ctx.functions.find((f) => f.id === fn)?.label ?? fn}`;
    };
    const deepestText =
      maxDepth === 0
        ? 'No other room can be reached from this room.'
        : `Deepest: ${deepest.map(name).join(', ')} (${maxDepth} step${maxDepth === 1 ? '' : 's'}).`;
    const unreachableText = `${unreachable.length} room(s) cannot be reached${
      unreachable.length > 0 ? ` (${unreachable.join(', ')})` : ''
    }.`;
    let text = `${deepestText} ${unreachableText}`;
    if (text.length > 300) text = `Deepest depth: ${maxDepth} steps (${deepest.length} rooms). ${unreachable.length} room(s) cannot be reached.`;

    // 9. Return the depths as colours, and highlight the deepest room(s).
    return {
      kind: 'analysis',
      value: maxDepth,
      text,
      highlightNodes: maxDepth === 0 ? [start] : deepest,
      nodeValues: depth,
    };
  },
});
