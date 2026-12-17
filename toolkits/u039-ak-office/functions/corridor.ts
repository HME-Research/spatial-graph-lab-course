import { defineFunction } from '@student-api'

export default defineFunction({
  id: 'corridor',
  label: 'Corridor',
  colour: '#D5D2CB',
  custom: { convertible: { kind: 'boolean', default: true } },
})
