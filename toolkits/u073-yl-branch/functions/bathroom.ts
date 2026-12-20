import { defineFunction } from '@student-api';

export default defineFunction({ id: 'bathroom', label: 'Bathroom', colour: '#8c80af', custom: { privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], default: '2 Private' } } });

