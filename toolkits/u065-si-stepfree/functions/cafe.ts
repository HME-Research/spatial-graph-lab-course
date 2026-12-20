import { defineFunction } from '@student-api';

/** A café or shared break space. */
export default defineFunction({
  id: 'cafe',
  label: 'Café',
  colour: '#FF9F68',
  facade: { windowFraction: 0.6 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
