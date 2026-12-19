import { defineFunction } from '@student-api';

/** The front door and lobby where you arrive. */
export default defineFunction({
  id: 'entrance',
  label: 'Entrance',
  colour: '#E9C46A',
  facade: { windowFraction: 0.3 },
  custom: {
    accessNeed: { kind: 'boolean', default: false },
  },
});
