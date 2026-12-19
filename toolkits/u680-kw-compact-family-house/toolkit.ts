import { defineToolkit } from '@student-api';

// A named bathroom is a household destination only when the family shares it.
export default defineToolkit({
  name: 'u680-kw-compact-family-house',
  defaultDesign: 'u680-kw-design-a',
  custom: {
    nodes: {
      roomName: { kind: 'text', label: 'Room name' },
      sharedBath: { kind: 'boolean', label: 'Shared bath', default: false,
        description: 'Can everyone use this bathroom? Only applies to bathrooms.' },
    },
  },
});
