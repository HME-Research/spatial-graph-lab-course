import { defineFunction } from '@student-api';

/** A seminar or training room. */
export default defineFunction({
  id: 'seminar-room',
  label: 'Seminar Room',
  colour: '#FFCA3A',
  facade: { windowFraction: 0.4 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
