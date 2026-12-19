import { defineFunction } from '@student-api';

/** A wheelchair-accessible toilet. */
export default defineFunction({
  id: 'accessible-wc',
  label: 'Accessible WC',
  colour: '#48CAE4',
  facade: { windowFraction: 0.1 },
  custom: {
    accessNeed: { kind: 'boolean', default: true },
  },
});
