import type { Pattern } from './partitions';

export function groupLabel(i: number, permanent = false, short = false) {
  if (permanent && !i) return short ? 'P' : 'Permanent';
  return (short ? 'T' : 'Temporary ') + 'ABCD'[i - Number(permanent)];
}

// Keep common rooms unassigned. A single edge highlight style covers all changes.
export function card(text: string, value?: number, pattern?: Pattern, edges = pattern?.cuts ?? []) {
  const nodeValues: Record<number, string> = {};
  pattern?.groups.forEach((group, i) => {
    for (const id of group) nodeValues[id] = groupLabel(i, pattern?.permanent, true);
  });
  return { kind: 'analysis' as const, text: text.length > 300 ? text.slice(0, 299) + '…' : text,
    ...(value === undefined ? {} : { value }), ...(pattern && { nodeValues }), highlightEdges: edges };
}

export function percent(value: number | null) {
  if (value === null) return 'N/A';
  return value > 0 && value < 0.01 ? '<0.01%' : value.toFixed(2) + '%';
}
