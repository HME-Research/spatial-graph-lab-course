import { defineDesignAnalysis } from '@student-api';
import { bfsSteps, roomName } from '../lib/graph';

/**
 * Noise buffer: are the quiet rooms (dorms, private rooms) far enough from the loud rooms (lounge,
 * kitchen, bar)? One BFS starts from every loud room at once, so each room gets its steps to the
 * NEAREST loud room. A quiet room closer than the minimum number of steps fails.
 */
export default defineDesignAnalysis({
  id: 'noise-buffer',
  label: 'Noise buffer',
  description: 'Steps from every quiet room to the nearest loud room (BFS). Quiet rooms closer than the minimum light up, with the loud room that is too close.',
  inputs: [{ kind: 'number', label: 'Minimum steps', min: 1, default: 3 }],
  uses: { nodeFields: ['noise'] },
  run(ctx) {
    const minimum = ctx.inputs[0] ?? 3;
    const nodes = ctx.design.nodes;
    const name = (id: number) => roomName(id, nodes, ctx.functions);

    // 1. Sort the rooms by their noise level (Function default or the room's own value).
    const loud = nodes.filter((n) => n.custom.noise === 'loud').map((n) => n.id);
    const quiet = nodes.filter((n) => n.custom.noise === 'quiet').map((n) => n.id);
    if (loud.length === 0) return { kind: 'analysis', value: 0, text: 'No loud room in this design: nothing to check.' };
    if (quiet.length === 0) return { kind: 'analysis', value: 0, text: 'No quiet room in this design: nothing to check.' };

    // 2. One BFS from all loud rooms together: steps to the nearest loud room, and which one it is.
    const { steps, from } = bfsSteps(loud, ctx.design.edges);

    // 3. Check every quiet room against the minimum.
    const nodeValues: Record<number, number> = {};
    const tooClose: number[] = [];
    const culprits = new Set<number>();
    const lines: string[] = [];
    let noRoute = 0;
    for (const id of quiet) {
      const s = steps.get(id);
      // A quiet room no loud room can reach is safe, and shows no value.
      if (s === undefined) { noRoute++; continue; }
      nodeValues[id] = s;
      if (s < minimum) {
        tooClose.push(id);
        culprits.add(from.get(id)!);
        lines.push(`${name(id)} (${s} from ${name(from.get(id)!)})`);
      }
    }

    // 4. Explain the answer in one line.
    const text = tooClose.length === 0
      ? `All ${quiet.length} quiet room(s) are at least ${minimum} steps from a loud room` + (noRoute > 0 ? ` (${noRoute} not connected to any).` : '.')
      : `${tooClose.length} of ${quiet.length} quiet room(s) are closer than ${minimum} steps to a loud room: ${lines.join('; ')}.`;

    // 5. Light up the failing quiet rooms and the loud rooms that are too close to them.
    return {
      kind: 'analysis',
      value: tooClose.length,
      text,
      highlightNodes: [...tooClose, ...[...culprits].sort((a, b) => a - b)],
      nodeValues,
    };
  },
});
