import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'foyer', label: 'Foyer', colour: '#D39665',
  facade: { windowFraction: 0.38 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: false },
    canSplit: { kind: 'boolean', default: false }
  }
});
