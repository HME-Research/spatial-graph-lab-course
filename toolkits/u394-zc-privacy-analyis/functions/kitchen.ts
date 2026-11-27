import { defineFunction } from '@student-api';

/** Kitchen room with its own starting privacy score. */
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#d98555',
  facade: { windowFraction: 0.4 },
  custom: {
    // Set the starting privacy score for this room type.
    privacyLevel: { kind: 'number', min: 1, max: 5, default: 2 },
  },
});
