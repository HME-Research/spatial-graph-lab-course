import { defineDesignAnalysis } from '@student-api'
import { access, uses } from '../lib/reports'

export default defineDesignAnalysis({
  id: 'commons-accessibility',
  label: '02-C — Commons Accessibility',
  inputs: [],
  uses,
  run: access,
})
