import type { Museum } from './graph';
import { circulation, circulationResult } from './circulation';
import { tour } from './tours';
import { closures } from './closures';
import { partitions } from './partitions';

// Keep the primary number separate from the small text in the result card.
function result(text: string, value?: number) {
  const short = text.length <= 300 ? text : text.slice(0, 299) + '…';
  return { kind: 'analysis' as const, text: short,
    ...(value === undefined ? {} : { value: Number(value.toFixed(2)) }) };
}

export function sequences(m: Museum) {
  if (m.unreachable.length) {
    return result('Valid sequences · Revisit-free: Impossible · Diversity ratio: 0.00% · Unreachable: ' +
      m.unreachable.join(', '), 0);
  }
  return circulationResult(circulation(m.graph, m.galleries, m.entrance), m.galleries.length);
}

// Recover one real edge per movement. Repeated traversals appear in the route text.
export function movement(m: Museum, priority: 'steps' | 'revisits') {
  const chosen = tour(m, priority);
  if (typeof chosen === 'string') return result(chosen);
  const { steps, revisits, route } = chosen;
  const visits: Record<number, number> = {};
  for (const id of m.galleries) visits[id] = priority === 'steps' ? 0 : -1;
  const highlights = new Set<number>();
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1]!;
    const to = route[i]!;
    if (visits[to] !== undefined) visits[to]++;
    const edge = m.edges.find(e => (e.source === from && e.target === to) ||
      (e.target === from && e.source === to));
    if (edge) highlights.add(edge.id);
  }

  // Compare the minimum-revisit route with the independent shortest tour.
  let text = 'Steps per gallery: ' + (steps / m.galleries.length).toFixed(2) +
    ' · Gallery revisits: ' + revisits;
  if (priority === 'revisits') {
    const shortest = tour(m, 'steps');
    text = 'Steps: ' + steps;
    if (typeof shortest === 'string') text += ' · Additional movement unavailable. ' + shortest;
    else {
      const extra = steps - shortest.steps;
      const percent = shortest.steps ? (100 * extra / shortest.steps).toFixed(2) + '%' : 'N/A';
      text += ' · Additional steps: ' + extra + ' (' + percent + ')';
    }
  }
  return { ...result(text + '\u2028Route: ' + route.join(' → '), chosen[priority]),
    nodeValues: visits, highlightEdges: [...highlights] };
}

// Show the single-closure results. Keep the complete table in closures().
export function impact(m: Museum, metric: 'isolation' | 'detour') {
  const data = closures(m);
  if (typeof data === 'string') return result(data);
  const row = data.details[0]!;
  const baseline = m.unreachable.length ? 'Baseline unreachable: ' + m.unreachable.join(', ') + '\u2028' : '';
  if (metric === 'isolation') {
    const text = 'Single closures causing isolation (%) · Max: ' + row.maxIsolation +
      ' · Mean: ' + row.meanIsolation.toFixed(2) + ' · Minimum closure: ' + (data.minimum ?? 'none') +
      ' · Worst single: ' + row.worstIsolation.join(', ');
    return { ...result(text + '\u2028' + baseline, row.frequency), nodeValues: data.isolation };
  }
  const note = ' · With isolation: ' + row.affected + ' · No comparison: ' + row.noComparison;
  if (row.maxDetour === null) return result('Detour N/A' + note + '\u2028' + baseline);
  const text = 'Max extra steps · Mean: ' + row.meanDetour!.toFixed(2) +
    ' · Worst single: ' + row.worstDetour.join(', ') + note;
  return { ...result(text + '\u2028' + baseline, row.maxDetour), nodeValues: data.detour };
}

function distribution(counts: Record<string, number>) {
  return Object.entries(counts).map(([key, count]) => key + ': ' + count).join(', ');
}

// Categorical node values let the application distinguish the exhibitions.
export function exhibitions(m: Museum, mode: 'diversity' | 'effort') {
  const data = partitions(m);
  const diversity = mode === 'diversity';
  const example = diversity ? data.balanced : data.cheapest;
  const ratio = data.ratio === null ? 'N/A' : data.ratio.toFixed(2) + '%';
  if (!example) return diversity ? result('No valid partition · Ratio: ' + ratio, 0)
    : result('N/A. No valid partition.');
  const values: Record<number, string> = {};
  for (const id of example.a) values[id] = 'Exhibition A';
  for (const id of example.b) values[id] = 'Exhibition B';
  const summary = diversity
    ? result('Valid partitions · Ratio: ' + ratio + '\u2028By size · ' + distribution(data.sizes), data.count)
    : result('Mean closures · Min: ' + data.min + ' · Max: ' + data.max +
      '\u2028Closures: partitions · ' + distribution(data.distribution), data.mean!);
  return { ...summary, nodeValues: values, highlightEdges: diversity ? [] : example.cuts };
}
