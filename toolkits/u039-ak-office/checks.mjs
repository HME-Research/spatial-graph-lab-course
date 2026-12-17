// Small in-memory graph checks. No project or design file is loaded.
import { measure, plan, dominates } from './lib/model.ts'
import { connect, meeting, corridor, depth, access, encounters, traversal, traffic } from './lib/reports.ts'

function check(ok, label) {
  if (!ok) throw Error(label)
}

// Each Office has 20 m² unless the test supplies another area.
function graph(labels, pairs, touching = '', areas = {}) {
  const names = { O: 'office', C: 'corridor', K: 'kitchen', M: 'meeting-room', P: 'corridor' }
  const nodes = [...labels].map((key,id) => ({
    id, function: names[key], custom: { convertible: 'CM'.includes(key), areaPerPerson: 10 },
  }))
  const edges = pairs.map(([source,target,walkable = true,status = 'direct'],id) =>
    ({ id, source, target, custom: { walkable }, status }))
  return {
    design: { nodes, edges }, inputs: nodes.length ? [0] : [],
    metrics: { value: (key,id) => key === 'actual-area' ? areas[id] ?? 20 : edges[id].status },
    canRelate: (a,b) => !edges.some(e => e.source === a && e.target === b),
    touches: (a,b) => touching === String(a) + b,
  }
}

// Equal totals can have different overlap.
const single = measure(plan(graph('OCK', [[0,1],[1,2]], '', {0:49}))).rows[1]
const shared = measure(plan(graph('OOCK', [[0,2],[1,2],[2,3]]))).rows[2]
check(single.load === shared.load && single.count === 1 && shared.count === 2, 'contributors')
check(single.encounter === 0 && shared.encounter === 4, 'pair product')
check(dominates(shared,single), 'Pareto comparison')

// Three shortest paths merge unevenly, so equal splitting at the final fork would fail.
const fork = graph('OCCCCCK', [[0,1],[0,2],[0,3],[1,4],[2,4],[3,5],[4,6],[5,6]], '', {0:30})
const split = measure(plan(fork))
check(split.rows[4].load === 2 && split.rows[5].load === 1 && split.effort === 9, 'path fractions')
check(split.rows[0].load === 0 && split.rows[6].load === 0, 'endpoints')

const blocked = graph('OKKKK', [[0,1,false],[0,2,true,'unresolved'],[0,3,true,'routed']])
check(measure(plan(blocked)).missing.join() === '0→1,0→2,0→4', 'blocked and disconnected')
check(depth(blocked).value === 1, 'depth')
check(corridor(graph('OPK',[[0,1],[1,2]])).summary.includes('No eligible'), 'protected')
check(meeting(graph('OM',[[0,1]])).summary.includes('Keep at least'), 'last meeting')
const loss = meeting(graph('OMM',[[0,1],[1,2]]))
check(loss.summary.includes('2 trips, 4 person-steps') && !loss.operations.length, 'retained demand')

// Joining the Offices makes one a shortcut to the Kitchen.
const unsafe = connect(graph('OOK',[[1,2]],'01'))
check(!unsafe.operations.length && unsafe.summary.includes('0/2/4/1'), 'reject traversal increase')
const safe = connect(graph('OOCK',[[1,2],[2,3]],'02'))
check(safe.operations.length === 1 && safe.operations[0].target === 2, 'accept shared access')
for (const run of [depth, traffic, encounters, access, traversal, corridor, meeting, connect]) {
  check(run(graph('',[])).kind, 'empty graph')
  check(run(fork).kind, 'connected graph')
}
