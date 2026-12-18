import { minimumInput, space } from '../lib/space';
import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { multi, permanentIds } from '../lib/partitions';
import { card, groupLabel } from '../lib/pattern-display';


export default defineDesignAnalysis({
  id: 'partition-viewer',
  label: 'Partition Viewer',
  inputs: [
    { kind: 'number', label: 'Exhibitions (2–4)', min: 2, max: 4, default: 2 },
    { kind: 'number', label: 'Pattern number', min: 1, default: 1 },
    minimumInput,
  ],
  uses: { nodeFields: ['exhibitionStatus', 'sharedCirculation'], edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Evaluate only resolved walkable edges on a separate graph.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const [k = 2, index = 1] = ctx.inputs;
    if (![2,3,4].includes(k) || !Number.isInteger(index) || index < 1) {
      return card('Choose 2, 3 or 4 exhibitions and a whole pattern number starting at 1.');
    }
    const area = space(ctx, ctx.inputs[2]);
    if (area.missing) return card('Gallery area missing. Cannot check minimum.');
    const permanent = permanentIds(ctx);
    if (typeof permanent === 'string') return card(permanent);
    const data = multi(m, undefined, false, [k], area.accepts, permanent);
    if (data.invalid) return card('Invalid permanent exhibition: ' + data.invalid + '. No valid patterns.');
    const row = data.rows[0]!;
    if (!row.complete) return card('Search limit reached. Pattern list incomplete.');
    if (row.truncated) return card('More than 20,000 patterns. Ordered viewing unavailable for this count.');
    const pattern = row.patterns[index - 1];
    if (!pattern) return card(row.count ? 'Choose a pattern from 1 to ' + row.count : 'No valid patterns for ' + k + ' exhibitions.');
    const groups = pattern.groups.map((g,i) => groupLabel(i, pattern.permanent) + ': ' + g.join(', '));
    return card('Pattern ' + index + '/' + row.count + ' · ' + k + ' exhibitions · ' +
      pattern.sizes.join('+') + ' · Closures: ' + pattern.cuts.length + '\u2028' + groups.join(' · ') +
      '\u2028Close edges: ' + (pattern.cuts.join(', ') || 'none'), index, pattern);
  },
});
