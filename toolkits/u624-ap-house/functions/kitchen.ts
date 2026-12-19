import { defineFunction } from '@student-api';

/** Kitchen (privacy: shared by default). Cooking and eating. */
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#8cc63f',
  facade: { windowFraction: 0.3 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
