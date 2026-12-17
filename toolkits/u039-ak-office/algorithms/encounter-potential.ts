import { defineDesignAnalysis } from '@student-api'
import { encounters, uses } from '../lib/reports'

export default defineDesignAnalysis({
  id: 'encounter-potential',
  label: '02-B — Encounter Potential',
  inputs: [],
  uses,
  run: encounters,
})
