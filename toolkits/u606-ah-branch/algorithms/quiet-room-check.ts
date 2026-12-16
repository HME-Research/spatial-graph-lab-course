import { defineDesignAnalysis } from '@student-api';
import { quietRoomCheck } from '../lib/noise';

// The app enables this check when the project contains its declared noise field.
export default defineDesignAnalysis({
  id: 'quiet-room-check',
  label: 'Quiet room check',
  description: 'Which quiet rooms are too close to noise? An indoor Quiet room fails if a Loud space is one or two connections away.',
  inputs: [],
  uses: { functions: ['garden'], nodeFields: ['noiselevel'] },
  run({ design, functions }) {
    // Give every indoor Quiet room a verdict in this single result.
    const checks = quietRoomCheck(design.nodes, design.edges);
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const names = new Map(design.nodes.map(room => [room.id, `${labels.get(room.function) ?? room.function} #${room.id}`]));
    const nodeValues: Record<number, string> = {};
    const failures = new Map<number, string>();
    for (const result of checks) {
      nodeValues[result.id] = result.pass ? '🟢 Pass' : '🔴 Fail';
      if (!result.pass) {
        const distance = result.steps === 1 ? '1 step' : '2 steps';
        failures.set(result.id, `${names.get(result.id)} → ${names.get(result.nearest!)} (${distance})`);
      }
    }
    if (!checks.length) return { kind: 'analysis', nodeValues, text: 'No indoor Quiet rooms to check.' };

    // Keep the summary within the app's 300-character limit, even for a large school.
    const totals = `🟢 Pass ${checks.length - failures.size}. 🔴 Fail ${failures.size}.`;
    const text = failures.size ? `${totals} Nearest Loud rooms: ${[...failures.values()].join(', ')}.` : totals;
    if (text.length <= 300) return { kind: 'analysis', nodeValues, text };

    // When the list is too long, put every failure's details on its own room.
    for (const [id, detail] of failures) {
      nodeValues[id] = `🔴 Fail — ${detail}`;
    }
    return { kind: 'analysis', nodeValues, text: `${totals} Each failed room shows its nearest Loud room and distance.` };
  },
});
