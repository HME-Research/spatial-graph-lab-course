import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, galleryIds } from '../lib/graph';
import { encounter } from '../lib/encounter';

export default defineDesignAnalysis({
  id: 'physical-encounter',
  label: '02-A Physical Encounter',
  inputs: [],
  uses: { edgeFields: ['walkable'], functions: ['gallery'] },
  run(ctx) {
    // Count each walkable direct or routed connection as one step.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const galleries = galleryIds(ctx.design.nodes);
    if (!galleries.length) return { kind: 'analysis', text: 'Add a gallery first.' };
    const { scores, excluded } = encounter(graph, galleries);
    // Only galleries with reachable pairs contribute to the summary.
    const values = [...scores.values()];
    const rows: string[] = [];
    const nodeValues: Record<number, number> = {};
    let meanPercent: number | undefined;
    if (values.length) {
      const mean = values.reduce((sum, score) => sum + score, 0) / values.length;
      const highest = Math.max(...values);
      const lowest = Math.min(...values);
      const percent = (score: number) => (score * 100).toFixed(2);

      // Compare before rounding, allowing for tiny differences in floating-point sums.
      const galleriesAt = (score: number) => {
        const ids = [...scores]
          .filter(([, value]) => Math.abs(value - score) < 1e-12)
          .map(([id]) => id);
        return (ids.length === 1 ? 'Gallery ' : 'Galleries ') + ids.join(', ');
      };
      // The large result accepts only a number, so put its unit in the detail.
      meanPercent = Number(percent(mean));
      rows.push(
        'Mean (%)',
        'Max: ' + percent(highest) + '% (' + galleriesAt(highest) + ')',
        'Min: ' + percent(lowest) + '% (' + galleriesAt(lowest) + ')',
      );

      // Keep graph percentages numeric so the app uses its light-to-dark gradient.
      for (const [id, score] of scores) nodeValues[id] = Number(percent(score));
    } else {
      rows.push('Betweenness unavailable (no reachable pairs of other galleries)');
    }
    if (excluded.size) rows.push('Excluded unreachable pairs ' + [...excluded].join(', '));
    // Omit the primary number when no gallery has a valid score.
    return {
      kind: 'analysis',
      ...(meanPercent !== undefined && { value: meanPercent }),
      text: rows.join('\u2028'),
      nodeValues,
    };
  },
});
