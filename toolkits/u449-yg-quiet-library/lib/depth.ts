export function depth(edges: readonly {source:number,target:number}[], start:number){
  const result:Record<number,number> = {[start]:0};
  const queue=[start];
  for(let head=0;head<queue.length;head++){
    const room=queue[head];
    for(const edge of edges){
      if(edge.source!==room && edge.target!==room) continue;
      const next=edge.source===room ? edge.target : edge.source;
      if(result[next]!==undefined) continue;
      result[next]=result[room]!+1;
      queue.push(next);
    }
  }
  return result;
}
