import type { DesignAnalysisContext, SpatialAlgorithmContext } from '@student-api'

type Context = DesignAnalysisContext | SpatialAlgorithmContext
type Values = Record<number, number>
export const uses = {
  functions: ['office', 'kitchen', 'meeting-room', 'corridor', 'commons'],
  nodeFields: ['areaPerPerson', 'convertible'], edgeFields: ['walkable'],
}

// Read effective defaults in either the Analyse or Transform context.
export function plan(ctx: Context) {
  const rooms = ctx.design.nodes.map(n => {
    const fields = 'nodeCustom' in ctx ? ctx.nodeCustom(n.id) : n.custom
    const area = Number(ctx.metrics.value('actual-area', n.id))
    const rate = fields.areaPerPerson
    const people = Math.floor(area / (typeof rate === 'number' && rate > 0 ? rate : 10))
    return { id: n.id, fn: n.function, area, people, eligible: fields.convertible === true }
  }).sort((a,b) => a.id - b.id)

  // Ignore unresolved links even when their walkable box is checked.
  const links = ctx.design.edges.filter(e => {
    const fields = 'edgeCustom' in ctx ? ctx.edgeCustom(e.id) : e.custom
    const status = ctx.metrics.value('resolution-status', e.id)
    return fields.walkable === true && (status === 'direct' || status === 'routed')
  }).map(e => ({ source: e.source, target: e.target }))
  return { rooms, links }
}

type Plan = ReturnType<typeof plan>

// BFS counts all shortest routes to each room, keeping their predecessors.
export function paths(p: Plan, start: number) {
  const adjacent: Record<number, number[]> = {}
  for (const r of p.rooms) adjacent[r.id] = []
  for (const e of p.links) {
    adjacent[e.source]!.push(e.target)
    adjacent[e.target]!.push(e.source)
  }
  const distance: Values = { [start]: 0 }
  const ways: Values = { [start]: 1 }
  const parents: Record<number, number[]> = { [start]: [] }
  const queue = [start]
  for (const a of queue) {
    for (const b of adjacent[a] ?? []) {
      const next = distance[a]! + 1
      if (distance[b] === undefined) {
        distance[b] = next
        ways[b] = 0
        parents[b] = []
        queue.push(b)
      }
      if (distance[b] === next) {
        ways[b] = ways[b]! + ways[a]!
        parents[b]!.push(a)
      }
    }
  }
  return { distance, ways, parents, queue }
}

export function measure(p: Plan) {
  const offices = p.rooms.filter(r => r.fn === 'office')
  const destinations = p.rooms.filter(r => ['meeting-room','kitchen'].includes(r.fn))
  const missing: string[] = []
  let effort = 0
  let trips = 0

  // Send each Office's demand back along shortest paths, farthest rooms first.
  const sources = offices.map(o => {
    const { distance, ways, parents, queue } = paths(p, o.id)
    const demand: Values = {}
    const flow: Values = {}
    for (const d of destinations) {
      const steps = distance[d.id]
      if (steps === undefined) missing.push(o.id + '→' + d.id)
      else {
        demand[d.id] = o.people
        trips += o.people
        effort += steps * o.people
      }
    }
    for (const b of queue.reverse()) {
      // Add terminating trips only when passing demand upstream.
      const volume = (flow[b] ?? 0) + (demand[b] ?? 0)
      for (const a of parents[b]!) {
        if (a !== o.id) flow[a] = (flow[a] ?? 0) + volume * ways[a]! / ways[b]!
      }
    }
    return { ...o, distance, flow }
  })

  // Each new source pairs once with all earlier sources.
  const rows = p.rooms.map(r => {
    let load = 0, encounter = 0, count = 0, reach = 0, weighted = 0, people = 0, max = 0
    const shares = sources.map(o => {
      const f = o.flow[r.id] ?? 0
      encounter += load * f
      load += f
      if (f > 0) count++
      const d = o.distance[r.id]
      if (d !== undefined) {
        reach++
        weighted += o.people * d
        people += o.people
        max = Math.max(max, d)
      } else max = Infinity
      return o.id + '=' + fmt(f)
    })
    const mean = people && reach === offices.length ? weighted / people : Infinity
    return { ...r, load, encounter, count, shares, reach, mean, max: offices.length ? max : Infinity }
  })

  // Keep quantities in their original units.
  const group = (fn: string) => rows.filter(r => r.fn === fn)
  const area = (fn: string) => group(fn).reduce((s,r) => s + r.area, 0)
  const traversal = group('office').reduce((s,r) => s + r.load, 0)
  const overlap = [...group('corridor'), ...group('commons')].reduce((s,r) => s + r.encounter, 0)
  const candidates = rows.filter(r => r.eligible && ['corridor','meeting-room'].includes(r.fn))
  return { rows, group, area, traversal, overlap, candidates, effort, trips, missing,
    pairs: offices.length * destinations.length - missing.length, meetings: group('meeting-room').length }
}

export type Stats = ReturnType<typeof measure>
export type Row = Stats['rows'][number]
export const fmt = (n: number) => Number.isFinite(n) ? String(Number(n.toFixed(4))) : 'n/a'

// Compare four criteria without assigning weights.
export function dominates(a: Row, b: Row) {
  return a.encounter >= b.encounter && a.area >= b.area && a.mean <= b.mean && a.max <= b.max &&
    (a.encounter > b.encounter || a.area > b.area || a.mean < b.mean || a.max < b.max)
}
