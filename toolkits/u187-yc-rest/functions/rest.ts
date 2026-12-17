import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'rest', label: 'Rest area', colour: '#63AB83',
  facade: { windowFraction: 0.38 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: true },
    canSplit: { kind: 'boolean', default: false }
  }
});
