import { defineFunction } from '@student-api';

/** A bathroom or shower room. */
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#00BBF9',
  facade: { windowFraction: 0.15 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
