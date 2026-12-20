import { defineFunction } from '@student-api';

// Record whether the shared kitchen has a window.
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#54936b',
  custom: { privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], default: '1 Shared' }, hasWindow: { kind: 'boolean', default: true } },
});

