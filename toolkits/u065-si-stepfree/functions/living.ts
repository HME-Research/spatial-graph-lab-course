import { defineFunction } from '@student-api';

/** Living room or living/kitchen. */
export default defineFunction({
  id: 'living',
  label: 'Living',
  colour: '#F4A261',
  facade: { windowFraction: 0.6 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
