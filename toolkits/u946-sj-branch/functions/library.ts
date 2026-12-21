import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'library', label: 'Library', colour: '#46738C',
  facade: { windowFraction: 0.42 },
  custom: { testClosure: { kind: 'boolean', default: false } }
})
