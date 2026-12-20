import { defineSpatialAlgorithm } from '@student-api';
import { depth } from '../lib/depth';
export default defineSpatialAlgorithm({
  id:'quick-browse', label:'Quick browsing',
  parameters:{entrance:{kind:'number',default:1,label:'Entrance ID'}},
  run(ctx){
    const d=depth(ctx.design.edges,Number(ctx.params.entrance));
    const operations=[];
    const matches=[];
    for(const r of ctx.design.nodes){
      const c=ctx.nodeCustom(r.id);
      if(r.function!=='reading-room'||c.quiet_need!=='high'||d[r.id]!==1) continue;
      const seats=Math.min(Number(c.seats),4);
      matches.push('#'+r.id+' '+c.room_name+' ('+c.seats+' to '+seats+' seats)');
      const updates={room_name:'Quick browse - '+c.room_name,noise:'medium',quiet_need:'medium',seats};
      for(const [key,value] of Object.entries(updates)){
        operations.push({op:'set-node-custom-attribute' as const,nodeId:r.id,key,value});
      }
    }
    return {kind:'transformation',operations,summary:matches.length?'Quick browsing: '+matches.join(', '):'No eligible reading rooms. No changes.'};
  }
});
