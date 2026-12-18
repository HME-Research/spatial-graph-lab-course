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
    const lines = [
      ...data.rows.map(r => `${r.k} Exhibitions (${data.offset}P+${r.k - data.offset}T): ${r.count}`),
      'Maximum Feasible Exhibitions (2–4): ' + (pattern?.groups.length ?? 'none'),
      'Gallery Floor Area: ' + (area.gallery === undefined ? 'N/A' : area.gallery + ' m²'),
      'Total Modelled Floor Area: ' + (area.total === undefined ? 'N/A' : area.total + ' m²'),
      'Gallery Floor Area Ratio: ' + area.ratio,
      key.trim(),
    ];
    if (data.invalid) lines.unshift('Invalid permanent exhibition: ' + data.invalid + '.');
    return card(lines.join('\u2028'), data.total, pattern);
  },
});
