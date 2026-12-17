import { defineSpatialAlgorithm } from '@student-api';
import { proposal } from '../lib/movement';

export default defineSpatialAlgorithm({
  id: 'add-optimal',
  label: '03 — Add Optimal Connection',
  run(ctx) {
    // Preview exactly the door ranked first by 02-B if it improves the mean.
    return { kind: 'transformation', ...proposal(ctx) };
  },
});
