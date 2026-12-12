import { defineFunction } from '@student-api';

// Starting values for a new outdoor space.
export default defineFunction({
  id: 'outdoor',
  label: 'Outdoor space',
  colour: '#679862',
  facade: { windowFraction: 0 },
  custom: {
    orientation: { kind: 'enum', values: ['Unknown', 'N', 'E', 'S', 'W'], default: 'Unknown' },
    exposed: { kind: 'boolean', default: true },
  },
});
