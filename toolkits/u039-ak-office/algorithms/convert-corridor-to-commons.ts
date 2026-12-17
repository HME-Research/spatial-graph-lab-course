import { defineSpatialAlgorithm } from '@student-api'
import { corridor } from '../lib/reports'

export default defineSpatialAlgorithm({
  id: 'convert-corridor-to-commons',
  label: '03-A — Convert Corridor to Commons',
  run: corridor,
})
