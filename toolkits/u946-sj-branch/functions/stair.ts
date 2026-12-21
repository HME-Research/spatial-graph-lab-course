import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'stair', label: 'Stair', colour: '#814244',
  facade: { windowFraction: 0.24 },
  custom: { testClosure: { kind: 'boolean', default: true } }
})
