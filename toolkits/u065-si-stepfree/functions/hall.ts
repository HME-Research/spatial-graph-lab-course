import { defineFunction } from '@student-api';

/** Corridors and landings that join rooms. */
export default defineFunction({
  id: 'hall',
  label: 'Hall / Landing',
  colour: '#F2D98B',
  facade: { windowFraction: 0.2 },
  custom: {
    accessNeed: { kind: 'boolean', default: false },
  },
});
