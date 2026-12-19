import { defineFunction } from '@student-api';

/** Cupboards and stores. */
export default defineFunction({
  id: 'storage',
  label: 'Storage',
  colour: '#ADB5BD',
  facade: { windowFraction: 0.0 },
  custom: {
    accessNeed: { kind: 'boolean', default: false },
  },
});
