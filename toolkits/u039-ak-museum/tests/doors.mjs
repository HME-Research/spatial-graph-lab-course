import { optimise } from '../lib/optimise.ts';
import { candidates } from '../lib/movement.ts';
import { searchStats, circulationNetwork } from '../lib/edge-search.ts';
import { museum } from '../lib/graph.ts';
import { circulationNetwork as cycles } from './cycle-reference.ts';

// Synthetic unit rooms. Every omitted horizontal grid link is an eligible wall.
function benchmark(name, width, roles, missing, stairs = []) {
  const level = stairs.length ? roles.length / 2 : roles.length;
  const nodes = [...roles].map((role,i) => ({
    id:i+1, function:({E:'entrance',G:'gallery',A:'atrium',C:'corridor',S:'landing'})[role],
    position:[i%width,Math.floor(i%level/width),Math.floor(i/level)],size:[1,1,1],custom:{},
  }));
  const walls = [];
  for(let i=0;i<nodes.length;i++) {
    if(i%width) walls.push([i,i+1]);
    if(i%level>=width) walls.push([i-width+1,i+1]);
  }
  const edges = walls.filter(pair=>!missing.includes(pair.join('-'))).concat(stairs)
    .map(([source,target],i)=>({id:i+1,source,target,relationship:'access',custom:{}}));
  const ctx = { design:{nodes,edges}, customFields:{edges:[]}, nodeCustom:()=>({}),edgeCustom:()=>({}),
    touches:(a,b)=>walls.some(([x,y])=>x===a && y===b),canRelate:()=>true,
    metrics:{value:key=>key==='actual-area'?9:'direct'},params:{} };
  const doors = candidates(ctx);
  if(doors.length!==missing.length) throw Error('candidate count');
  for (const priority of ['Circulation','Adaptability']) {
    ctx.params={priority};
    const stats=searchStats();
    const start=performance.now();
    const plan=optimise(ctx,stats);
    console.log(name,priority,doors.length,(performance.now()-start).toFixed(2),stats,plan.summary);
    if(plan.operations.length>1 || plan.summary.includes('incomplete')) throw Error(plan.summary);
    if(priority!=='Circulation') continue;

    // Compare every trial against the retired exact method, including the winning endpoint IDs.
    const scores=[undefined,...doors].map(door=>{
      const links=door?[...edges,{...door,id:edges.length+1}]:edges;
      const graph=museum({nodes,edges:links},()=> 'direct');
      const answer=cycles(graph);
      const route=circulationNetwork(graph);
      for(const key of ['repeats','revisits','steps']) {
        if(route[key]!==answer[key]) throw Error(name+' '+key);
      }
      if(typeof answer==='string') throw Error(answer);
      return [answer.repeats,answer.revisits,answer.steps];
    });
    const index=scores.map((_,i)=>i).sort((i,j)=>scores[i][0]-scores[j][0] ||
      scores[i][1]-scores[j][1] || scores[i][2]-scores[j][2])[0];
    const expected=doors[index-1];
    const actual=plan.operations[0];
    if(expected?.source!==actual?.source || expected?.target!==actual?.target) throw Error('door mismatch');
  }
}
benchmark('Small',2,'EGGG',['1-2']);
benchmark('A',4,'EGGGCGGGCGGCGGGG',['1-2','3-7','6-10','10-14','11-12']);
benchmark('B',4,'EACSGGGGGCCSGGGG',['2-6','9-10','11-12'],[[4,12]]);
benchmark('Grid',4,'EGGCGGGGCGGGCGGCGGGG',['16-20']);
console.log('Vite process peak RSS MiB',Math.round(process.resourceUsage().maxRSS/1024));
