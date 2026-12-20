import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

// One grid cell is 3 m by 3 m in this toolkit.
type Box = { x: number; y: number; w: number; h: number };
type Room = Box & { id: number; private: boolean; independent: boolean; min: number };
type Link = { source: number; target: number };
const area = (b: Box) => b.w * b.h * 9;
const overlap = (a: Box, b: Box) => [
  Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x,b.x),
  Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y,b.y)
] as const;
function wall(a: Box, b: Box) {
  const [x,y] = overlap(a,b);
  return (x === 0 && y > 0) || (y === 0 && x > 0);
}

// Take a one-cell strip from one side. Both pieces remain rectangles.
function cuts(b: Box) {
  const {x,y,w,h} = b;
  const options: [Box,Box][] = [];
  if (w > 1) {
    options.push([{x:x+1,y,w:w-1,h},{x,y,w:1,h}]);
    options.push([{x,y,w:w-1,h},{x:x+w-1,y,w:1,h}]);
  }
  if (h > 1) {
    options.push([{x,y:y+1,w,h:h-1},{x,y,w,h:1}]);
    options.push([{x,y,w,h:h-1},{x,y:y+h-1,w,h:1}]);
  }
  return options;
}

// Merge only if the two pieces fill their bounding box exactly.
function join(a: Box, b: Box) {
  if (!wall(a,b)) return;
  const x = Math.min(a.x,b.x), y = Math.min(a.y,b.y);
  const box = {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};
  if (area(box) === area(a)+area(b)) return box;
}

// A private room can be a destination, but cannot be used as a shortcut.
function reachable(rooms: Room[], links: readonly Link[], start: number, publicOnly: boolean) {
  const graph = new Map(rooms.map(r => [r.id, [] as number[]]));
  const blocked = new Set(rooms.filter(r=>r.private).map(r=>r.id));
  for (const {source,target} of links) {
    graph.get(source)!.push(target);
    graph.get(target)!.push(source);
  }
  const seen = new Set([start]);
  for (const id of seen) {
    if (publicOnly && id !== start && blocked.has(id)) continue;
    for (const n of graph.get(id)!) seen.add(n);
  }
  return seen;
}

export default defineSpatialAlgorithm({
  id: 'partial-circulation-insertion',
  label: 'Partial Circulation Insertion',
  run(ctx) {
    const stop = (summary: string) => ({ kind:'transformation' as const, summary, operations:[] });
    const {nodes,edges} = ctx.design;
    const entrances = nodes.filter(n=>n.function === 'entrance');
    if (entrances.length !== 1) return stop('Provide exactly one entrance.');
    const start = entrances[0]!.id, z = entrances[0]!.position[2];
    if (nodes.some(n=>n.position[2]!==z || n.size[2]!==1)) return stop('Use one storey.');
    if (nodes.length>100 || edges.length>300) return stop('This local search supports up to 100 rooms and 300 links.');
    for (const e of edges) {
      if (ctx.metrics.value('resolution-status',e.id)!=='direct' || (e.boundaryShift && e.boundaryShift!=='none'))
        return stop('Use direct links without boundary shifts.');
    }

    // Read the actual project settings, including any room-specific overrides.
    const rooms: Room[] = [];
    for (const n of nodes) {
      const {isPrivate,requiresIndependentAccess,minimumArea} = ctx.nodeCustom(n.id);
      if (typeof isPrivate!=='boolean' || typeof requiresIndependentAccess!=='boolean' ||
          typeof minimumArea!=='number' || !(minimumArea>0)) return stop('Check privacy and minimum area for #'+n.id);
      const [x,y] = n.position, [w,h] = n.size;
      const r = {x,y,w,h,id:n.id,private:isPrivate,independent:requiresIndependentAccess,min:minimumArea};
      if (area(r)<r.min || ctx.metrics.value('area',n.id)!==area(r)) return stop('Check area for #'+n.id);
      if (rooms.some(t=>overlap(t,r).every(d=>d>0))) return stop('Overlapping rooms.');
      rooms.push(r);
    }
    rooms.sort((a,b)=>a.id-b.id);
    if (reachable(rooms,edges,start,false).size!==rooms.length) return stop('Connect unreachable rooms first.');
    const access = reachable(rooms,edges,start,true);
    const affected = rooms.filter(r=>r.independent && !access.has(r.id));
    if (!affected.length) return stop('No privacy conflicts. No changes needed.');

    type Choice = { changed: Room[]; halls: Room[]; links: Link[]; left: number[]; cost: number };
    let best: Choice | undefined;
    let doorOnly = affected.length;
    let tried = 0;
    const limit = 2400;

    // Keep all original doors. Test a public route to each new hall and add only useful doors.
    function test(changed: Room[], strips: Box[]) {
      if (++tried>limit) return;
      if (changed.some(r=>area(r)<r.min || area(r)>area(rooms.find(t=>t.id===r.id)!))) return;
      const halls = strips.map((b,i)=>({...b,id:-1-i,private:false,independent:true,min:9}));
      const layout = rooms.map(r=>changed.find(t=>t.id===r.id) ?? r);
      const byId = new Map(layout.map(r=>[r.id,r]));
      if (edges.some(e=>!wall(byId.get(e.source)!,byId.get(e.target)!))) return;
      const links: Link[] = [];
      const sources = layout.filter(r=>access.has(r.id) && (!r.private || r.id===start));
      const pending = [...halls];
      while (pending.length) {
        const i = pending.findIndex(h=>sources.some(s=>wall(s,h)));
        if (i<0) return;
        const h = pending.splice(i,1)[0]!;
        const from = sources.find(s=>wall(s,h))!;
        links.push({source:from.id,target:h.id});
        sources.push(h);
      }
      // Prefer a direct public door where one already fits.
      const all = [...layout,...halls];
      let reached = reachable(all,[...edges,...links],start,true);
      for (const room of affected) {
        if (reached.has(room.id)) continue;
        const dest = byId.get(room.id)!;
        const from = sources.find(s=>wall(s,dest));
        if (!from) continue;
        links.push({source:from.id,target:dest.id});
        reached = reachable(all,[...edges,...links],start,true);
      }
      const left = affected.filter(r=>!reached.has(r.id)).map(r=>r.id);
      if (!halls.length) doorOnly = left.length;
      if (left.length>=affected.length) return;
      // Exclude dead ends. Each passage must serve an independently reached destination.
      for (const h of halls) {
        const without = links.filter(e=>e.source!==h.id && e.target!==h.id);
        const bypass = reachable(all,[...edges,...without],start,true);
        if (!affected.some(r=>reached.has(r.id) && !bypass.has(r.id))) return;
      }
      const cost = halls.reduce((sum,h)=>sum+area(h),0);
      if (!best || left.length<best.left.length || (left.length===best.left.length &&
          (cost<best.cost || (cost===best.cost && links.length<best.links.length))))
        best = {changed,halls,links,left,cost};
    }

    // A door-only solution costs no floor area.
    test([],[]);
    if (doorOnly>0) {
      // Try a short strip in one room, including on irregular footprints.
      for (const a of rooms) for (const [keep,strip] of cuts(a)) {
        if (a.id===start || area(keep)<a.min) continue;
        const first = {...a,...keep};
        test([first],[strip]);
        // Reuse the released cells in an adjacent room. First shrink A, then move B.
        for (const b of rooms) {
          if (b.id===a.id || b.id===start || tried>=limit) continue;
          const region = join(strip,b);
          if (!region || region.w>32 || region.h>32) continue;
          for (const [rest,leg] of cuts(region)) {
            const [dx,dy] = overlap(rest,b);
            if (dx<=0 || dy<=0 || area(rest)<b.min) continue;
            test([first,{...b,...rest}],[leg]);
            // A perpendicular second cut gives a connected L-shaped passage.
            for (const [last,turn] of cuts(rest)) {
              if (!wall(leg,turn) || (leg.w===region.w)===(turn.w===rest.w)) continue;
              if (overlap(last,b).some(d=>d<=0)) continue;
              test([first,{...b,...last}],[leg,turn]);
            }
          }
        }
      }
    }
    const pick = best as Choice | undefined;
    if (!pick) return stop('No feasible improvement in the local search. Conflicts: '+affected.length);
    const operations: SpatialOperation[] = [];
    for (const r of pick.changed) operations.push({op:'set-node-geometry',nodeId:r.id,
      position:[r.x,r.y,z],size:[r.w,r.h,1]});
    const ref = (id:number) => id<0 ? 'hall'+(-id) : id;
    for (const h of pick.halls) operations.push({op:'add-node',ref:String(ref(h.id)),
      function:'shared-circulation',position:[h.x,h.y,z],size:[h.w,h.h,1],
      custom:{isPrivate:false,requiresIndependentAccess:true,minimumArea:9}});
    for (const e of pick.links) operations.push({op:'add-edge',source:ref(e.source),
      target:ref(e.target),relationship:e.source<0 && e.target<0?'open':'access'});
    const summary = [
      'Privacy conflicts: '+affected.length+' to '+pick.left.length+' (doors alone: '+doorOnly+' remaining).',
      'Shared circulation: '+pick.cost+' m². Total area unchanged: '+rooms.reduce((n,r)=>n+area(r),0)+' m².',
      ...pick.changed.map(r=>'#'+r.id+': '+area(rooms.find(t=>t.id===r.id)!)+' to '+area(r)+' m².'),
      'New links: '+pick.links.map(e=>ref(e.source)+' to '+ref(e.target)).join(', ')+'.',
      pick.left.length ? 'Still affected: '+pick.left.join(', ') : 'All rooms independently accessible where required.',
      tried>=limit ? 'Search limit reached.' : ''
    ].join(' ');
    return {kind:'transformation',summary,operations};
  }
});
