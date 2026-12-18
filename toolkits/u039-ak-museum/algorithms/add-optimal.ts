import { defineSpatialAlgorithm } from '@student-api';
import { optimise } from '../lib/optimise';

export default defineSpatialAlgorithm({
  id: 'add-optimal',
  label: '03-A Connection Optimisation',
  parameters: {
    priority: { kind: 'enum', values: ['Circulation', 'Adaptability', 'Minimum Intervention'],
      default: 'Circulation', label: 'Priority' },
    maximum: { kind: 'enum', values: ['1', '2', '3'], default: '1', label: 'Maximum new doors' },
    minimum: { kind: 'number', default: 0, min: 0, label: 'Minimum m² per exhibition' },
  },
  run(ctx) {
    return optimise(ctx);
  },
});
