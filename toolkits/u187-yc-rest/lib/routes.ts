import type {DesignAnalysisContext, SpatialNode} from '@student-api';

// Use one start for depth, or seed all the public seats at step zero.
export function distances(links: readonly {source:number;target:number}[], starts:number[]) {
  const adjacent=new Map<number,number[]>();
  for(const {source:a,target:b} of links){
    if(!adjacent.has(a)) adjacent.set(a,[]);
    if(!adjacent.has(b)) adjacent.set(b,[]);
    adjacent.get(a)!.push(b);
    adjacent.get(b)!.push(a);
  }
  const queue=[...new Set(starts)], depth=new Map(queue.map(id=>[id,0]));
  for(const id of queue){
    for(const next of adjacent.get(id)??[]){
      if(depth.has(next)) continue;
      depth.set(next,depth.get(id)!+1);
      queue.push(next);
    }
  }
  return depth;
}

// A private room cannot be a shortcut or a source of public seats.
export function audit(ctx:Pick<DesignAnalysisContext,'design'|'metrics'>, radius:number,
  fields:(n:SpatialNode)=>SpatialNode['custom']){
  const nodes=ctx.design.nodes.filter(n=>fields(n).publicAccess===true);
  const ids=new Set(nodes.map(n=>n.id));
  const seats=nodes.filter(n=>fields(n).hasSeating===true).map(n=>n.id);
  const links=ctx.design.edges.filter(e=>{
    const status=ctx.metrics.value('resolution-status',e.id);
    return ids.has(e.source)&&ids.has(e.target)&&(status==='direct'||status==='routed');
  });
  const depth=distances(links,seats);
  const galleries=nodes.filter(n=>n.function==='gallery').sort((a,b)=>a.id-b.id);
  // Assess every public room, but only galleries can give up floor area.
  const outside=nodes.filter(n=>(depth.get(n.id)??Infinity)>radius).sort((a,b)=>a.id-b.id);
  const beyond=outside.filter(n=>n.function==='gallery');
  return {depth,galleries,beyond,outside,publicCount:nodes.length};
}
