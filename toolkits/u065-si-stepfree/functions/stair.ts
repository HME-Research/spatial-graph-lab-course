import { defineFunction } from '@student-api';

/** A stair between floors. */
export default defineFunction({
  id: 'stair',
  label: 'Stair',
  colour: '#D62828',
  facade: { windowFraction: 0.2 },
  custom: {
    accessNeed: { kind: 'boolean', default: false },
  },
});
