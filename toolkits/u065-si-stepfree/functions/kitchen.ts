import { defineFunction } from '@student-api';

/** Kitchen of a home or office. */
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#E76F51',
  facade: { windowFraction: 0.4 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
