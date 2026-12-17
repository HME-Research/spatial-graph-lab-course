import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'cloaks', label: 'Cloakroom', colour: '#B5B7AB',
  facade: { windowFraction: 0 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: false },
    canSplit: { kind: 'boolean', default: false }
  }
});
