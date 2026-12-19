import { defineFunction } from '@student-api';

/** A bedroom. */
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#9B5DE5',
  facade: { windowFraction: 0.4 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
