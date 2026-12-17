import { defineDesignAnalysis } from '@student-api';
import { fmt, study } from '../lib/movement';

export default defineDesignAnalysis({
  id: 'missing-link',
  label: '02-B — Missing Link Potential',
  inputs: [],
  uses: { nodeFields: ['connectable'], edgeFields: ['walkable'] },
  run(ctx) {
    // Show the preferred door and identify all ties on mean distance.
    const { before, best, ties, trials } = study(ctx);
    if (!best) return { kind: 'analysis', text: '0 tested. No unlinked, connectable rooms share a wall.' };
    const { source, target, after, gain, maxGain } = best;
    const others = ties.slice(1, 3).map(t => t.source + '–' + t.target);
    const tied = others.length ? ` Also tied (${ties.length - 1}): ${others.join(', ')}${ties.length > 3 ? '…' : ''}.` : '';
    const change = before.pairs ? `Mean gain ${fmt(gain)}, max gain ${maxGain}.` : 'No baseline pairs.';
    const text = `${trials.length} tested. ${source}–${target}: mean ${fmt(after.mean)}, max ${after.max}. ` +
      `${change} Pairs ${before.pairs} → ${after.pairs}.${tied}`;
    const result = { kind: 'analysis' as const, text, highlightNodes: [source, target] };
    return before.pairs ? { ...result, value: gain } : result;
  },
});
