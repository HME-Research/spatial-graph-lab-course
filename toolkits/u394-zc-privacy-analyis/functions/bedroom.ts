import { defineFunction } from '@student-api';

/** Bedroom room with its own starting privacy score. */
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#6688b8',
  facade: { windowFraction: 0.35 },
  custom: {
    // Set the starting privacy score for this room type.
    privacyLevel: { kind: 'number', min: 1, max: 5, default: 4 },
  },
});
