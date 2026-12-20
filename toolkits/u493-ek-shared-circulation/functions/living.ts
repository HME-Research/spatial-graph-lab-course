import { defineFunction } from '@student-api';

// Set editable defaults for living room spaces.
export default defineFunction({
  id: 'living',
  label: 'Living Room',
  colour: '#80a58a',
  custom: {
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 18 },
  },
});
