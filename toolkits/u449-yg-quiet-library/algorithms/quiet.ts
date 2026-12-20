import { defineDesignAnalysis } from '@student-api';
import { depth } from '../lib/depth';
export default defineDesignAnalysis({
  id:'library-quiet', label:'Quiet rooms at entry',
  inputs:[{kind:'node',label:'Start room'}],
  uses:{functions:['reading-room'],nodeFields:['room_name','quiet_need']},
  run(ctx){
    const start=ctx.inputs[0]!;
    const d=depth(ctx.design.edges,start);
    const rooms=ctx.design.nodes;
    const name=(r:typeof rooms[number])=>'#'+r.id+' '+r.custom.room_name;
    const flags=rooms.filter(r=>r.function==='reading-room' && r.custom.quiet_need==='high' && d[r.id]===1);
    return {kind:'analysis',value:flags.length,highlightNodes:flags.map(r=>r.id),
      text:'One step from #'+start+': '+(flags.map(name).join(', ') || 'no high-quiet reading rooms')+'.'};
  }
});