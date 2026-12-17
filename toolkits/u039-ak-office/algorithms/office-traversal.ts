import { defineDesignAnalysis } from '@student-api'
import { traversal, uses } from '../lib/reports'

export default defineDesignAnalysis({
  id: 'office-traversal',
  label: '02-D — Office Traversal',
  inputs: [],
  uses,
  run: traversal,
})
