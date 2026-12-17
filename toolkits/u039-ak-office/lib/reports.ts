import type { DesignAnalysisContext as Analysis, SpatialAlgorithmContext as Transform,
  AnalysisResult, TransformationResult } from '@student-api'
import { plan, paths, measure, dominates, fmt, type Row, type Stats } from './model'
export { uses } from './model'

const ids = (rooms: { id: number }[]) => rooms.map(r => r.id)
const list = (items: (string | number)[]) => items.join(', ') || 'none'
const details = (s: Stats) => ' | Unreachable Office→destination: ' + list(s.missing)
const values = (rows: Row[], key: 'load' | 'encounter') =>
  Object.fromEntries(rows.map(r => [r.id, r[key]]))

// Report all ties at the greatest reachable depth.
export function depth(ctx: Analysis): AnalysisResult {
  const p = plan(ctx)
  const start = ctx.inputs[0]
  if (start === undefined) return { kind: 'analysis', text: 'Select a starting room.' }
  const { distance, queue } = paths(p, start)
  const value = distance[queue[queue.length - 1]!]!
  const deepest = queue.filter(id => distance[id] === value)
  return { kind: 'analysis', value, nodeValues: distance, highlightNodes: deepest,
    text: 'Deepest: ' + list(deepest) + ' | Unreachable: ' + list(ids(p.rooms).filter(id => distance[id] === undefined)) }
}

export function traffic(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const corridors = s.group('corridor')
  const peak = Math.max(0, ...corridors.map(r => r.load))
  const top = ids(corridors.filter(r => r.load === peak))
  return { kind: 'analysis', nodeValues: values(s.rows,'load'), highlightNodes: top,
    text: 'Peak Corridor: ' + list(top) + ' | Person-steps: ' + s.effort +
      ' | Office occupants: ' + list(s.group('office').map(o => o.id + '=' + o.people)) +
      ' | Room: through (Office=share): ' + list(s.rows.map(r =>
        r.id + ': ' + fmt(r.load) + ' (' + list(r.shares) + ')')) + details(s) }
}

export function encounters(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const peak = Math.max(0, ...s.rows.map(r => r.encounter))
  const top = ids(s.rows.filter(r => peak > 0 && r.encounter === peak))
  return { kind: 'analysis', nodeValues: values(s.rows,'encounter'), highlightNodes: top,
    text: 'Highest positive overlap: ' + list(top) + ' | Room: E (Offices): ' +
      list(s.rows.map(r => r.id + ': ' + fmt(r.encounter) + ' (' + r.count + ')')) + details(s) }
}

const indicators = (r: Row) => r.id + ': mean ' + fmt(r.mean) + ', max ' + fmt(r.max) +
  ', Offices reached ' + r.reach + ', ' + r.area + ' m², traffic ' + fmt(r.load) + ', E ' + fmt(r.encounter)

export function access(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const front = ids(s.candidates.filter(b => !s.candidates.some(a => dominates(a,b))))
  return { kind: 'analysis', highlightNodes: front,
    text: 'Pareto: ' + list(front) + ' | ' + (s.candidates.map(r => indicators(r) +
      (r.fn === 'corridor' ? ', no meeting loss' : s.meetings === 1 ? ', last meeting protected' : ', loses one meeting room')
    ).join(' | ') || 'No convertible Corridors or Meeting Rooms.') + details(s) }
}

export function traversal(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const offices = s.group('office')
  return { kind: 'analysis', value: s.traversal, nodeValues: values(offices,'load'),
    highlightNodes: ids(offices.filter(o => o.load > 0)),
    text: 'Unwanted Office traffic: ' + list(offices.map(o => o.id + '=' + fmt(o.load))) + details(s) }
}

// Use the same reporting units for all three previews.
function summary(s: Stats) {
  return s.meetings + ' Meeting Rooms, Corridor ' + s.area('corridor') + ' m², Commons ' +
    s.area('commons') + ' m², Office traversal ' + fmt(s.traversal) + ', circulation E ' +
    fmt(s.overlap) + ', reachable pairs ' + s.pairs + ', trips ' + s.trips +
    ', person-steps ' + s.effort + details(s)
}

function preview(ctx: Transform, fn: string): TransformationResult {
  const p = plan(ctx)
  const s = measure(p)
  const isMeeting = fn === 'meeting-room'
  const options = s.candidates.filter(r => r.fn === fn)
  const chosen = options.sort((a,b) => (isMeeting
    ? a.mean - b.mean || a.max - b.max
    : b.encounter - a.encounter || a.mean - b.mean) || b.area - a.area || a.id - b.id)[0]
  const reason = isMeeting && s.meetings <= 1 ? 'Keep at least one Meeting Room.'
    : !chosen ? 'No eligible ' + fn + '.'
    : isMeeting && !Number.isFinite(chosen.mean) ? 'No all-Office weighted mean available.' : ''
  if (!chosen || reason) return { kind: 'transformation', operations: [], summary: reason + ' Unchanged: ' + summary(s) }

  // Simulate the real Function change without writing a substitute attribute.
  const after = measure({ ...p, rooms: p.rooms.map(r => r.id === chosen.id ? { ...r, fn: 'commons' } : r) })
  const rule = isMeeting ? 'Lowest mean then maximum distance' : 'Highest E then lowest mean distance'
  return { kind: 'transformation', operations: [],
    summary: 'Manual step: set room ' + chosen.id + ' Function to Commons. Preview only. ' +
      rule + ', then larger area and lower ID. ' + indicators(chosen) +
      '. Geometry, network and shortest paths unchanged. Before: ' + summary(s) + ' | After: ' + summary(after) +
      (isMeeting ? ' | One Meeting Room lost. Retained destinations before and after: ' +
        after.trips + ' trips, ' + after.effort + ' person-steps, traversal ' + fmt(after.traversal) +
        ', circulation E ' + fmt(after.overlap) + '. Lower demand reflects lost provision.' : '') }
}

export const corridor = (ctx: Transform) => preview(ctx, 'corridor')
export const meeting = (ctx: Transform) => preview(ctx, 'meeting-room')

// Test one direct access at a time against the original network.
export function connect(ctx: Transform): TransformationResult {
  const p = plan(ctx)
  const s = measure(p)
  const options = []
  for (const { id: source } of p.rooms) {
    for (const { id: target } of p.rooms) {
      if (source >= target || !ctx.canRelate(source,target) || !ctx.touches(source,target)) continue
      const after = measure({ ...p, links: [...p.links, { source, target }] })
      options.push({ source, target, after, gain: after.overlap - s.overlap,
        traversal: after.traversal - s.traversal, effort: after.effort - s.effort, reach: after.pairs - s.pairs })
    }
  }
  // Protect Office independence and reachability before maximising overlap.
  const best = options.filter(o => o.gain > 1e-9 && o.traversal <= 1e-9 && o.reach >= 0)
    .sort((a,b) => b.gain - a.gain || a.traversal - b.traversal || b.reach - a.reach ||
      a.effort - b.effort || a.source - b.source || a.target - b.target)[0]
  const table = options.map(o => o.source + '–' + o.target + ': ' +
    [o.gain,o.traversal,o.effort,o.reach].map(fmt).join('/')).join(' | ')
  return { kind: 'transformation',
    operations: best ? [{ op: 'add-edge', source: best.source, target: best.target, relationship: 'access' }] : [],
    summary: (best ? 'Add ' + best.source + '–' + best.target + ' for largest safe circulation E gain.'
      : 'No touching unrelated pair raises circulation E without increasing Office traversal or losing reach.') +
      ' Before: ' + summary(s) + ' | ' + (best ? 'After: ' + summary(best.after) : 'Unchanged.') +
      ' | Changes in E / Office traversal / person-steps / reachable pairs: ' + (table || 'no candidates') }
}
