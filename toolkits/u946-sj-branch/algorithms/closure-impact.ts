import { defineDesignAnalysis } from '@student-api'
import { losses } from '../lib/routes'

export default defineDesignAnalysis({
  id: 'closure-impact', label: '02 · Critical spaces',
  description: 'Close each marked room separately. Colour = other rooms cut off. The number sums losses across trials.',
  inputs: [], uses: { functions: ['entrance'], nodeFields: ['testClosure'] },
  run({ design }) {
    // Use the sole entrance as the origin for all trials.
    const entrances = design.nodes.filter(n => n.function === 'entrance')
    if (entrances.length !== 1) return { kind: 'analysis', text: 'Provide exactly one Entrance.' }
    // Close each marked room separately and count other rooms lost.
    const trials = design.nodes.filter(n => n.custom.testClosure === true).map(n => n.id)
    const { total, values, baseline } = losses(design.edges, entrances[0]!.id, trials)
    // Rank closure impacts and mark the most disruptive rooms.
    const ids = Object.keys(values).map(Number).sort((a,b) => values[b]! - values[a]!)
    const worst = Math.max(0, ...Object.values(values))
    const list = ids.map(i => '#' + i + ': ' + values[i]).join(' / ')
    return { kind: 'analysis', value: total, nodeValues: values,
      highlightNodes: ids.filter(i => worst > 0 && values[i] === worst),
      text: (list ? 'Rooms cut off by closure — ' + list : 'Mark reachable rooms for closure tests') +
        '. Already unreachable: ' + (design.nodes.length - baseline.size) + '.' }
  }
})
