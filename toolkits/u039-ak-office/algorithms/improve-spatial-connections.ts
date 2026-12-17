import { defineSpatialAlgorithm } from '@student-api'
import { connect } from '../lib/reports'

export default defineSpatialAlgorithm({
  id: 'improve-spatial-connections',
  label: '03-C — Improve Spatial Connections',
  run: connect,
})
