import { defineDesignAnalysis } from '@student-api';
import { quietRoomCheck } from '../lib/noise';

// The app enables this check when the project contains its declared noise field.
export default defineDesignAnalysis({
  id: 'quiet-room-check',
  label: 'Quiet room check',
  inputs: [],
  uses: { functions: ['garden'], nodeFields: ['noiselevel'] },
  run({ design, functions }) {
    // Give every indoor Quiet or Moderate room a verdict in this single result.
    const checks = quietRoomCheck(design.nodes, design.edges);
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const names = new Map(design.nodes.map(room => [room.id, `${labels.get(room.function) ?? room.function} #${room.id}`]));
    const nodeValues: Record<number, string> = {};
    const failures: string[] = [];
    for (const result of checks) {
      nodeValues[result.id] = result.pass ? 'Pass' : 'Fail';
      if (!result.pass) failures.push(`#${result.id} → #${result.nearest} (1 step)`);
    }
    if (!checks.length) return { kind: 'analysis', nodeValues, text: 'No indoor Quiet or Moderate rooms to check.' };

    // Keep the summary within the app's 300-character limit, even for a large school.
    const totals = `${checks.length} indoor Quiet or Moderate rooms checked. Pass: ${checks.length - failures.length}. Fail: ${failures.length}.`;
    const text = failures.length ? `${totals} Nearest Loud rooms: ${failures.join(', ')}.` : totals;
    if (text.length <= 300) return { kind: 'analysis', nodeValues, text };

    // When the list is too long, put every failure's details on its own room.
    for (const result of checks) {
      if (!result.pass) nodeValues[result.id] = `Fail — ${names.get(result.nearest!)} at 1 step`;
    }
    return { kind: 'analysis', nodeValues, text: `${totals} Each failed room shows its nearest Loud room and distance.` };
  },
});
