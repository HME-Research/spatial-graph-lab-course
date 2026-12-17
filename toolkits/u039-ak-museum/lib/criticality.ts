import type { Museum, removeConnection } from './graph';
import type { Multi, multi } from './partitions';
import type { tour } from './tours';

type Tools = { removeConnection: typeof removeConnection, multi: typeof multi, tour: typeof tour };

// Only singles are needed here. Compare each closure with this trial's own baseline.
function singles(m: Museum) {
  if (m.galleries.length < 2) return null;
  let affected = 0, sum = 0, max = 0;
  for (let i = 0; i < m.galleries.length; i++) {
    const after = m.search(m.entrance, 1 << i).depth;
    const isolated = m.galleries.filter((id, j) => j !== i && m.baseline.has(id) && after[j] === -1).length;
    if (isolated) affected++;
    sum += isolated;
    max = Math.max(max, isolated);
  }
  return { frequency: 100 * affected / m.galleries.length, mean: sum / m.galleries.length, max };
}

// Share the graph, partition and tour routines with the app and the Node report.
export function criticality(m: Museum, tools: Tools, existing?: Multi,
                            budget = { trials: 1800000, moves: 2000000 }, effort?: ReturnType<typeof tour>) {
  function evaluate(model: Museum, known?: Multi) {
    const data = known ?? tools.multi(model, budget, true);
    const counts: Record<string, number | null> = { total: data.total };
    for (const row of data.rows) counts[row.k] = row.count;
    const route = model === m && effort !== undefined ? effort : tools.tour(model, 'steps', 200000, budget);
    const status = model.unreachable.length ? 'impossible' : typeof route === 'string' ? 'incomplete' : 'complete';
    return { counts, closures: singles(model), unreachable: model.unreachable,
      tour: { status, steps: typeof route === 'string' ? null : route.steps } };
  }
  const baseline = evaluate(m, existing);
  const difference = (a: number | null, b: number | null) => a === null || b === null ? null : b - a;

  // Always remove from the original snapshot. Signed changes are modified minus baseline.
  const edges = m.edges.map(edge => {
    const modified = evaluate(tools.removeConnection(m, edge.id));
    const delta: Record<string, number | null> = {};
    for (const key of Object.keys(baseline.counts)) {
      delta[key] = difference(baseline.counts[key]!, modified.counts[key]!);
    }
    const a = baseline.closures, b = modified.closures;
    const closureChange = a && b ? {
      frequencyPoints: b.frequency - a.frequency, mean: b.mean - a.mean, max: b.max - a.max,
    } : null;
    return { id: edge.id, source: edge.source, target: edge.target, modified, delta, closureChange,
      immediatelyLost: modified.unreachable.filter(id => m.baseline.has(id)),
      stepsChange: difference(baseline.tour.steps, modified.tour.steps),
      becameImpossible: !baseline.unreachable.length && modified.unreachable.length > 0 };
  });

  // Never rank a partial set of changes. Ties keep the first (lowest) edge ID.
  const complete = baseline.counts.total != null && edges.every(e => e.delta.total != null);
  const worst = complete ? edges.filter(e => e.delta.total! < 0)
    .sort((a,b) => a.delta.total! - b.delta.total!)[0] : undefined;
  const tourIncomplete = baseline.tour.status === 'incomplete' ||
    edges.some(e => e.modified.tour.status === 'incomplete');
  return { baseline, edges, complete, tourIncomplete, worst,
    loss: complete && edges.length ? (worst ? -worst.delta.total! : 0) : null,
    improve: complete ? edges.filter(e => e.delta.total! > 0).length : null,
    reduce: complete ? edges.filter(e => e.delta.total! < 0).length : null };
}
