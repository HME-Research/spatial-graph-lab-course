import { defineToolkit } from '@student-api';

// Name the toolkit and label the fields shared across its rooms.
export default defineToolkit({
  name: 'u821-dc-final-submission',
  custom: {
    nodes: {
      zone: { kind: 'enum', values: ['public', 'private', 'service', 'circulation'], label: 'Architectural zone' },
      privacy: { kind: 'enum', values: ['shared', 'household', 'restricted'], label: 'Privacy classification' },
      roomName: { kind: 'text', label: 'Room name' },
      collectiveAccess: { kind: 'boolean', label: 'Collective access' },
      residentGroup: { kind: 'enum', values: ['A', 'B', 'C', 'D', 'E', 'F', 'All'], label: 'Resident group' },
      floorLevel: { kind: 'number', min: 0, label: 'Planned floor level' },
    },
  },
});
