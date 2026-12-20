import { defineFunction } from '@student-api';

// Start each bedroom with one bed. Its floor area comes from the drawn footprint.
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#4f7cc0',
  custom: { privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], default: '2 Private' }, beds: { kind: 'number', min: 0, default: 1 } },
});

