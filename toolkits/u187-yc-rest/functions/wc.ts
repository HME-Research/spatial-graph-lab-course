import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'wc', label: 'WC', colour: '#889CA7',
  facade: { windowFraction: 0 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: false },
    canSplit: { kind: 'boolean', default: false }
  }
});
