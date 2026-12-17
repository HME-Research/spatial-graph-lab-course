import { defineDesignAnalysis } from '@student-api'
import { traffic, uses } from '../lib/reports'

export default defineDesignAnalysis({
  id: 'traffic-load',
  label: '02-A — Traffic Load',
  inputs: [],
  uses,
  run: traffic,
})
