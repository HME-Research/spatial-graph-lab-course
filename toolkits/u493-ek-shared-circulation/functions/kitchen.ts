import { defineFunction } from '@student-api';

// Set editable defaults for kitchen spaces.
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#bb8059',
  custom: {
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 9 },
  },
});
