import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'gallery', label: 'Gallery', colour: '#DBA987',
  facade: { windowFraction: 0.6 },
  custom: { testClosure: { kind: 'boolean', default: true } }
})
