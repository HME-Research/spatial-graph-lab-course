import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'boh', label: 'BOH', colour: '#A78FAE',
  custom: { sharedCirculation: { kind: 'boolean', default: false } },
});
