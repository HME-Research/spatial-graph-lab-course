import { defineFunction } from '@student-api';

/** Office reception and waiting. */
export default defineFunction({
  id: 'reception',
  label: 'Reception',
  colour: '#2A9D8F',
  facade: { windowFraction: 0.5 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
