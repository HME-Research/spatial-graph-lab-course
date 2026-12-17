import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, galleryIds } from '../lib/graph';
import { encounter } from '../lib/encounter';

export default defineDesignAnalysis({
  id: 'physical-encounter',
  label: '02-A Physical Encounter',
  inputs: [],
  uses: { functions: ['gallery'] },
  run(ctx) {
    // Count direct and routed relationships as one step each.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const galleries = galleryIds(ctx.design.nodes);
    if (!galleries.length) return { kind: 'analysis', text: 'Add a gallery first.' };
    const { scores, excluded } = encounter(graph, galleries);
    // Only galleries with reachable pairs contribute to the summary.
    const values = [...scores.values()];
    const rows: string[] = [];
    const nodeValues: Record<number, number> = {};
    if (values.length) {
      const mean = values.reduce((sum, score) => sum + score, 0) / values.length;
      const highest = Math.max(...values);
      const lowest = Math.min(...values);
      const percent = (score: number) => (score * 100).toFixed(2);

      // Compare before rounding, allowing for tiny differences in floating-point sums.
      const idsAt = (score: number) => [...scores]
        .filter(([, value]) => Math.abs(value - score) < 1e-12)
        .map(([id]) => id).join(', ');
      rows.push(
        'Mean Betweenness Centrality ' + percent(mean) + '%',
        'Highest Betweenness ' + percent(highest) + '% (IDs ' + idsAt(highest) + ')',
        'Lowest Betweenness ' + percent(lowest) + '% (IDs ' + idsAt(lowest) + ')',
      );

      // Keep graph percentages numeric so the app uses its light-to-dark gradient.
      for (const [id, score] of scores) nodeValues[id] = Number(percent(score));
    } else {
      rows.push('Betweenness unavailable (no reachable pairs of other galleries)');
    }
    if (excluded.size) rows.push('Excluded unreachable pairs ' + [...excluded].join(', '));
    return { kind: 'analysis', text: rows.join(' | '), nodeValues };
  },
});
