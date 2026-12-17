import type { Museum } from './graph';

// Start one row for each possible number of closed galleries.
function emptyRow(size: number) {
  return {
    size, combinations: 0, affected: 0, maxIsolation: -1, totalIsolation: 0,
    worstIsolation: [] as number[], noComparison: 0, totalDetour: 0,
    maxDetour: null as number | null, worstDetour: [] as number[],
  };
}

// One BFS per combination supplies both isolation and detour statistics.
export function closures(m: Museum) {
  const ids = m.galleries;
  if (ids.length < 2) return 'N/A. At least two galleries are required for closures.';
  const rows = Array.from({ length: ids.length - 1 }, (_, i) => emptyRow(i + 1));
  const isolation: Record<number, number> = {};
  const detour: Record<number, number> = {};
  const end = (1 << ids.length) - 1;
  for (let mask = 1; mask < end; mask++) {
    const closed = ids.filter((_, i) => mask & (1 << i));
    const row = rows[closed.length - 1]!;

    const after = m.search(m.entrance, mask).depth;
    let isolated = 0;
    let extra = 0;
    let comparable = 0;

    // Count only open galleries that were reachable before the closure.
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!;
      const before = m.baseline.get(id);
      if (before === undefined || (mask & (1 << i))) continue;
      const distance = after[i]!;
      if (distance === -1) isolated++;
      else {
        comparable++;
        extra += distance - before;
      }
    }
    row.combinations++;
    if (isolated) row.affected++;
    row.totalIsolation += isolated;
    if (isolated > row.maxIsolation) {
      row.maxIsolation = isolated;
      row.worstIsolation = closed;
    }
    if (closed.length === 1) isolation[closed[0]!] = isolated;

    // A lack of comparable galleries is different from a measured zero detour.
    if (!comparable) {
      row.noComparison++;
      continue;
    }
    if (closed.length === 1) detour[closed[0]!] = extra;
    row.totalDetour += extra;
    if (row.maxDetour === null || extra > row.maxDetour) {
      row.maxDetour = extra;
      row.worstDetour = closed;
    }
  }
  const details = rows.map(row => {
    const eligible = row.combinations - row.noComparison;
    return { ...row, meanIsolation: row.totalIsolation / row.combinations,
      frequency: 100 * row.affected / row.combinations,
      meanDetour: eligible ? row.totalDetour / eligible : null };
  });
  const minimum = details.find(row => row.affected)?.size ?? null;
  return { details, minimum, isolation, detour, unreachable: m.unreachable };
}
