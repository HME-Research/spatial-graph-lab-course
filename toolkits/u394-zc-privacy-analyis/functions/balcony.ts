import { defineFunction } from '@student-api';

/** Balcony room with its own starting privacy score. */
export default defineFunction({
  id: 'balcony',
  label: 'Balcony',
  colour: '#73a987',
  facade: { windowFraction: 0.75 },
  custom: {
    // Set the starting privacy score for this room type.
    privacyLevel: { kind: 'number', min: 1, max: 5, default: 2 },
  },
});
