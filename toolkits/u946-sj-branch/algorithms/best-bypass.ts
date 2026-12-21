import { defineSpatialAlgorithm } from '@student-api'
import { losses } from '../lib/routes'

export default defineSpatialAlgorithm({
  id: 'best-bypass', label: '03 · Add best bypass',
  run(ctx) {
    // Use the same trials as Critical spaces.
    const { nodes, edges } = ctx.design
    const entrances = nodes.filter(n => n.function === 'entrance')
    if (entrances.length !== 1) return { kind: 'transformation', operations: [], summary: 'Provide exactly one Entrance.' }
    const start = entrances[0]!.id
    const trials = nodes.filter(n => ctx.nodeCustom(n.id).testClosure === true).map(n => n.id)
    // Use the unchanged design as the score to beat.
    const before = losses(edges, start, trials)
    // Only consider reachable neighbours sharing a wall. Ascending IDs break ties.
    const rooms = nodes.filter(n => before.baseline.has(n.id)).sort((a,b) => a.id - b.id)
    let best = before.total
    let door: {source: number; target: number} | undefined
    for (const a of rooms) for (const b of rooms) {
      const source = a.id, target = b.id
      if (source >= target || a.position[2] !== b.position[2] || !ctx.touches(source, target)) continue
      // Skip pairs with an existing connection in either direction.
      if (edges.some(e => (e.source === source && e.target === target) || (e.source === target && e.target === source))) continue
      // Test one new door without changing the original graph.
      const score = losses([...edges, { source, target }], start, trials).total
      // Keep the earlier pair when two scores are equal.
      if (score < best) {
        best = score
        door = { source, target }
      }
    }
    // Preview only a strict improvement. Apply is the user's choice.
    if (!door) return { kind: 'transformation', operations: [], summary: 'No shared-wall door reduces the total loss.' }
    return { kind: 'transformation', operations: [{ op: 'add-edge', ...door, relationship: 'access' }],
      summary: 'Door #' + door.source + ' to #' + door.target + ' | Total losses: ' + before.total + ' → ' + best }
  }
})
