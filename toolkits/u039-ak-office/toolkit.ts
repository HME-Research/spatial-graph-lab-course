import { defineToolkit } from '@student-api'

export default defineToolkit({
  name: 'u039-ak-office',
  custom: {
    nodes: {
      areaPerPerson: { kind: 'number', default: 10, min: 0.01, label: 'Office area per person (m²)' },
      convertible: { kind: 'boolean', default: false },
    },
    edges: { walkable: { kind: 'boolean', default: true } },
  },
})
