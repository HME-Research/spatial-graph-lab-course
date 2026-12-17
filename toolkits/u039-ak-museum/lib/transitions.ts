import type { Multi, Pattern } from './partitions';

// A connection changes state exactly when it belongs to only one cut set.
export function operations(from: number[], to: number[]) {
  const before = new Set(from), after = new Set(to);
  const reopen = from.filter(id => !after.has(id));
  const close = to.filter(id => !before.has(id));
  return { reopen, close, cost: reopen.length + close.length };
}

type Item = { k: number, index: number, pattern: Pattern };

// Count all unordered pairs and changes per edge without listing each transition.
export function transitions(data: Multi, limit = 500000) {
  const items: Item[] = [];
  let samePairs = 0, sameCost = 0;
  const frequencies: Record<string, number> = {};
  const chooseTwo = (n: number) => n * (n - 1) / 2;
  const changes = (n: number, freq: Record<string, number>) =>
    Object.values(freq).reduce((s, hits) => s + hits * (n - hits), 0);

  function summary(k: number | null, count: number, pairs: number, sum: number, complete: boolean) {
    const mean = pairs ? sum / pairs : null;
    if (!complete || pairs > limit) {
      return { k, count, pairs, mean, complete: false as const, reason: 'Pair or pattern limit reached' };
    }
    const selected = k ? items.filter(p => p.k === k) : items;
    const histogram: Record<number, number> = {};
    let min: number | null = null, max: number | null = null;
    const describe = (a: Item, b: Item) => ({
      from: { k: a.k, index: a.index }, to: { k: b.k, index: b.index },
      ...operations(a.pattern.cuts, b.pattern.cuts),
    });
    let minimum: ReturnType<typeof describe> | undefined;
    let maximum: ReturnType<typeof describe> | undefined;

    // Patterns are consecutive by exhibition count. Skip entire same-count blocks for mixed pairs.
    for (let i = 0; i < selected.length && pairs; i++) {
      const a = selected[i]!;
      const closed = new Set(a.pattern.cuts);
      const start = k === 0 ? i + (data.rows.find(r => r.k === a.k)!.count! - a.index + 1) : i + 1;
      for (let j = start; j < selected.length; j++) {
        const b = selected[j]!;
        let cost = closed.size + b.pattern.cuts.length;
        for (const id of b.pattern.cuts) if (closed.has(id)) cost -= 2;
        histogram[cost] = (histogram[cost] ?? 0) + 1;
        if (min === null || cost < min) { min = cost; minimum = describe(a, b); }
        if (max === null || cost > max) { max = cost; maximum = describe(a, b); }
      }
    }
    const thresholds = [1,2,3].map(atMost => {
      let number = 0;
      for (let i = 0; i <= atMost; i++) number += histogram[i] ?? 0;
      return { atMost, number, percent: pairs ? 100 * number / pairs : null };
    });
    return { k, count, pairs, mean, complete: true as const, histogram, thresholds, min, max, minimum, maximum };
  }

  const within = data.rows.map(row => {
    if (!row.complete) return { k: row.k, complete: false, reason: 'Partition search incomplete' };
    row.patterns.forEach((pattern, i) => items.push({ k: row.k, index: i + 1, pattern }));
    const pairs = chooseTwo(row.count);
    const cost = changes(row.count, row.frequencies);
    samePairs += pairs;
    sameCost += cost;
    for (const [id, hits] of Object.entries(row.frequencies)) frequencies[id] = (frequencies[id] ?? 0) + hits;
    return summary(row.k, row.count, pairs, cost, !row.truncated);
  });
  if (data.total === null) return { within, mixed: null, all: null };
  const pairs = chooseTwo(data.total);
  const cost = changes(data.total, frequencies);
  const complete = items.length === data.total;
  return { within, mixed: summary(0, data.total, pairs - samePairs, cost - sameCost, complete),
    all: summary(null, data.total, pairs, cost, complete) };
}
