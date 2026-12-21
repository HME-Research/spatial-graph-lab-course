import type { DesignAnalysisContext, SpatialNode, SpatialOperation, GridCoord } from '@student-api';
import { depths } from './depth';

type Context = Pick<DesignAnalysisContext, 'design' | 'metrics' | 'nodeAt'>;
type Option = { ids: number[]; summary: string; operations: SpatialOperation[] };
type Box = { position: GridCoord; size: GridCoord };

// The student brief uses two 18 m2 rooms. A cell is 9 m2.
const lowUse = 30;
const isWork = (n: SpatialNode) => ['office', 'studio', 'meeting'].includes(n.function);

// Check a shared wall, including after we shrink a workspace.
function sharesWall(a: Box, b: Box) {
  const overlap = (k: 0 | 1 | 2) => Math.min(a.position[k] + a.size[k], b.position[k] + b.size[k])
    - Math.max(a.position[k], b.position[k]);
  return overlap(2) > 0 && ((overlap(0) === 0 && overlap(1) > 0) || (overlap(1) === 0 && overlap(0) > 0));
}

// Try a four-cell strip on each side of a rectangular office or studio.
// The strip can run north-south or east-west. Its two rooms face the exterior.
function strip(ctx: Context, host: SpatialNode, upstairs: boolean, keep: number): Option | undefined {
  const { nodes, edges } = ctx.design;
  const attached = edges.filter(e => e.source === host.id || e.target === host.id)
    .map(e => nodes.find(n => n.id === (e.source === host.id ? e.target : e.source))!);
  const [x, y] = host.position;
  const [w, d, height] = host.size;
  if (host.position[2] !== 0 || height > 2 || (upstairs && height !== 2)) return;

  for (const turn of [false, true]) {
    const width = turn ? d : w;
    const length = turn ? w : d;
    if (length !== 4 || width < (upstairs ? 3 : 2)) continue;
    for (const mirror of [false, true]) {
      // Local u runs from the original access side to the new outside strip.
      const box = (u: number, v: number, z: number, a: number, b: number, h: number): Box => {
        const p = mirror ? width - u - a : u;
        return turn
          ? { position: [x + v, y + p, z], size: [b, a, h] }
          : { position: [x + p, y + v, z], size: [a, b, h] };
      };
      const coreWidth = width - (upstairs ? 2 : 1);
      const core = box(0, 0, 0, coreWidth, 4, height);

      // Preserve every existing doorway and check the outward wall of both new rooms.
      if (!attached.every(n => sharesWall(core, n))) continue;
      const side = width - 1;
      const level = upstairs ? 1 : 0;
      if ([0, 1, 2, 3].some(v => ctx.nodeAt(box(width, v, level, 1, 1, 1).position) !== undefined)) continue;

      // Form the two adjacent rooms. The living room gives access to the bedroom.
      const ops: SpatialOperation[] = [{ op: 'set-node-geometry', nodeId: host.id, ...core }];
      const join = (source: string | number, target: string, relationship: 'open' | 'access' = 'access') =>
        ops.push({ op: 'add-edge', source, target, relationship });
      const add = (ref: string, fn: string, space: Box) =>
        ops.push({ op: 'add-node', ref, function: fn, ...space });
      add('living', 'living', box(side, 0, level, 1, 2, upstairs ? 1 : height));
      add('bedroom', 'bedroom', box(side, 2, level, 1, 2, upstairs ? 1 : height));
      join('living', 'bedroom');
      if (!upstairs) {
        join(host.id, 'living');
        return { ids: [host.id], summary: 'L2 | Subdivide #' + host.id +
          ' with a demountable insert. Living 18 m2 + bedroom 18 m2. Retain ' + (width - 1) * 36 + ' m2 for work.', operations: ops };
      }

      // Split one L-shaped residual workspace into three boxes meeting through open edges.
      // Apportion the original retained-area requirement without counting it three times.
      const coreArea = coreWidth * 36;
      const leftover = Math.max(0, keep - coreArea);
      ops.push({ op: 'set-node-custom-attribute', nodeId: host.id, key: 'retainArea', value: Math.min(keep, coreArea) });
      ops.push({ op: 'set-node-custom-attribute', nodeId: host.id, key: 'allowMezzanine', value: false });
      const work = (ref: string, space: Box, portion: number) => ops.push({
        op: 'add-node', ref, function: host.function, ...space,
        custom: { retainArea: portion, useRate: host.custom.useRate!, allowMezzanine: false },
      });
      work('bay', box(side - 1, 1, 0, 1, 3, 2), Math.min(27, leftover));
      work('below', box(side, 0, 0, 1, 4, 1), Math.max(0, leftover - 27));
      join(host.id, 'bay', 'open');
      join('bay', 'below', 'open');

      // One reserved footprint, with separate ground and landing nodes linked vertically.
      add('stair-base', 'stair', box(side - 1, 0, 0, 1, 1, 1));
      add('landing', 'stair', box(side - 1, 0, 1, 1, 1, 1));
      join(host.id, 'stair-base');
      join('stair-base', 'landing');
      join('landing', 'living');
      return { ids: [host.id], operations: ops, summary: 'L3 | Mezzanine in #' + host.id +
        ': 18 m2 living + 18 m2 bedroom. Keep ' + (coreArea + 63) +
        ' m2 of work. Reserve a 9 m2 stair footprint and a landing above. Access crosses the workspace.' };
    }
  }
}

// Analysis and Transform call exactly the same selection rule.
export function evaluate(ctx: Context) {
  const { nodes, edges } = ctx.design;
  const release: Record<number, number> = {};
  const missing: number[] = [];
  const area = (n: SpatialNode) => ctx.metrics.value('area', n.id) as number;
  const field = (n: SpatialNode) => n.custom.proposedUse;
  const residential = (n: SpatialNode) => ['living', 'bedroom'].includes(n.function)
    || field(n) === 'Bedroom' || field(n) === 'Living room';

  // Missing observations never count as unused workrooms.
  for (const n of nodes.filter(isWork)) {
    if (residential(n)) continue;
    const keep = n.custom.retainArea;
    if (typeof keep !== 'number' || typeof n.custom.useRate !== 'number' || field(n) !== 'Unchanged') missing.push(n.id);
    else release[n.id] = Math.max(0, area(n) - keep);
  }
  const total = Object.values(release).reduce((sum, a) => sum + a, 0);
  const result = (plan: Option) => ({ ...plan, release, total });
  const stop = (summary: string) => result({ summary, ids: [], operations: [] });
  const entry = nodes.filter(n => n.function === 'entrance');
  if (entry.length !== 1) return stop('Choose a design with exactly one entrance.');
  if (nodes.some(residential)) return stop('Residential use already recorded. Start from a baseline office scenario.');
  if (edges.some(e => ctx.metrics.value('resolution-status', e.id) !== 'direct') ||
    nodes.some(n => ctx.metrics.value('boundary-adjusted', n.id) === true))
    return stop('Review the layout. This study requires direct connections and unshifted walls.');

  // Only consider connected buildings with a kitchen and bathroom.
  const depth = depths(edges, entry[0]!.id);
  if (nodes.some(n => depth[n.id] === undefined)) return stop('Reconnect unreachable rooms before testing reuse.');
  if (!['kitchen', 'bathroom'].every(f => nodes.some(n => n.function === f)))
    return stop('The shared kitchen or bathroom is missing.');
  if (nodes.some(n => typeof n.custom.retainArea === 'number' && n.custom.retainArea > area(n)))
    return stop('A retained area exceeds its room area. Check input values.');
  const pool = nodes.filter(n => release[n.id] !== undefined
    && ctx.metrics.value('has-exterior-facade', n.id) === true);
  const rate = (n: SpatialNode) => n.custom.useRate as number;
  pool.sort((a,b) => rate(a) - rate(b) || depth[b.id]! - depth[a.id]! || a.id - b.id);

  // Level 1: pick two lightly used end rooms so no other room depends on crossing them.
  const vacant = pool.filter(n => rate(n) <= lowUse && n.custom.retainArea === 0 && area(n) >= 18
    && ctx.metrics.value('degree', n.id) === 1);
  const [bed, living] = vacant;
  if (bed && living) return result({
    ids: [bed.id, living.id],
    summary: 'L1 | #' + bed.id + ' Bedroom (' + area(bed) + ' m2), #' + living.id + ' Living room (' +
      area(living) + ' m2). Record Proposed use only. Keep the original room functions and geometry.',
    operations: [
      { op: 'set-node-custom-attribute', nodeId: bed.id, key: 'proposedUse', value: 'Bedroom' },
      { op: 'set-node-custom-attribute', nodeId: living.id, key: 'proposedUse', value: 'Living room' },
    ],
  });

  // Level 2 takes four ground cells. Level 3 uses one ground cell for the stair.
  for (const upper of [false, true]) {
    for (const n of pool) {
      if (upper && n.custom.allowMezzanine !== true) continue;
      if (release[n.id]! < (upper ? 9 : 36)) continue;
      const option = strip(ctx, n, upper, n.custom.retainArea as number);
      if (option) return result(option);
    }
  }
  return stop('No matching layout for both rooms.' + (missing.length ? ' Check work data: ' + missing.join(', ') : ' Check room dimensions, retained areas and mezzanine permission.'));
}
