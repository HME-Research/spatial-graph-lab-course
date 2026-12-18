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
    edges: {
      doorStatus: {
        kind: 'enum', values: ['open', 'closed'], default: 'open', label: 'Door status',
        description: 'A closed link stays in the design, but no route uses it. X2 closes bedroom and stair links that break its door rules.',
      },
      doorPosition: {
        kind: 'number', min: 0, max: 1, default: 0.5, label: 'Door position',
        description: 'Where the door sits along the shared wall: 0 = one end, 1 = the other end, 0.5 = middle. Used by the door-to-door distance; the plan drawing does not move the door.',
      },
    },
  },
});
