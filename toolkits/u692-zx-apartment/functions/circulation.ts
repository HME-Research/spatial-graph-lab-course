import { defineFunction } from '@student-api';

/** Circulation: a corridor, hall or landing that joins rooms; walking through it is fine. */
export default defineFunction({
  id: 'circulation',
  label: 'Circulation',
  colour: '#c9b99a',
  facade: { windowFraction: 0.2 },
});
