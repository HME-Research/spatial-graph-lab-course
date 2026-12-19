import { defineFunction } from '@student-api';

/** A meeting room. */
export default defineFunction({
  id: 'meeting-room',
  label: 'Meeting Room',
  colour: '#457B9D',
  facade: { windowFraction: 0.4 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
