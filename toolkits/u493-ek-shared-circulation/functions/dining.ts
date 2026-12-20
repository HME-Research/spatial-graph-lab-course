import { defineFunction } from '@student-api';

// Set editable defaults for dining room spaces.
export default defineFunction({
  id: 'dining',
  label: 'Dining Room',
  colour: '#c8b66c',
  custom: {
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 9 },
  },
});
