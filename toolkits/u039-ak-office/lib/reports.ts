import type { DesignAnalysisContext as Analysis, SpatialAlgorithmContext as Transform,
  AnalysisResult, TransformationResult } from '@student-api'
import { plan, paths, measure, dominates, fmt, type Row, type Stats } from './model'
export { uses } from './model'

const ids = (rooms: { id: number }[]) => rooms.map(r => r.id)
// Keep lists in highlights and the paged report, even for large graphs.
const details = (s: Stats) => ' | Unreachable pairs: ' + s.missing.length
const leaders = (top: number[]) => top.length === 1 ? 'room ' + top[0] : top.length + ' rooms highlighted'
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
  const missing = ids(p.rooms).filter(id => distance[id] === undefined)
  const unreachable = missing.join(', ')
  return { kind: 'analysis', value, nodeValues: distance, highlightNodes: deepest,
    text: 'Deepest: ' + leaders(deepest) + ' | Unreachable: ' + (unreachable.length <= 180 ? unreachable || 'none' : missing.length + ' rooms without depth colours') }
}

export function traffic(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const corridors = s.group('corridor')
  const peak = Math.max(0, ...corridors.map(r => r.load))
  const top = ids(corridors.filter(r => r.load === peak))
  return { kind: 'analysis', nodeValues: values(s.rows,'load'), highlightNodes: top,
    value: s.effort,
    text: 'Person-steps | Peak Corridor: ' + (top.length ? leaders(top) + ' (' + fmt(peak) + ')' : 'none') +
      details(s) + ' | See Detailed Report for Office shares.' }
}

export function encounters(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const peak = Math.max(0, ...s.rows.map(r => r.encounter))
  const top = ids(s.rows.filter(r => peak > 0 && r.encounter === peak))
  return { kind: 'analysis', nodeValues: values(s.rows,'encounter'), highlightNodes: top,
    value: peak,
    text: 'Peak overlap: ' + (peak ? leaders(top) : 'none') + details(s) +
      ' | See Detailed Report for contributing Offices.' }
}

const indicators = (r: Row) => r.id + ': mean ' + fmt(r.mean) + ', max ' + fmt(r.max) +
  ', Offices reached ' + r.reach + ', ' + r.area + ' m², traffic ' + fmt(r.load) + ', E ' + fmt(r.encounter)

export function access(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const front = ids(s.candidates.filter(b => !s.candidates.some(a => dominates(a,b))))
  return { kind: 'analysis', highlightNodes: front,
    nodeValues: Object.fromEntries(s.candidates.filter(r => Number.isFinite(r.mean)).map(r => [r.id, r.mean])),
    text: s.candidates.length ? 'Pareto: ' + leaders(front) + ' of ' + s.candidates.length +
      ' candidates. Colours show mean steps where defined. See Detailed Report.' + details(s)
      : 'No convertible Corridors or Meeting Rooms.' + details(s) }
}

export function traversal(ctx: Analysis): AnalysisResult {
  const s = measure(plan(ctx))
  const offices = s.group('office')
  return { kind: 'analysis', value: s.traversal, nodeValues: values(offices,'load'),
    highlightNodes: ids(offices.filter(o => o.load > 0)),
    text: 'Unwanted through-trips | Exposed Offices: ' + offices.filter(o => o.load > 0).length +
      ' of ' + offices.length + details(s) }
}

// Show changes side by side so unchanged quantities are easy to spot.
function compare(a: Stats, b: Stats) {
  function pair(x: number, y: number) {
    return x === y ? fmt(x) : fmt(x) + '→' + fmt(y)
  }
  return (a === b ? '' : 'Before→after: ') + 'Meeting Rooms ' + pair(a.meetings,b.meetings) +
    ', Corridor m² ' + pair(a.area('corridor'),b.area('corridor')) +
    ', Commons m² ' + pair(a.area('commons'),b.area('commons')) +
    ', Office traversal ' + pair(a.traversal,b.traversal) + ', circulation E ' + pair(a.overlap,b.overlap) +
    ', reachable pairs ' + pair(a.pairs,b.pairs) + ', unreachable ' + pair(a.missing.length,b.missing.length) +
    ', trips ' + pair(a.trips,b.trips) + ', person-steps ' + pair(a.effort,b.effort)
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
  if (!chosen || reason) return { kind: 'transformation', operations: [], summary: reason + ' Unchanged: ' + compare(s,s) }

  // Simulate the real Function change without writing a substitute attribute.
  const after = measure({ ...p, rooms: p.rooms.map(r => r.id === chosen.id ? { ...r, fn: 'commons' } : r) })
  const rule = isMeeting ? 'Lowest mean then maximum distance' : 'Highest E then lowest mean distance'
  return { kind: 'transformation', operations: [],
    summary: 'Manual step: set room ' + chosen.id + ' Function to Commons. Preview only. ' +
      rule + ', then larger area and lower ID. ' + indicators(chosen) +
      '. Geometry, network and shortest paths unchanged. ' + compare(s,after) +
      (isMeeting ? ' | One Meeting Room lost. Retained destinations before and after: ' +
        after.trips + ' trips, ' + after.effort + ' person-steps, traversal ' + fmt(after.traversal) +
        ', circulation E ' + fmt(after.overlap) + '. Lower demand reflects lost provision.' : '') }
}

export const corridor = (ctx: Transform) => preview(ctx, 'corridor')
export const meeting = (ctx: Transform) => preview(ctx, 'meeting-room')

// Test one direct access at a time against the original network.
function connections(ctx: Transform | Analysis) {
  const p = plan(ctx)
  const s = measure(p)
  const options = []
  for (const { id: source } of p.rooms) {
    for (const { id: target } of p.rooms) {
      if (source >= target || !ctx.touches(source,target)) continue
      // Analyse lacks canRelate. Exclude every existing relationship, even blocked links.
      const available = 'canRelate' in ctx ? ctx.canRelate(source,target) :
        !ctx.design.edges.some(e => (e.source === source && e.target === target) ||
          (e.source === target && e.target === source))
      if (!available) continue
      const after = measure({ ...p, links: [...p.links, { source, target }] })
      options.push({ source, target, after, gain: after.overlap - s.overlap,
        traversal: after.traversal - s.traversal, effort: after.effort - s.effort, reach: after.pairs - s.pairs })
    }
  }
  return { s, options }
}

export function connect(ctx: Transform): TransformationResult {
  const { s, options } = connections(ctx)
  // Protect Office independence and reachability before maximising overlap.
  const best = options.filter(o => o.gain > 1e-9 && o.traversal <= 1e-9 && o.reach >= 0)
    .sort((a,b) => b.gain - a.gain || a.traversal - b.traversal || b.reach - a.reach ||
      a.effort - b.effort || a.source - b.source || a.target - b.target)[0]
  const change = best ? ' | Δ E / Office traversal / person-steps / pairs: ' +
    [best.gain,best.traversal,best.effort,best.reach].map(fmt).join('/') : ''
  return { kind: 'transformation',
    operations: best ? [{ op: 'add-edge', source: best.source, target: best.target, relationship: 'access' }] : [],
    summary: (best ? 'Add ' + best.source + '–' + best.target + ' for largest safe circulation E gain.'
      : 'No touching unrelated pair raises circulation E without increasing Office traversal or losing reach.') +
      ' ' + (best ? compare(s,best.after) : 'Unchanged: ' + compare(s,s)) +
      change + ' | Tested ' + options.length + ' links. See Detailed Report before applying.' }
}

// Pack whole entries into lines with room for the page number and section title.
export function report(ctx: Analysis): AnalysisResult {
  const [section = 1, requested = 1] = ctx.inputs
  const pages: string[] = []
  let line = ''
  function add(entry: string) {
    if (line.length + entry.length + 3 > 220 && line) {
      pages.push(line)
      line = ''
    }
    line += (line ? ' | ' : '') + entry
  }

  if (section === 4) {
    // Match the same proposals and deltas as 03-C before Apply.
    for (const o of connections(ctx).options) {
      add(o.source + '–' + o.target + ': ' + [o.gain,o.traversal,o.effort,o.reach].map(fmt).join('/'))
    }
  } else {
    const s = measure(plan(ctx))
    if (section === 1) {
      for (const r of s.rows) {
        add('Room ' + r.id + (r.fn === 'office' ? ', occupants ' + r.people : '') +
          ', traffic ' + fmt(r.load) + ', E ' + fmt(r.encounter) + ', contributing Offices ' + r.count)
        for (const share of r.shares) add(r.id + ' from Office ' + share)
      }
    } else if (section === 2) {
      for (const r of s.candidates) {
        add(indicators(r) + (r.fn === 'corridor' ? ', no meeting loss' :
          s.meetings === 1 ? ', last meeting protected' : ', loses one meeting room'))
      }
    } else if (section === 3) {
      for (const pair of s.missing) add(pair)
    } else return { kind: 'analysis', text: 'Choose a whole section number from 1 to 4.' }
  }
  pages.push(line || 'None')
  const page = Math.min(pages.length, Math.max(1, Math.floor(requested)))
  const headings = ['', 'Room flows', 'Commons candidates', 'Unreachable Office→destination',
    'Link Δ E/Office traversal/person-steps/pairs']
  return { kind: 'analysis', text: headings[section] + ' · ' + page + '/' + pages.length + ' · ' + pages[page-1] }
}
