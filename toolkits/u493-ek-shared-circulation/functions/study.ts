import { defineFunction } from '@student-api';

// Set editable defaults for the workspace shared by all three residents.
export default defineFunction({
  id: 'study',
  label: 'Study',
  colour: '#4f7cc0',
  custom: {
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 18 },
  },
});
