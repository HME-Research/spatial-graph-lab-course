import { defineSpatialAlgorithm } from '@student-api'
import { meeting } from '../lib/reports'

export default defineSpatialAlgorithm({
  id: 'convert-meeting-room-to-commons',
  label: '03-B — Convert Meeting Room to Commons',
  run: meeting,
})
