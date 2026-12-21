import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'studio', label: 'Studio', colour: '#789754',
  facade: { windowFraction: 0.65 },
  custom: { testClosure: { kind: 'boolean', default: false } }
})
