import { defineDesignAnalysis } from '@student-api'
import { report, uses } from '../lib/reports'

export default defineDesignAnalysis({
  id: 'detailed-report',
  label: '04 — Detailed Report',
  inputs: [
    { kind: 'number', label: '1 Flows 2 Commons 3 Unreachable 4 Links', min: 1, max: 4, default: 1 },
    { kind: 'number', label: 'Page', min: 1, default: 1 },
  ],
  uses,
  run: report,
})
