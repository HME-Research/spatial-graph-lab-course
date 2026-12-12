import { defineFunction } from '@student-api';

// Starting values for a new garden.
export default defineFunction({
  id: 'outdoor',
  label: 'Garden',
  colour: '#679862',
  facade: { windowFraction: 0 },
  custom: {
    orientation: { kind: 'enum', values: ['Unknown', 'N', 'E', 'S', 'W'], default: 'Unknown' },
    exposed: { kind: 'boolean', default: true },
  },
});
