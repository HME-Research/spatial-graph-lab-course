import { defineToolkit } from '@student-api';

// Give the project readable field labels without supplying assumed values.
export default defineToolkit({
  name: 'u511-yz-resilience',
  custom: {
    nodes: {
      residentCount: { kind: 'number', min: 0, label: 'Resident count' },
      limitedMobilityResidents: { kind: 'number', min: 0, label: 'Residents with limited mobility' },
      shelterCapacity: { kind: 'number', min: 0, label: 'Maximum shelter capacity (people)' },
      medicalCapacity: { kind: 'number', min: 0, label: 'Medical service capacity (people per chosen period)' },
      resourceCapacity: { kind: 'number', min: 0, label: 'Resource supply capacity (chosen units)' },
      canConvert: { kind: 'boolean', label: 'Can convert to shelter' },
      temporaryCapacity: { kind: 'number', min: 0, label: 'Temporary shelter capacity (people)' },
      shelterActive: { kind: 'boolean', label: 'Temporary shelter active' },
      wheelchairAccessible: { kind: 'boolean', label: 'Wheelchair accessible' },
    },
  },
});
