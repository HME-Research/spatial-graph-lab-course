import { defineFunction } from '@student-api';

// Record how many students can sit together in the living room.
export default defineFunction({
  id: 'living-room',
  label: 'Living room',
  colour: '#d49754',
  custom: { privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], default: '1 Shared' }, seats: { kind: 'number', min: 0, default: 4 } },
});

