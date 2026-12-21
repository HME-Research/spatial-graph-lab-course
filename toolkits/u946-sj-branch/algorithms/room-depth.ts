import { defineDesignAnalysis } from '@student-api'
import { depths } from '../lib/routes'

export default defineDesignAnalysis({
  id: 'room-depth', label: '01 · Spatial depth (BFS)',
  description: 'Select a starting room. Colours show steps from zero. Unreachable rooms have no value.',
  inputs: [{ kind: 'node', label: 'Start' }], uses: { nodeFields: ['roomName'] },
  run({ design, inputs }) {
    // A search needs a starting room that belongs to this design.
    const start = inputs[0]
    if (start == null || !design.nodes.some(n => n.id === start)) {
      return { kind: 'analysis', text: 'Select a starting room.' }
    }
    // Only reached rooms receive a depth and a colour.
    const d = depths(design.edges, start)
    const max = Math.max(...d.values())
    // Report every tie using its room name and ID.
    const names = design.nodes.filter(n => d.get(n.id) === max)
      .map(n => {
        const name = n.custom.roomName
        return (typeof name === 'string' && name.trim() || n.function) + ' #' + n.id
      })
    return { kind: 'analysis', value: max, nodeValues: Object.fromEntries(d),
      text: 'Deepest (' + max + ' steps): ' + names.join(', ') + '. Unreachable: ' + (design.nodes.length - d.size) + '.' }
  }
})
