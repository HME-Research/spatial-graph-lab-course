import { defineFunction } from '@student-api';

// Record supplies in a consistent unit chosen for the design.
export default defineFunction({
  id: 'resource-hub',
  label: 'Resource Hub',
  colour: '#c48a32',
  // Conversion keeps the original supply capacity.
  custom: {
    resourceCapacity: { kind: 'number', min: 0 },
    canConvert: { kind: 'boolean', default: false },
    temporaryCapacity: { kind: 'number', min: 0, default: 0 },
    shelterActive: { kind: 'boolean', default: false },
  },
});
