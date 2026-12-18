import { defineSpatialAlgorithm } from '@student-api';
import { optimise } from '../lib/optimise';

export default defineSpatialAlgorithm({
  id: 'add-optimal',
  label: '03-A Connection Optimisation',
  parameters: {
    priority: { kind: 'enum', values: ['Circulation', 'Adaptability'],
      default: 'Circulation', label: 'Priority' },
    minimum: { kind: 'number', default: 0, min: 0, label: 'Minimum m² per exhibition' },
  },
  run(ctx) {
    return optimise(ctx);
  },
});
