import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'workshop', label: 'Workshop', colour: '#66588D',
  facade: { windowFraction: 0.4 },
  custom: { testClosure: { kind: 'boolean', default: false } }
})
