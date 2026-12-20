import { defineFunction } from '@student-api';

/** An open-air courtyard inside the building. */
export default defineFunction({
  id: 'courtyard',
  label: 'Courtyard',
  colour: '#9CCB86',
  facade: { windowFraction: 0.0 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
