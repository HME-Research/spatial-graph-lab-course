import { defineFunction } from '@student-api';

/** Circulation room with its own starting privacy score. */
export default defineFunction({
  id: 'circulation',
  label: 'Circulation',
  colour: '#9b8ab8',
  facade: { windowFraction: 0.1 },
  custom: {
    // Set the starting privacy score for this room type.
    privacyLevel: { kind: 'number', min: 1, max: 5, default: 3 },
  },
});
