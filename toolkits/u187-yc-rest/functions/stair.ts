import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'stair', label: 'Stair hall', colour: '#AE9EC6',
  facade: { windowFraction: 0.15 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: false },
    canSplit: { kind: 'boolean', default: false }
  }
});
