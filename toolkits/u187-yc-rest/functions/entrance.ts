import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'entrance', label: 'Entrance', colour: '#D8B267',
  facade: { windowFraction: 0 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: false },
    canSplit: { kind: 'boolean', default: false }
  }
});
