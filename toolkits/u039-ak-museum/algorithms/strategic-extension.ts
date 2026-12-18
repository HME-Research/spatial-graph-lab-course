import { defineSpatialAlgorithm } from '@student-api';
import { extend } from '../lib/extension';

export default defineSpatialAlgorithm({
  id: 'strategic-extension',
  label: '03-B Strategic Extension',
  parameters: {
    priority: { kind: 'enum', values: ['Circulation', 'Adaptability'], default: 'Adaptability', label: 'Priority' },
    width: { kind: 'number', min: 1, max: 32, default: 3, label: 'Gallery width (cells)' },
    depth: { kind: 'number', min: 1, max: 32, default: 2, label: 'Gallery depth (cells)' },
    rotate: { kind: 'boolean', default: true, label: 'Allow rotation' },
    maximum: { kind: 'enum', values: ['1', '2', '3'], default: '2', label: 'Maximum new doors' },
    minimum: { kind: 'number', min: 0, default: 0, label: 'Minimum m² per exhibition' },
  },
  run(ctx) {
    return extend(ctx);
  },
});
