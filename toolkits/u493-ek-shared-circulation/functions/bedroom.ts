import { defineFunction } from '@student-api';

// Set editable defaults for bedroom spaces.
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#b66e80',
  custom: {
    isPrivate: { kind: 'boolean', default: true },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 18 },
  },
});
