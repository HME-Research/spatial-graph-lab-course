import { defineFunction } from '@student-api';

// Set editable defaults for shared circulation spaces.
export default defineFunction({
  id: 'shared-circulation',
  label: 'Shared Circulation',
  colour: '#328883',
  custom: {
    roomName: { kind: 'text', default: 'Shared Hall' },
    isPrivate: { kind: 'boolean', default: false },
    requiresIndependentAccess: { kind: 'boolean', default: true },
    minimumArea: { kind: 'number', min: Number.MIN_VALUE, default: 9 },
  },
});
