import { defineFunction } from '@student-api';

/** A garage: a noisy room for cars, with one car space by default. */
export default defineFunction({
  id: 'garage',
  label: 'Garage',
  colour: '#5a5a66',
  facade: { windowFraction: 0.05 },
  custom: {
    // This Function's own default for the toolkit attribute `carSpaces` (toolkit.ts).
    carSpaces: { kind: 'number', min: 0, default: 1 },
  },
});
