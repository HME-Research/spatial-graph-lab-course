import { defineToolkit } from '@student-api';

// Define editable room attributes shared by all functions.
export default defineToolkit({
  name: 'u493-ek-shared-circulation',
  custom: {
    nodes: {
      roomName: {
        kind: 'text',
        label: 'Room Name',
        description: 'A name that distinguishes this room from others with the same function.',
      },
      isPrivate: {
        kind: 'boolean',
        label: 'Private space',
        description: 'Should other residents avoid passing through this room to reach another space?',
      },
      requiresIndependentAccess: {
        kind: 'boolean',
        label: 'Requires independent access',
        description: 'Must this room be reachable without passing through another private space?',
      },
      minimumArea: {
        kind: 'number',
        // The minimum is inclusive, so use the smallest positive number.
        min: Number.MIN_VALUE,
        label: 'Minimum area (m²)',
        description: 'The minimum floor area to retain after a layout change. Enter a positive value.',
      },
      needsDaylight: {
        kind: 'boolean',
        label: 'Needs daylight',
        description: 'Does the activity in this room require natural light?',
      },
      canTolerateNoise: {
        kind: 'boolean',
        label: 'Can tolerate noise',
        description: "Is some exterior noise acceptable for this room's intended use?",
      },
    },
  },
});
