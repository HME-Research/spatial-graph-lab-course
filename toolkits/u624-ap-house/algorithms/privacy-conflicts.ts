import { defineDesignAnalysis } from '@student-api';

export default defineDesignAnalysis({
  id: 'privacy-conflicts',
  label: 'Privacy & acoustic conflicts',
  description:
    'Finds private rooms joined to shared rooms without an acoustic door (horizontal), and private rooms directly above shared rooms (vertical).',
  inputs: [],
  // The custom fields this analysis reads.
  uses: { nodeFields: ['privacy'], edgeFields: ['acoustic_door'] },

  run(ctx) {
    // 1. Sort the rooms into private and shared.
    const isPrivate = (id: number) => ctx.design.nodes.find((r) => r.id === id)?.custom.privacy === 'private';
    const isShared = (id: number) => ctx.design.nodes.find((r) => r.id === id)?.custom.privacy === 'shared';

    // 2. Horizontal: a connection between a private and a shared room with no acoustic door.
    const horizontal: { edgeId: number; privateId: number; sharedId: number }[] = [];
    for (const edge of ctx.design.edges) {
      if (edge.custom.acoustic_door === true) continue;
      if (isPrivate(edge.source) && isShared(edge.target)) {
        horizontal.push({ edgeId: edge.id, privateId: edge.source, sharedId: edge.target });
      } else if (isPrivate(edge.target) && isShared(edge.source)) {
        horizontal.push({ edgeId: edge.id, privateId: edge.target, sharedId: edge.source });
      }
    }

    // 3. Vertical: a private room whose floor sits on the ceiling of a shared room, with overlapping plans.
    const vertical: { privateId: number; sharedId: number }[] = [];
    for (const upper of ctx.design.nodes.filter((r) => r.custom.privacy === 'private')) {
      for (const lower of ctx.design.nodes.filter((r) => r.custom.privacy === 'shared')) {
        const directlyBelow = lower.position[2] + lower.size[2] === upper.position[2];
        const overlapX = upper.position[0] < lower.position[0] + lower.size[0] && lower.position[0] < upper.position[0] + upper.size[0];
        const overlapY = upper.position[1] < lower.position[1] + lower.size[1] && lower.position[1] < upper.position[1] + upper.size[1];
        if (directlyBelow && overlapX && overlapY) vertical.push({ privateId: upper.id, sharedId: lower.id });
      }
    }

    // 4. Give every private room in a conflict its category (for the colours).
    const inH = new Set(horizontal.map((c) => c.privateId));
    const inV = new Set(vertical.map((c) => c.privateId));
    const nodeValues: Record<number, string> = {};
    for (const id of new Set([...inH, ...inV])) {
      nodeValues[id] = inH.has(id) && inV.has(id) ? 'horizontal-and-vertical' : inH.has(id) ? 'horizontal' : 'vertical';
    }

    // 5. Write the list of conflicts: H private-shared, V private/shared below.
    const list = [
      ...horizontal.map((c) => `H ${c.privateId}-${c.sharedId}`),
      ...vertical.map((c) => `V ${c.privateId}/${c.sharedId}`),
    ];
    const total = horizontal.length + vertical.length;
    let text =
      total === 0
        ? 'No privacy or acoustic conflicts.'
        : `${horizontal.length} horizontal, ${vertical.length} vertical: ${list.join('; ')}.`;
    if (text.length > 300) text = `${horizontal.length} horizontal and ${vertical.length} vertical conflicts (highlighted).`;

    // 6. Return the count, highlight the rooms and the doorless connections.
    return {
      kind: 'analysis',
      value: total,
      text,
      highlightNodes: Object.keys(nodeValues).map(Number),
      highlightEdges: horizontal.map((c) => c.edgeId),
      nodeValues,
    };
  },
});
