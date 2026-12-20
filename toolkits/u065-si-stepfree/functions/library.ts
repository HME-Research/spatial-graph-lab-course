import { defineFunction } from '@student-api';

/** A library or quiet reading room. */
export default defineFunction({
  id: 'library',
  label: 'Library',
  colour: '#6A4C93',
  facade: { windowFraction: 0.4 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
