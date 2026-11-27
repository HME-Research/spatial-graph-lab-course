import { defineFunction } from '@student-api';

/** Entrance room with its own starting privacy score. */
export default defineFunction({
  id: 'entrance',
  label: 'Entrance',
  colour: '#c58b52',
  facade: { windowFraction: 0.15 },
  custom: {
    // Set the starting privacy score for this room type.
    privacyLevel: { kind: 'number', min: 1, max: 5, default: 1 },
  },
});
