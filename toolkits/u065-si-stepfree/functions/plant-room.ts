import { defineFunction } from '@student-api';

/** Building services, reached from outside. */
export default defineFunction({
  id: 'plant-room',
  label: 'Plant Room',
  colour: '#6C757D',
  facade: { windowFraction: 0.0 },
  custom: {
    accessNeed: { kind: 'boolean', default: false },
  },
});
