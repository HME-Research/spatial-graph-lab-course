import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { multi } from '../lib/partitions';
import { card } from '../lib/pattern-display';
import { transitions } from '../lib/transitions';
import { percent } from '../lib/pattern-display';

export default defineDesignAnalysis({
  id: 'transition-cost',
  label: '02-C4 Exhibition Transition Cost',
  inputs: [],
  uses: { edgeFields: ['walkable', 'sealable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Evaluate only resolved walkable edges on a separate graph.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const data = multi(m);
    const { all } = transitions(data);
    if (!all) return card('Partition search incomplete. Transition costs unavailable.');
    if (all.mean === null) return card('N/A. Fewer than two valid configurations.');
    const mean = Number(all.mean.toFixed(2));
    const text = 'Mean operations · Pairs: ' + all.pairs;
    if (!all.complete) return card(text + ' · Exact mean only. ' + all.reason, mean);
    const change = all.minimum!;
    const target = data.rows.find(r => r.k === change.to.k)!.patterns[change.to.index - 1];
    const key = (p: { k: number, index: number }) => p.k + '#' + p.index;
    return card(text + ' · Min: ' + all.min + ' · Max: ' + all.max +
      ' · ≤2: ' + percent(all.thresholds[1]!.percent) + '\u2028' + key(change.from) + ' → ' + key(change.to) +
      ' · Open: ' + (change.reopen.join(', ') || 'none') + ' · Close: ' + (change.close.join(', ') || 'none'),
      mean, target, [...change.reopen, ...change.close]);
  },
});
