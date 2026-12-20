import { defineDesignAnalysis } from '@student-api';
import { depth } from '../lib/depth';
export default defineDesignAnalysis({
  id:'library-depth', label:'Entrance depth',
  inputs:[{kind:'node',label:'Start room'}],
  uses:{functions:['reading-room'],nodeFields:['room_name','quiet_need']},
  run(ctx){
    const start=ctx.inputs[0]!;
    const d=depth(ctx.design.edges,start);
    const rooms=ctx.design.nodes;
    const name=(r:typeof rooms[number])=>'#'+r.id+' '+r.custom.room_name;
    const max=Math.max(...Object.values(d));
    const last=rooms.filter(r=>d[r.id]===max);
    const missing=rooms.length-Object.keys(d).length;
    return {kind:'analysis',value:max,nodeValues:d,
      text:'From #'+start+' · '+max+' steps to '+last.map(name).join(' and ')+'. Unreachable: '+missing+'.'};
  }
});