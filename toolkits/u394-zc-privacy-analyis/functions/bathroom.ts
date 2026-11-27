import { defineFunction } from '@student-api';

/** Bathroom room with its own starting privacy score. */
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#62a8b0',
  facade: { windowFraction: 0.15 },
  custom: {
    // Set the starting privacy score for this room type.
    privacyLevel: { kind: 'number', min: 1, max: 5, default: 5 },
  },
});
