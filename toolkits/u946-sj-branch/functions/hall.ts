import { defineFunction } from '@student-api'

// Set the programme colour, glazing and initial closure setting.
export default defineFunction({
  id: 'hall', label: 'Hall', colour: '#C75D40',
  facade: { windowFraction: 0.58 },
  custom: { testClosure: { kind: 'boolean', default: true } }
})
