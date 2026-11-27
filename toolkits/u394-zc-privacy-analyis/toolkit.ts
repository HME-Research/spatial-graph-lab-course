import { defineToolkit } from '@student-api';

/** Small family houses with a privacy score for each room. */
export default defineToolkit({
  name: 'u394-zc-privacy-analyis',
  custom: {
    nodes: {
      privacyLevel: {
        kind: 'number',
        min: 1,
        max: 5,
        label: 'Privacy level',
        description: '1 is most public; 5 is most private.',
      },
    },
  },
});
