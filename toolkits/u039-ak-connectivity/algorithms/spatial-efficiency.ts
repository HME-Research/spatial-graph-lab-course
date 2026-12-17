import { defineDesignAnalysis } from '@student-api';
import { efficiency, fmt, movement, routes } from '../lib/movement';

export default defineDesignAnalysis({
  id: 'spatial-efficiency',
  label: '02-A — Spatial Efficiency',
  inputs: [],
  uses: { edgeFields: ['walkable'] },
  run(ctx) {
    // Count each unordered pair once.
    const { pairs, unreachable, mean, max } = efficiency(routes(movement(ctx)));
    const counts = `${pairs} reachable pairs, ${unreachable} unreachable.`;
    if (!pairs) return { kind: 'analysis', text: counts + ' Mean and maximum undefined.' };
    return { kind: 'analysis', value: mean, text: `Mean ${fmt(mean)}, max ${max}. ${counts}` };
  },
});
