import { defineSpatialAlgorithm, neighbourCell, roomCells, type GridCoord, type SpatialOperation } from '@student-api';
import bathroom from '../functions/bathroom';
import corridor from '../functions/corridor';
import ensuite from '../functions/ensuite';
import stair from '../functions/stair';
import { bfsSteps, type Link } from '../lib/graph';

/**
 * Bathroom load: every bed needs a bathroom with space no more than `maxSteps` steps away, and no
 * bathroom may serve more than `maxGuests` guests. Bedrooms are the rooms with beds; they are
 * checked in id order and each takes the nearest bathroom that still has space (equal steps: lowest
 * id). Guests never walk through another bedroom, so an en-suite serves only its own room.
 * While a bedroom fails, one Shared bathroom is added next to the corridor or stair it opens onto,
 * and the check runs again.
 */

interface Room { readonly id: number; readonly function: string; readonly position: GridCoord; readonly size: GridCoord }
interface Check { readonly served: Map<number, number>; readonly load: Map<number, number>; readonly failing: number[]; readonly notes: string[] }

const BATHROOMS = [bathroom.id, ensuite.id];
const CIRCULATION = [corridor.id, stair.id];
const HORIZONTAL = ['-y', '-x', '+x', '+y'] as const;
const cellKey = (c: GridCoord) => c.join(',');

export default defineSpatialAlgorithm({
  id: 'bathroom-load',
  label: 'Bathroom load',
  parameters: {
    maxGuests: {
      kind: 'number', min: 1, default: 4,
      label: 'Guests per bathroom (max)',
      description: 'One bathroom serves at most this many guests (beds).',
    },
    maxSteps: {
      kind: 'number', min: 1, default: 2,
      label: 'Steps to a bathroom (max)',
      description: 'Every bedroom needs a bathroom with space at most this many steps away.',
    },
  },
  run(ctx) {
    const maxGuests = ctx.params.maxGuests as number;
    const maxSteps = ctx.params.maxSteps as number;

    // 1. Read the rooms, relationships and beds. Added bathrooms are joined to these lists below.
    const rooms: Room[] = ctx.design.nodes.map((n) => ({ id: n.id, function: n.function, position: n.position, size: n.size }));
    const links: Link[] = ctx.design.edges.map((e) => ({ source: e.source, target: e.target }));
    const beds = new Map<number, number>();
    for (const n of ctx.design.nodes) {
      const b = Number(ctx.nodeCustom(n.id).beds ?? 0);
      if (b > 0) beds.set(n.id, b);
    }
    const bedrooms = [...beds.keys()].sort((a, b) => a - b);
    if (bedrooms.length === 0) return { kind: 'transformation', summary: 'No room has beds: nothing to check.', operations: [] };
    const maxId = Math.max(...rooms.map((r) => r.id));
    const label = (id: number) => (id > maxId ? 'new bathroom' : String(id));

    // 2-5. FOR EACH bedroom: BFS from it (not through other bedrooms) and take the nearest bathroom with space.
    function check(): Check {
      const served = new Map<number, number>();
      const load = new Map<number, number>();
      const failing: number[] = [];
      const notes: string[] = [];
      const isBathroom = (id: number) => BATHROOMS.includes(rooms.find((r) => r.id === id)?.function ?? '');
      for (const bed of bedrooms) {
        const walk = links.filter((l) => !(beds.has(l.source) && l.source !== bed) && !(beds.has(l.target) && l.target !== bed));
        const { steps } = bfsSteps([bed], walk);
        const options = [...steps.entries()].filter(([id]) => isBathroom(id)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
        const withSpace = options.filter(([id]) => (load.get(id) ?? 0) + beds.get(bed)! <= maxGuests);
        const pick = withSpace.find(([, s]) => s <= maxSteps);
        if (pick) {
          served.set(bed, pick[0]);
          load.set(pick[0], (load.get(pick[0]) ?? 0) + beds.get(bed)!);
          continue;
        }
        failing.push(bed);
        const near = withSpace[0];
        notes.push(`${bed}: no bathroom with space within ${maxSteps} steps` + (near ? ` (nearest with space: ${label(near[0])} at ${near[1]} steps)` : ''));
      }
      return { served, load, failing, notes };
    }

    const before = check();
    const totalBeds = bedrooms.reduce((sum, id) => sum + beds.get(id)!, 0);
    const shared = rooms.filter((r) => BATHROOMS.includes(r.function)).length;
    const head = `${totalBeds} guests, ${shared} bathroom(s) = ${shared * maxGuests} places.`;
    const describe = (c: Check) => bedrooms.filter((b) => c.served.has(b)).map((b) => `${b} → ${label(c.served.get(b)!)}`).join(', ')
      + ' (load ' + [...c.load.keys()].sort((a, b) => a - b).map((id) => `${label(id)} ${c.load.get(id)}/${maxGuests}`).join(', ') + ')';
    if (before.failing.length === 0) {
      return { kind: 'transformation', summary: `${head} Every bedroom already passes: ${describe(before)}.`, operations: [] };
    }

    // 6-8. While a bedroom fails: add a Shared bathroom in the first free cell next to its corridor or stair.
    const taken = new Set<string>();
    for (const r of rooms) for (const c of roomCells(r)) taken.add(cellKey(c));
    const operations: SpatialOperation[] = [];
    const added: string[] = [];
    let now = before;
    while (now.failing.length > 0 && rooms.length < 20) {
      const bed = now.failing[0]!;
      const hosts = links.flatMap((l) => (l.source === bed ? [l.target] : l.target === bed ? [l.source] : []))
        .map((id) => rooms.find((r) => r.id === id)!)
        .filter((r) => CIRCULATION.includes(r.function))
        .sort((a, b) => a.id - b.id);
      let placed = false;
      for (const host of hosts) {
        const free = roomCells(host)
          .flatMap((c) => HORIZONTAL.map((d) => neighbourCell(c, d)))
          .filter((c) => !taken.has(cellKey(c)))
          .filter((c) => c[2] === 0 || taken.has(cellKey([c[0], c[1], c[2] - 1]))) // never above empty ground
          .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
        const cell = free[0];
        if (!cell) continue;
        const id = Math.max(...rooms.map((r) => r.id)) + 1;
        rooms.push({ id, function: bathroom.id, position: cell, size: [1, 1, 1] });
        links.push({ source: host.id, target: id });
        taken.add(cellKey(cell));
        const ref = `bathroom-${operations.length / 2 + 1}`;
        operations.push({ op: 'add-node', ref, position: cell, function: bathroom.id });
        operations.push({ op: 'add-edge', source: host.id, target: ref, relationship: 'access' });
        added.push(`Shared bathroom at cell (${cell[0]}, ${cell[1]}) on level ${cell[2]}, door to ${host.id}`);
        placed = true;
        break;
      }
      if (!placed) break;
      now = check();
    }

    // 9. Summary: before, what is added, after.
    const after = now.failing.length === 0
      ? `After: every bedroom passes: ${describe(now)}.`
      : `Still failing, no free cell next to its corridor or stair: ${now.notes.join('; ')}.`;
    const summary = `${head} Before: ${before.notes.join('; ')}. Adds ${added.length}: ${added.join('; ')}. ${after}`;
    return { kind: 'transformation', summary, operations };
  },
});
