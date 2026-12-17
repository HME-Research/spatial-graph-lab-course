import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'gallery', label: 'Gallery', colour: '#8DB3D3',
  facade: { windowFraction: 0 },
  custom: {
    publicAccess: { kind: 'boolean', default: true },
    hasSeating: { kind: 'boolean', default: false },
    canSplit: { kind: 'boolean', default: true }
  }
});
