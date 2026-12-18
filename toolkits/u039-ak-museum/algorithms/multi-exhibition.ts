import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { multi, permanentIds } from '../lib/partitions';
import { card } from '../lib/pattern-display';
import { space, minimumInput } from '../lib/space';

export default defineDesignAnalysis({
  id: 'multi-exhibition',
  label: '02-B Exhibition Adaptability',
  inputs: [minimumInput],
  uses: { nodeFields: ['exhibitionStatus', 'sharedCirculation'], edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const area = space(ctx, ctx.inputs[0]);
    if (area.missing) return card('Gallery area missing. Cannot check minimum.');

    // Count each unlabelled partition once, including the two-exhibition case.
    const permanent = permanentIds(ctx);
    if (typeof permanent === 'string') return card(permanent);
    const data = multi(m, undefined, false, [2,3,4], area.accepts, permanent);
    const counts = data.rows.map(r => r.k + ' (' + data.offset + 'P+' + (r.k-data.offset) + 'T): ' + (r.count ?? 'incomplete')).join(' · ');
    const key = 'P permanent, T temporary. ';
    if (data.total === null) return card(key + counts + '. Search incomplete. Total and maximum unknown. ' + area.text);
    const pattern = data.rows.map(r => r.complete ? r.example : undefined).reverse().find(Boolean);
    const reason = data.invalid ? 'Invalid permanent exhibition: ' + data.invalid + '. ' : '';
    return card(`${reason}${key}${counts}. Total ${data.total}. Max tested feasible: ${pattern?.groups.length ?? 'none'}. ${area.text}`,
      data.total, pattern);
  },
});
