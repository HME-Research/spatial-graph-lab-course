import {defineDesignAnalysis} from '@student-api';
import {audit} from '../lib/routes';
export default defineDesignAnalysis({
  id:'coverage',label:'Rest accessibility (%)',
  uses:{functions:['gallery'],nodeFields:['publicAccess','hasSeating']},
  inputs:[{kind:'number',label:'Maximum steps to seating',default:2,min:1,max:10}],
  run(ctx){
    const r=ctx.inputs[0]??2;
    if(!Number.isInteger(r))return {kind:'analysis',text:'Use whole steps.'};
    const {depth,galleries,beyond,outside,publicCount}=audit(ctx,r,n=>n.custom);
    if(!publicCount)return {kind:'analysis',text:'No public rooms.'};
    const limit=r+(r===1?' step':' steps');
    const ids=outside.map(n=>n.id);
    const summary=(publicCount-ids.length)+'/'+publicCount+' public rooms within '+limit+
      (ids.length?' · Outside limit or unreachable: '+ids.map(i=>'#'+i).join(', '):' · Target met');
    const result={kind:'analysis' as const,nodeValues:Object.fromEntries(depth),highlightNodes:ids};
    if(!galleries.length)return {...result,text:summary+' · No public galleries.'};
    const count=galleries.length-beyond.length;
    return {...result,value:Math.round(1000*count/galleries.length)/10,
      text:count+'/'+galleries.length+' galleries · '+summary+' · Unreachable: '+(publicCount-depth.size)};
  }
});
