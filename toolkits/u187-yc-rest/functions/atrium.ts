import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'atrium', label: 'Atrium', colour: '#459B98',
  facade: { windowFraction: 0 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: true },
    canSplit: { kind: 'boolean', default: false }
  }
});
