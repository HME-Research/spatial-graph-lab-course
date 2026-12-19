// Test-only independent two-way enumeration for comparison with multi().
import type { Museum } from '../lib/graph';

type Partition = { a: number[], b: number[], cuts: number[] };

// Find gallery doors reachable from the entrance using only shared spaces.
function entryGalleries(m: Museum) {
  const common = new Set([m.entrance]);
  const entries = new Set<number>();
  const galleries = new Set(m.galleries);
  for (const room of common) {
    for (const next of m.graph.get(room)!) {
      if (galleries.has(next)) entries.add(next);
      else common.add(next);
    }
  }
  return entries;
}

// An exhibition needs one independent entry and internal gallery-only paths.
function validGroup(m: Museum, group: number[], entries: Set<number>, blocked: number) {
  const start = group.find(id => entries.has(id));
  return start !== undefined && m.search(start, blocked, true).reached === group.length;
}

// Break exact ties by the sorted IDs of the group containing the lowest ID.
function prefer(next: Partition, old: Partition | undefined, effortFirst: boolean) {
  if (!old) return true;
  const balance = Math.abs(next.a.length - next.b.length) - Math.abs(old.a.length - old.b.length);
  const effort = next.cuts.length - old.cuts.length;
  const difference = effortFirst ? effort || balance : balance || effort;
  if (difference) return difference < 0;
  for (let i = 0; i < Math.min(next.a.length, old.a.length); i++) {
    if (next.a[i] !== old.a[i]) return next.a[i]! < old.a[i]!;
  }
  return next.a.length < old.a.length;
}

// Both summaries use the same enumeration. A callback can collect every valid split.
export function partitions(m: Museum, record?: (split: Partition) => void) {
  const ids = m.galleries;
  const entries = entryGalleries(m);
  const total = (1 << (ids.length - 1)) - 1;
  const sizes: Record<string, number> = {};
  const distribution: Record<number, number> = {};
  let count = 0;
  let sum = 0;
  let balanced: Partition | undefined;
  let cheapest: Partition | undefined;
  // Precompute the two gallery bits for each physical edge.
  const galleryEdges = m.edges.filter(e => ids.includes(e.source) && ids.includes(e.target))
    .map(e => ({ id: e.id, open: e.relationship === 'open',
      endpoints: (1 << ids.indexOf(e.source)) | (1 << ids.indexOf(e.target)) }));
  for (let i = 1; i <= ids.length / 2; i++) sizes[i + '+' + (ids.length - i)] = 0;

  // Keep the first gallery in A and choose a non-empty B from the others.
  for (let mask = 1; mask <= total; mask++) {
    const a: number[] = [];
    const b: number[] = [];
    ids.forEach((id, i) => (i && (mask & (1 << (i - 1))) ? b : a).push(id));
    const maskB = mask << 1;
    const maskA = ((1 << ids.length) - 1) ^ maskB;
    if (!validGroup(m, a, entries, maskB) || !validGroup(m, b, entries, maskA)) continue;

    // Close every crossing gallery edge, never a shared-space connection.
    const cuts: number[] = [];
    let possible = true;
    for (const edge of galleryEdges) {
      if (!(edge.endpoints & maskA) || !(edge.endpoints & maskB)) continue;
      if (edge.open) {
        possible = false;
        break;
      }
      cuts.push(edge.id);
    }
    if (!possible) continue;
    const split = { a, b, cuts };
    const cost = cuts.length;
    const size = Math.min(a.length, b.length) + '+' + Math.max(a.length, b.length);
    sizes[size] = sizes[size]! + 1;
    distribution[cost] = (distribution[cost] ?? 0) + 1;
    count++;
    sum += cost;
    if (prefer(split, balanced, false)) balanced = split;
    if (prefer(split, cheapest, true)) cheapest = split;
    record?.(split);
  }
  const costs = Object.keys(distribution).map(Number);
  return { count, total, sizes, distribution, balanced, cheapest,
    ratio: total ? 100 * count / total : null,
    min: count ? Math.min(...costs) : null, max: count ? Math.max(...costs) : null,
    mean: count ? sum / count : null };
}
