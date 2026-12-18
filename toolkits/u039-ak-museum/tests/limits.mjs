// Run each limit in a fresh Node process so peak RSS is specific to that run.
import { museum } from '../lib/graph.ts';
import { circulationNetwork, searchStats, stateLimit, moveLimit } from '../lib/edge-search.ts';

// Two 2-by-5 storeys with five vertical connections and two missing entrance links.
const nodes = [...'EGGCGGGGCGGGCGGCGGGG'].map((role,i)=>({
  id:i+1,function:role==='G'?'gallery':i?'corridor':'entrance'
}));
const links=[];
for(let i=0;i<20;i++){
  if(i%5 && i!==1) links.push([i,i+1]);
  if(i%10>=5 && i!==5) links.push([i-4,i+1]);
}
for(const i of [1,2,4,7,8]) links.push([i,i+10]);
const edges=links.map(([source,target],id)=>({source,target,id}));
const m=museum({nodes,edges},()=> 'direct');
const stats=searchStats();
const states=Number(process.argv[2] ?? stateLimit);
const moves=Number(process.argv[3] ?? moveLimit);
const start=performance.now();
const answer=circulationNetwork(m,moves,undefined,stats,states);
const elapsed=performance.now()-start;
if(typeof answer!=='string' && [answer.repeats,answer.revisits,answer.steps].join()!=='2,2,22')
  throw Error('unexpected optimum');
console.log({states,moves,ms:Math.round(elapsed),peakMiB:Math.round(process.resourceUsage().maxRSS/1024),
  ...stats,result:typeof answer==='string'?answer:'exact'});
