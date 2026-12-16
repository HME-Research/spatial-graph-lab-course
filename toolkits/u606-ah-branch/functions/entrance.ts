import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'entrance',
  label: "Entrance",
  colour: '#cca263',
  custom: { noise_levels: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Moderate' } },
});
