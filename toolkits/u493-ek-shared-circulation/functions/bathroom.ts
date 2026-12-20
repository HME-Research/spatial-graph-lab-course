import { defineFunction } from '@student-api';

// Set editable defaults for bathroom spaces.
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#8b7cac',
  custom: {
    isPrivate: { kind: 'boolean', default: true },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 9 },
  },
});
