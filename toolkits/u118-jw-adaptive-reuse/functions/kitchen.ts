import { defineFunction } from '@student-api';

// Food preparation for occupants of the building.
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#BB7050',
  facade: { windowFraction: 0.3 },
});
