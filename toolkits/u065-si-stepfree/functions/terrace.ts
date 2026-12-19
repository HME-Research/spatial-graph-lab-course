import { defineFunction } from '@student-api';

/** Private outdoor space. */
export default defineFunction({
  id: 'terrace',
  label: 'Terrace',
  colour: '#7CC9A6',
  facade: { windowFraction: 0.0 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
