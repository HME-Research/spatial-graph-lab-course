import { defineFunction } from '@student-api';

/** Study (privacy: private by default). Home office: needs quiet for work. */
export default defineFunction({
  id: 'study',
  label: 'Study',
  colour: '#8e5cc9',
  facade: { windowFraction: 0.35 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'private' },
  },
});
