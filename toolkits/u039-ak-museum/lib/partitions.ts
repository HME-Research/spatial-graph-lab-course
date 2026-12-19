import type { DesignAnalysisContext, SpatialAlgorithmContext } from '@student-api';
import type { Museum } from './graph';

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


// The project-wide dropdown also shows N/A on galleries. Validate before scoring.
export function permanentIds(ctx: DesignAnalysisContext | SpatialAlgorithmContext) {
  const ids: number[] = [];
  for (const room of ctx.design.nodes) {
    if (room.function !== 'gallery') continue;
    const fields = 'nodeCustom' in ctx ? ctx.nodeCustom(room.id) : room.custom;
    // Older designs without a stored value inherit Temporary.
    const status = fields.exhibitionStatus === undefined ? 'Temporary' : fields.exhibitionStatus;
    if (status === 'Permanent') ids.push(room.id);
    else if (status !== 'Temporary') return `Gallery ${room.id}: choose Temporary or Permanent for Exhibition Status.`;
  }
  return ids;
}

export type Pattern = { permanent?: boolean, groups: number[][], cuts: number[], sizes: number[], balance: number };

// S(n,k) adds one new singleton or puts the last gallery into an existing group.
export function stirling(n: number, k: number) {
  const counts = Array<number>(k + 1).fill(0);
  counts[0] = 1;
  for (let i = 1; i <= n; i++) {
    for (let j = k; j > 0; j--) counts[j] = counts[j - 1]! + j * counts[j]!;
    counts[0] = 0;
  }
  return counts[k]!;
}

// Sum of squared group sizes favours even splits at a fixed exhibition count.
function comparePatterns(a: Pattern, b: Pattern) {
  const first = a.groups.length - b.groups.length || a.balance - b.balance || a.cuts.length - b.cuts.length;
  if (first) return first;
  for (let i = 0; i < a.groups.length; i++) {
    const x = a.groups[i]!, y = b.groups[i]!;
    for (let j = 0; j < Math.min(x.length, y.length); j++) {
      if (x[j] !== y[j]) return x[j]! - y[j]!;
    }
    if (x.length !== y.length) return x.length - y.length;
  }
  return 0;
}

// Each bit represents one gallery in ascending ID order.
export function multi(m: Museum, budget = { trials: 900000 }, countsOnly = false, requested = [2,3,4],
                      accepts: (group: number[]) => boolean = () => true, permanent: number[] = []) {
  const ids = m.galleries;
  const entries = entryGalleries(m);
  const full = (1 << ids.length) - 1;
  const links = m.edges.filter(e => ids.includes(e.source) && ids.includes(e.target))
    .map(e => ({ id: e.id, fixed: e.relationship === 'open',
      ends: (1 << ids.indexOf(e.source)) | (1 << ids.indexOf(e.target)) }));
  const fixed = links.filter(e => e.fixed);
  // Count set bits without allocating a list for every rejected branch.
  function enough(mask: number, needed: number) {
    while (mask && needed > 0) {
      mask &= mask - 1;
      needed--;
    }
    return needed === 0;
  }
  const members = (mask: number) => ids.filter((_, i) => mask & (1 << i));

  // A connected group cannot span separate gallery-only components.
  const components: number[] = [];
  let unseen = full;
  while (unseen) {
    const first = members(unseen)[0]!;
    const { depth } = m.search(first, 0, true);
    let component = 0;
    ids.forEach((_, i) => { if (depth[i]! >= 0) component |= 1 << i; });
    components.push(component);
    unseen &= ~component;
  }

  // Validate the fixed group once before searching any temporary partitions.
  const fixedGroup = ids.reduce((mask,id,i) => permanent.includes(id) ? mask | (1 << i) : mask, 0);
  const temporary = full ^ fixedGroup;
  const offset = fixedGroup ? 1 : 0;
  function permanentError() {
    if (!fixedGroup) return;
    if (fixed.some(e => (e.ends & fixedGroup) && (e.ends & temporary))) return 'walkable Open boundary';
    const group = members(fixedGroup);
    if (!accepts(group)) return 'below minimum area';
    if (!group.some(id => entries.has(id))) return 'no independent entrance access';
    if (!validGroup(m, group, entries, temporary)) return 'disconnected galleries';
  }
  const invalid = permanentError();

  // Stage 1. Each gallery has a set of walkable gallery neighbours.
  const neighbours = ids.map(id => ids.reduce((mask,other,i) =>
    m.graph.get(id)!.has(other) ? mask | (1 << i) : mask, 0));
  const entryMask = ids.reduce((mask,id,i) => entries.has(id) ? mask | (1 << i) : mask, 0);

  // Flood from one gallery, staying inside the proposed group.
  function connected(group: number) {
    let reached = 0, pending = group & -group;
    while (pending) {
      const bit = pending & -pending;
      reached |= bit;
      const index = 31 - Math.clz32(bit);
      pending = (pending | neighbours[index]!) & group & ~reached;
    }
    return reached === group;
  }

  // Store valid groups by their lowest gallery ID. Keep a lookup for the final group.
  const byFirst = ids.map(() => [] as number[]);
  const valid = new Uint8Array(full + 1);
  function validateGroups() {
    if (invalid) return true;
    // Subtract one and mask out permanent galleries to visit every non-empty subset once.
    for (let group = temporary; group; group = (group - 1) & temporary) {
      if (--budget.trials < 0) return false;
      if (!connected(group) || !(group & entryMask)) continue;
      if (fixed.some(e => (e.ends & group) && (e.ends & ~group))) continue;
      if (!accepts(members(group))) continue;
      valid[group] = 1;
      byFirst[31 - Math.clz32(group & -group)]!.push(group);
    }
    return true;
  }
  const theoreticalCount = (k: number) => stirling(members(temporary).length, k - offset);
  function incomplete(k: number, theoretical = theoreticalCount(k)) {
    return { k, theoretical, complete: false as const, count: null, patterns: [], truncated: true };
  }

  // A partial list cannot prove that no group exists.
  if (!validateGroups()) {
    const rows: ReturnType<typeof enumerate>[] = requested.map(k => incomplete(k));
    return { rows, total: null, invalid, offset };
  }

  // Even with one permanent exhibition, every tested count needs a temporary group.
  if (!byFirst.some(groups => groups.length)) {
    const rows: ReturnType<typeof enumerate>[] = requested.map(k => {
      const theoretical = theoreticalCount(k);
      return { k, theoretical, complete: true, count: 0, patterns: [], truncated: false,
        example: undefined, sizes: {}, distribution: {}, frequencies: {},
        ratio: theoretical ? 0 : null, min: null, max: null, mean: null };
    });
    return { rows, total: 0, invalid, offset };
  }

  // Stage 2. Combine only groups retained in Stage 1.
  function enumerate(k: number) {
    const theoretical = theoreticalCount(k);
    const patterns: Pattern[] = [];
    const frequencies: Record<number, number> = {};
    const sizes: Record<string, number> = {};
    const distribution: Record<number, number> = {};
    let count = 0, sum = 0;
    let example: Pattern | undefined;
    const groups: number[] = fixedGroup ? [fixedGroup] : [];
    let remainingTrials = 300000;

    function accept() {
      count++;
      if (countsOnly) return;
      const cuts = links.filter(e => !groups.some(g => (g & e.ends) === e.ends)).map(e => e.id);
      const assignment = groups.map(members);
      const lengths = assignment.map(g => g.length).sort((a,b) => a-b);
      const key = lengths.join('+');
      sizes[key] = (sizes[key] ?? 0) + 1;
      distribution[cuts.length] = (distribution[cuts.length] ?? 0) + 1;
      sum += cuts.length;
      for (const id of cuts) frequencies[id] = (frequencies[id] ?? 0) + 1;
      const balance = lengths.reduce((s,n) => s + n*n, 0);
      const pattern = { permanent: !!fixedGroup, groups: assignment, cuts, sizes: lengths, balance };
      if (!example || comparePatterns(pattern, example) < 0) example = pattern;
      if (count <= 20000) patterns.push(pattern);
    }

    // The last group must cover exactly the galleries still unassigned.
    function visit(left: number, needed: number): boolean {
      if (needed === 1) {
        if (--remainingTrials < 0 || --budget.trials < 0) return false;
        if (valid[left]) {
          groups.push(left);
          accept();
          groups.pop();
        }
        return true;
      }

      // Requiring the lowest remaining ID removes permutations of the same groups.
      const first = 31 - Math.clz32(left & -left);
      for (const group of byFirst[first]!) {
        if (--remainingTrials < 0 || --budget.trials < 0) return false;
        if ((group & left) !== group) continue;
        const remaining = left ^ group;
        if (!enough(remaining, needed - 1)) continue;
        groups.push(group);
        if (!visit(remaining, needed - 1)) return false;
        groups.pop();
      }
      return true;
    }

    const impossible = !theoretical || components.length > k || entries.size < k || m.unreachable.length > 0;
    if (!impossible && !visit(temporary, k - offset)) return incomplete(k, theoretical);
    patterns.sort(comparePatterns);
    const costs = Object.keys(distribution).map(Number);
    return { k, theoretical, complete: true as const, count, patterns,
      truncated: count > patterns.length, example, sizes, distribution, frequencies,
      ratio: theoretical ? 100 * count / theoretical : null,
      min: costs.length ? Math.min(...costs) : null, max: costs.length ? Math.max(...costs) : null,
      mean: count && !countsOnly ? sum / count : null };
  }
  const rows = requested.map(enumerate);
  const total = rows.every(r => r.complete) ? rows.reduce((s,r) => s + (r.count ?? 0), 0) : null;
  return { rows, total, invalid, offset };
}

export type Multi = ReturnType<typeof multi>;
