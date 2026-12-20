import { defineFunction } from '@student-api';

/** A studio or workshop for making and project work. */
export default defineFunction({
  id: 'studio',
  label: 'Studio',
  colour: '#1982C4',
  facade: { windowFraction: 0.5 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
