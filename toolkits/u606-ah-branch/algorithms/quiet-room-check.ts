import { defineDesignAnalysis } from '@student-api';
import { quietRoomCheck } from '../lib/noise';

// The app enables this check when the project contains its declared noise field.
export default defineDesignAnalysis({
  id: 'quiet-room-check',
  label: 'Quiet room check',
  inputs: [],
  uses: { functions: ['garden'], nodeFields: ['noise_levels'] },
  run({ design, functions }) {
    // Give every indoor Quiet room a verdict in this single result.
    const checks = quietRoomCheck(design.nodes, design.edges);
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const names = new Map(design.nodes.map(room => [room.id, `${labels.get(room.function) ?? room.function} #${room.id}`]));
    const nodeValues: Record<number, string> = {};
    const lines: string[] = [];
    for (const result of checks) {
      nodeValues[result.id] = result.pass ? 'Pass' : 'Fail';
      const reason = result.nearest === undefined ? 'no reachable Loud room'
        : `${names.get(result.nearest)} at ${result.steps} step(s)`;
      lines.push(`${names.get(result.id)} — ${nodeValues[result.id]} (${reason})`);
    }
    return { kind: 'analysis' as const, nodeValues, text: lines.join('. ') || 'No indoor Quiet rooms to check.' };
  },
});
