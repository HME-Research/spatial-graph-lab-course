import { describe, expect, it } from 'vitest';
import a from '../designs/u449-yg-design-a.json';
import b from '../designs/u449-yg-design-b.json';
import bfs from '../algorithms/depth.ts';
import quiet from '../algorithms/quiet.ts';
import browse from '../algorithms/browse.ts';
import toolkit from '../toolkit.ts';

// Supply only the student API fields read by these three algorithms.
function context(source, start = 1) {
  const design = structuredClone(source);
  return {
    design, inputs: [start], params: { entrance: start },
    nodeCustom(id) { return design.nodes.find(room => room.id === id).custom; },
  };
}

it('opens Design A by default', () => {
  expect(toolkit.defaultDesign).toBe('u449-yg-design-a');
});

for (const [design, depths, matches, last] of [
  [a, [0,1,1,1,2,2,3,3], [], ['#7 Garden reading room', '#8 Silent study']],
  [b, [0,1,2,3,4,3,2,1,2,2,4,5], [8], ['#12 Silent carrels']],
]) {
  describe(design.metadata.name, () => {
    it('matches the hand-counted depth of every room', () => {
      const result = bfs.run(context(design));
      expect(result.nodeValues).toEqual(Object.fromEntries(depths.map((d,i) => [i+1,d])));
      expect(result.value).toBe(Math.max(...depths));
      expect(result.text).toContain('Unreachable: 0');
      for (const room of last) expect(result.text).toContain(room);
    });
    it('identifies exactly the high-quiet reading rooms one link away', () => {
      expect(quiet.run(context(design))).toMatchObject({value: matches.length, highlightNodes: matches});
    });
    it('previews only the expected changes without editing the source', () => {
      const ctx = context(design);
      const result = browse.run(ctx);
      expect(ctx.design).toEqual(design);
      const expected = {room_name:'Quick browse - Periodicals room', noise:'medium', quiet_need:'medium', seats:4};
      expect(result.operations).toEqual(matches.flatMap(nodeId =>
        Object.entries(expected).map(([key,value]) => ({op:'set-node-custom-attribute', nodeId, key, value}))));
    });
  });
}

it('keeps the start at zero and follows links in reverse', () => {
  expect(bfs.run(context(a, 7)).nodeValues).toMatchObject({7:0,6:1,4:2,1:3});
});
it('omits unreachable rooms and counts them', () => {
  const ctx = context(a);
  ctx.design.edges = ctx.design.edges.filter(edge => edge.target !== 8);
  const result = bfs.run(ctx);
  expect(result.nodeValues[8]).toBeUndefined();
  expect(result.text).toContain('Unreachable: 1');
});
it('never adds seats to a smaller reading room', () => {
  const ctx = context(b);
  ctx.nodeCustom(8).seats = 2;
  expect(browse.run(ctx).operations.find(op => op.key === 'seats').value).toBe(2);
});
it('preserves geometry and other rooms, then finds no further matches', () => {
  const ctx = context(b);
  const expected = structuredClone(b);
  Object.assign(expected.nodes.find(r => r.id === 8).custom, {
    room_name:'Quick browse - Periodicals room', noise:'medium', quiet_need:'medium', seats:4,
  });
  for (const op of browse.run(ctx).operations) ctx.nodeCustom(op.nodeId)[op.key] = op.value;
  expect(ctx.design).toEqual(expected);
  expect(quiet.run(ctx).value).toBe(0);
  expect(browse.run(ctx).operations).toEqual([]);
});
