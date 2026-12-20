import { defineFunction } from '@student-api';

// Set editable defaults for entrance spaces.
export default defineFunction({
  id: 'entrance',
  label: 'Entrance',
  colour: '#60778a',
  custom: {
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 9 },
  },
});
