import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'meeting', label: 'Meeting', colour: '#BD749B',
  facade: { windowFraction: 0.38 },
  custom: { testClosure: { kind: 'boolean', default: false } }
})
