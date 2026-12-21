import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'cafe', label: 'Cafe', colour: '#339B91',
  facade: { windowFraction: 0.8 },
  custom: { testClosure: { kind: 'boolean', default: false } }
})
