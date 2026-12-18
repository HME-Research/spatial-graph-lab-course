import { defineSpatialAlgorithm, type SpatialNode, type SpatialOperation } from '@student-api';
import { collectiveAccess } from '../lib/collective-access';
import ruleX from './collective-circulation-optimisation';
type Pair = [number, number];
const key = (a: number, b: number) => `${Math.min(a, b)}:${Math.max(a, b)}`;
export default defineSpatialAlgorithm({
  id: 'two-storey-circulation-optimisation',
  label: 'Collective Circulation Optimisation Y (X + two storeys)',
  run(ctx) {
    // One storey: Y is rule X unchanged (same seed, attempts and step limit defaults).
    if (new Set(ctx.design.nodes.map(room => room.position[2])).size === 1) {
      const result = ruleX.run(ctx as never);
      return { ...result, summary: `One storey: Y applies rule X unchanged. ${result.summary ?? ''}` };
    }
    const noChange = (summary: string) => ({ kind: 'transformation' as const, summary, operations: [] });
    const nodes = ctx.design.nodes.map(room => ({ ...room, custom: ctx.nodeCustom(room.id) }));
    const edges = ctx.design.edges;
    const ground = nodes.filter(room => room.position[2] === 0), upper = nodes.filter(room => room.position[2] === 1);
    const find = (floor: SpatialNode[], fn: string) => floor.find(room => room.function === fn);
    const hall = find(ground, 'hallway'), highHall = find(upper, 'hallway');
    const stair = find(ground, 'staircase'), highStair = find(upper, 'staircase');
    const living = find(ground, 'living-room'), entrance = find(ground, 'main-entrance');
    const laundry = find(ground, 'laundry-room'), utility = find(upper, 'utility-room'), storage = find(upper, 'storage-room');
    const bath = find(ground, 'bathroom'), highBath = find(upper, 'bathroom');
    const beds = ground.filter(room => room.function === 'bedroom'), highBeds = upper.filter(room => room.function === 'bedroom');
    if (nodes.length !== 20 || ground.length !== 12 || upper.length !== 8 || beds.length !== 3 || highBeds.length !== 3 ||
      !hall || !highHall || !stair || !highStair || !living || !entrance || !laundry || !utility || !storage || !bath || !highBath ||
      nodes.some(room => room.size[2] !== 1)) return noChange('Y requires the 20-room, two-storey Co-living Design B.');
    // Service rooms share walls with the stair, but their doors open only into the hallway.
    const serviceAccess = new Map([[laundry.id, hall.id], [utility.id, highHall.id], [storage.id, highHall.id]]);
    const serviceConflicts = edges.filter(edge =>
      (serviceAccess.has(edge.source) && (serviceAccess.get(edge.source) !== edge.target || edge.relationship !== 'access')) ||
      (serviceAccess.has(edge.target) && (serviceAccess.get(edge.target) !== edge.source || edge.relationship !== 'access')));
    if (serviceConflicts.length) return noChange(`Service clustering: delete these old links in the scenario copy: ${serviceConflicts.map(e => `#${e.source}-#${e.target}`).join(', ')}. Run Y again to add the hallway doors automatically.`);
    const invalid = edges.filter(edge => {
      // A displaced vertical stair link is repaired by the alignment search below.
      if (key(edge.source, edge.target) === key(stair.id, highStair.id) && !ctx.touches(edge.source, edge.target)) return false;
      return !ctx.touches(edge.source, edge.target) || ctx.metrics.value('resolution-status', edge.id) === 'unresolved';
    });
    if (invalid.length)
      return noChange(`Repair or remove unresolved links in the scenario copy, then rerun Y: ${invalid.map(e => `#${e.source}-#${e.target}`).join(", ")}.`);

    // Keep existing graph links and enforce the hallway-only bedroom rule.
    const local = new Map([...beds.map(room => [room.id, hall.id] as const), ...highBeds.map(room => [room.id, highHall.id] as const)]);
    const conflicts = edges.filter(edge => (local.has(edge.source) && (local.get(edge.source) !== edge.target || edge.relationship !== 'access')) ||
      (local.has(edge.target) && (local.get(edge.target) !== edge.source || edge.relationship !== 'access')) ||
      (edge.source === entrance.id && edge.target !== hall.id) || (edge.target === entrance.id && edge.source !== hall.id));
    if (conflicts.length) return noChange(`Remove conflicting links manually: ${conflicts.map(e => `#${e.source}-#${e.target}`).join(', ')}.`);
    const existing = new Set(edges.map(edge => key(edge.source, edge.target)));
    const additions: Pair[] = [];
    const requireLink = (a: number, b: number) => { if (!existing.has(key(a, b))) { additions.push([a, b]); existing.add(key(a, b)); } };
    for (const [bed, corridor] of local) requireLink(bed, corridor);
    for (const room of [entrance, living, bath, stair]) requireLink(hall.id, room.id);
    for (const room of [highStair, highBath]) requireLink(highHall.id, room.id);
    for (const [service, corridor] of serviceAccess) requireLink(service, corridor);
    requireLink(stair.id, highStair.id);
    // Try fixed-size moves, quarter turns and exchanges of matching footprints.
    const required = [...edges.map(e => [e.source, e.target] as Pair), ...additions];
    const overlap = (a: SpatialNode, b: SpatialNode, axis: number) =>
      Math.min(a.position[axis]! + a.size[axis]!, b.position[axis]! + b.size[axis]!) - Math.max(a.position[axis]!, b.position[axis]!);
    const adjacent = (a: SpatialNode, b: SpatialNode) => {
      const spans = [0, 1, 2].map(axis => overlap(a, b, axis));
      return spans.every(n => n >= 0) && spans.filter(n => n === 0).length === 1;
    };
    const centreDistance = (a: SpatialNode, b: SpatialNode) => 3 * Math.hypot(...[0, 1, 2].map(i =>
      a.position[i]! - b.position[i]! + (a.size[i]! - b.size[i]!) / 2));
    const locate = (room: SpatialNode, x: number, y: number, turn = false): SpatialNode => ({
      ...room, position: [x, y, room.position[2]], size: turn ? [room.size[1], room.size[0], room.size[2]] : room.size,
    });
    let best: readonly SpatialNode[] = nodes;
    let bestGap = Infinity, bestTotal = Infinity;
    let repairCost = Infinity;
    let remainingIssue = '';
    function consider(plan: readonly SpatialNode[]) {
      const byId = new Map(plan.map(room => [room.id, room]));
      const get = (id: number) => byId.get(id)!;
      if (plan.some((a,i) => plan.slice(i+1).some(b => [0,1,2].every(axis => overlap(a,b,axis)>0)))) return;
      // Keep useful intermediate moves when several walls need to be repaired together.
      const walls: Pair[] = [...required, [laundry!.id, stair!.id], [utility!.id, highStair!.id], [storage!.id, highStair!.id]];
      const missing = walls.filter(([a,b]) => !adjacent(get(a),get(b)));
      let cost = missing.length;
      for (const [a,b] of missing) {
        cost += [0,1,2].reduce((sum,i) => sum + Math.max(0,-overlap(get(a),get(b),i)), 0);
      }
      let unsupported = 0;
      // Every upstairs cell must have a room underneath.
      const lower = plan.filter(room => room.position[2] === 0);
      for (const room of plan.filter(room => room.position[2] === 1)) {
        const [x,y] = room.position;
        for (let i=x; i<x+room.size[0]; i++) for (let j=y; j<y+room.size[1]; j++)
          if (!lower.some(r => i>=r.position[0] && i<r.position[0]+r.size[0] && j>=r.position[1] && j<r.position[1]+r.size[1])) unsupported++;
      }
      cost += unsupported;
      if (cost) {
        if (!Number.isFinite(bestGap) && cost < repairCost) {
          best = plan;
          repairCost = cost;
          remainingIssue = [missing.length ? 'Missing shared faces: '+missing.map(([a,b]) => '#'+a+'–#'+b).join(', ')+'.' : '',
            unsupported ? 'Unsupported upper-floor cells: '+unsupported+'.' : ''].filter(Boolean).join(' ');
        }
        return;
      }
      const shortcut = adjacent(get(stair!.id), get(living!.id));
      const links = required.map(([source,target],id) => ({source,target,id}));
      if (shortcut) links.push({source:stair!.id,target:living!.id,id:links.length});
      const access = collectiveAccess(plan, links, 4);
      if (access.unreachable) {
        if (!remainingIssue) remainingIssue = 'Check shared-access attributes and bedroom routes.';
        return;
      }
      const gaps = [beds, highBeds].map((group,i) => {
        const distances = group.map(r => centreDistance(get(r.id), get(i ? highHall!.id : hall!.id)));
        return Math.max(...distances) - Math.min(...distances);
      });
      const gap = Math.max(...gaps);
      if (gap < bestGap || (gap === bestGap && access.totalMetres < bestTotal)) {
        best = plan; bestGap = gap; bestTotal = access.totalMetres;
      }
    }
    consider(nodes);
    // Start a coordinated move from both aligned stairs. Mirror three bedroom
    // centres around each hall so their first legs have exactly equal length.
    const dining = find(ground,'dining-room'), kitchen = find(ground,'kitchen');
    const workspace = find(ground,'coworking-room');
    if (dining && kitchen && workspace) {
      type Slot = [SpatialNode, number, number, number, number];
      const slots: Slot[] = [
        [hall,0,0,6,1], [highHall,0,0,5,1], [stair,1,1,1,1], [highStair,1,1,1,1],
        [living,-1,1,2,2], [laundry,2,1,1,1], [utility,0,1,1,1], [storage,2,1,1,1],
        [beds[0]!,2,-2,1,2], [beds[1]!,3,-2,1,2], [beds[2]!,3,1,1,2],
        [highBeds[0]!,1,-2,1,2], [highBeds[1]!,3,-2,1,2], [highBeds[2]!,3,1,1,2],
        [bath,1,-2,1,2], [highBath,2,-2,1,2], [workspace,4,1,2,1], [entrance,6,0,1,1],
        [dining,-1,-1,1,2], [kitchen,0,-2,1,2],
      ];
      // Also try bedrooms parallel to the corridors and living at the ground hall midpoint.
      const parallel: Slot[] = [
        [hall,0,0,6,1], [highHall,0,0,5,1], [stair,1,1,1,1], [highStair,1,1,1,1],
        [living,2,1,2,2], [laundry,0,1,1,1], [utility,0,1,1,1], [storage,2,1,1,1],
        [beds[0]!,0,-1,2,1], [beds[1]!,4,-1,2,1], [beds[2]!,4,1,2,1],
        [highBeds[0]!,0,-1,2,1], [highBeds[1]!,3,-1,2,1], [highBeds[2]!,3,1,2,1],
        [bath,3,-2,1,2], [highBath,5,0,1,2], [workspace,-1,0,1,2], [entrance,2,-1,1,1],
        [dining,0,2,2,1], [kitchen,0,3,2,1],
      ];
      for (const pattern of [slots, parallel]) {
        if (pattern.every(([r,,,w,h]) => (r.size[0]===w && r.size[1]===h) || (r.size[0]===h && r.size[1]===w))) {
          // Match the existing hallway axis so a west-side bedroom retains its east-facing door.
          const vertical = hall.size[1] > hall.size[0];
          consider(pattern.map(([r,x,y,w,h]) => locate(r, (vertical ? y : x)+hall.position[0],
            (vertical ? x : y)+hall.position[1], r.size[0] !== (vertical ? h : w))));
        }
      }
    }
    // Align the two stair footprints as a group move. Try rotations and reflections
    // of the upper floor so its existing doors can be kept while testing support.
    function alignStoreys(plan: readonly SpatialNode[]) {
      const bottom = plan.find(r => r.id === stair!.id)!;
      const top = plan.find(r => r.id === highStair!.id)!;
      for (const turn of [false,true]) for (const sx of [1,-1]) for (const sy of [1,-1]) {
        const i = turn ? 1 : 0, j = turn ? 0 : 1;
        consider(plan.map(room => {
          if (room.position[2] === 0) return room;
          const dx = room.position[i] - top.position[i], dy = room.position[j] - top.position[j];
          return locate(room, bottom.position[0] + (sx === 1 ? dx : top.size[i] - dx - room.size[i]),
            bottom.position[1] + (sy === 1 ? dy : top.size[j] - dy - room.size[j]), turn);
        }));
      }
    }
    for (let pass=0; pass<8; pass++) {
      const base: readonly SpatialNode[] = best;
      for (const [i,a] of base.entries()) {
        for (const b of base.slice(i+1)) {
          if (a.position[2] !== b.position[2]) continue;
          const turn = a.size[0] !== b.size[0];
          if (a.size[0] !== b.size[turn ? 1 : 0] || a.size[1] !== b.size[turn ? 0 : 1]) continue;
          consider(base.map(r => r.id === a.id ? locate(a,b.position[0],b.position[1],turn) :
            r.id === b.id ? locate(b,a.position[0],a.position[1],turn) : r));
        }
        for (const turn of [false,true]) for (let dx=-2;dx<=2;dx++) for (let dy=-2;dy<=2;dy++) {
          if (!dx && !dy && (!turn || a.size[0] === a.size[1])) continue;
          consider(base.map(r => r.id === a.id ? locate(a,a.position[0]+dx,a.position[1]+dy,turn) : r));
        }
      }
      alignStoreys(base);
      if (best !== base && !Number.isFinite(bestGap)) alignStoreys(best);
      if (best === base) break;
    }
    if (!Number.isFinite(bestGap)) return noChange('No complete fixed-size layout found. Closest candidate: '+remainingIssue);
    const placed = new Map(best.map(room => [room.id,room]));
    const shortcut = adjacent(placed.get(stair.id)!,placed.get(living.id)!);
    if (shortcut) requireLink(stair.id,living.id);
    const links = [...edges, ...additions.map(([source,target],i) => ({source,target,id:-i-1}))];
    const result = collectiveAccess(best,links,4);
    if (result.unreachable) return noChange('Check the shared-access attributes and routes to the communal living room.');
    const floors = [[beds.map(r => placed.get(r.id)!), placed.get(hall.id)!], [highBeds.map(r => placed.get(r.id)!), placed.get(highHall.id)!]] as const;
    const measures = floors.map(([rooms, corridor]) => {
      // All routes share the same tail after the hallway, so compare exact squared first-leg lengths.
      const radius = rooms.map(room => [0, 1].reduce((sum, axis) =>
        sum + (room.position[axis]! - corridor.position[axis]! + (room.size[axis]! - corridor.size[axis]!) / 2) ** 2, 0));
      const equal = radius.every(value => value === radius[0]);
      const distances = rooms.map(room => `#${room.id} ${result.travelMetres[room.id]} m`).join(', ');
      return `Level ${corridor.position[2]}: ${distances} (${equal ? 'equal' : 'unequal first legs to the shared hallway'}).`;
    });
    const operations: SpatialOperation[] = additions.map(([source, target]) => ({ op: 'add-edge', source, target, relationship: 'access' }));
    // Stage exchanges away from the building with the original room dimensions.
    const moved = best.filter(r => {
      const old = nodes.find(n => n.id === r.id)!;
      return r.position.some((v,i) => v !== old.position[i]) || r.size[0] !== old.size[0];
    });
    const geometry: SpatialOperation[] = [];
    let stagingX = Math.max(...[...nodes,...best].map(r => r.position[0]+r.size[0])) + 1;
    for (const r of moved) {
      const old = nodes.find(n => n.id === r.id)!;
      geometry.push({op:'set-node-geometry',nodeId:r.id,position:[stagingX,0,r.position[2]],size:old.size});
      stagingX += old.size[0]+1;
    }
    for (const r of moved) geometry.push({op:'set-node-geometry',nodeId:r.id,position:r.position,size:r.size});
    operations.unshift(...geometry);
    const doors = additions.map(([a, b]) => `#${a}-#${b}`).join(', ');
    return { kind: 'transformation', operations, summary: [
      doors ? `Add doors: ${doors}.` : 'All permitted circulation doors are already present.',
      `Moved or rotated rooms: ${moved.map(r => "#"+r.id).join(", ") || "none"}. All room dimensions preserved.`, ...measures,
      shortcut ? '' : 'The stair and living room have no shared wall for a direct shortcut.',
    ].filter(Boolean).join(' ') };
  },
});
