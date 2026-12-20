import { defineFunction } from '@student-api';

// Set editable defaults for storage rooms.
export default defineFunction({
  id: 'storage',
  label: 'Storage',
  colour: '#9b9a8f',
  custom: {
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 9 },
  },
});
