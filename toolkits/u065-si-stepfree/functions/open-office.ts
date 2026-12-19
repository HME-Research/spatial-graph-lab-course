import { defineFunction } from '@student-api';

/** Open-plan workspace. */
export default defineFunction({
  id: 'open-office',
  label: 'Open Office',
  colour: '#264653',
  facade: { windowFraction: 0.6 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
