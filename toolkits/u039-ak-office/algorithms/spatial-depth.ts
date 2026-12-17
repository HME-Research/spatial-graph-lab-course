import { defineDesignAnalysis } from '@student-api'
import { depth, uses } from '../lib/reports'

export default defineDesignAnalysis({
  id: 'spatial-depth',
  label: '01 — Spatial Depth (BFS)',
  inputs: [{ kind: 'node', label: 'Starting room' }],
  uses,
  run: depth,
})
