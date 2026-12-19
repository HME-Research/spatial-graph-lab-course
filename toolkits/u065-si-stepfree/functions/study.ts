import { defineFunction } from '@student-api';

/** A study or home office. */
export default defineFunction({
  id: 'study',
  label: 'Study',
  colour: '#F15BB5',
  facade: { windowFraction: 0.4 },
  custom: {
    accessNeed: { kind: 'boolean', default: false },
  },
});
