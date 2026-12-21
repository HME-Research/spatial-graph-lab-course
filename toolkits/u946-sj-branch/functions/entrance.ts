import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'entrance', label: 'Entrance', colour: '#D69231',
  facade: { windowFraction: 0.85 },
  custom: { testClosure: { kind: 'boolean', default: false } }
})
