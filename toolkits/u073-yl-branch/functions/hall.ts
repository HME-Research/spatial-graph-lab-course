import { defineFunction } from '@student-api';

export default defineFunction({ id: 'hall', label: 'Hall', colour: '#b1a797', custom: { privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], default: '1 Shared' } } });

