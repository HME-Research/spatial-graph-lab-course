import { defineFunction } from '@student-api';

export default defineFunction({ id: 'entrance', label: 'Entrance', colour: '#ce7968', custom: { privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], default: '0 Public' } } });

