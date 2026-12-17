import { bfs, type Graph } from './graph';

type View = { id: number, custom: { readonly visibleSpaces?: unknown } };

// Read each source independently so a view never implies its reverse.
export function discovery(graph: Graph, galleries: number[], rooms: readonly View[]) {
  const exposure = new Map<number, number>(galleries.map(id => [id, 0]));
  const gaps: { source: number, target: number, gap: number }[] = [];
  const unreachable: string[] = [];
  const invalid: string[] = [];
  for (const room of rooms) {
    const targets = new Set<number>();
    for (const token of new Set(String(room.custom.visibleSpaces ?? '').split(',').map(s => s.trim()))) {
      if (!token) continue;
      const id = Number(token);
      if (!/^\d+$/.test(token) || !Number.isSafeInteger(id) || !graph.has(id)) {
        invalid.push(room.id + '→' + token);
      } else if (id !== room.id) targets.add(id);
    }
    // Count a view even when no physical route exists.
    if (!targets.size) continue;
    const { depth } = bfs(graph, room.id);
    for (const id of targets) {
      if (exposure.has(id)) exposure.set(id, exposure.get(id)! + 1);
      const pair = room.id + '→' + id;
      const steps = depth.get(id);
      if (steps === undefined) unreachable.push(pair);
      else gaps.push({ source: room.id, target: id, gap: steps - 1 });
    }
  }
  return { exposure, gaps, unreachable, invalid };
}

// Keep whole IDs or pairs and count any that cannot fit in the panel.
export function shortList(items: string[], limit: number) {
  let list = '';
  for (const [index, item] of items.entries()) {
    const next = list ? list + ', ' + item : item;
    const remaining = items.length - index - 1;
    const suffix = remaining ? ' +' + remaining + ' more' : '';
    if (next.length + suffix.length > limit) {
      if (!list) return String(items.length) + ' entries';
      return list + ' +' + (remaining + 1) + ' more';
    }
    list = next;
  }
  return list;
}

// Reserve room for invalid references without printing arbitrarily long input.
export function visualText(rows: string[], invalid: string[]) {
  if (invalid.length) rows.push('Invalid: ' + shortList(invalid, 40));
  return rows.join('\u2028').slice(0, 300);
}
