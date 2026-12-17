import { defineFunction } from '@student-api'

export default defineFunction({
  id: 'meeting-room',
  label: 'Meeting Room',
  colour: '#D9BC80',
  custom: { convertible: { kind: 'boolean', default: true } },
})
