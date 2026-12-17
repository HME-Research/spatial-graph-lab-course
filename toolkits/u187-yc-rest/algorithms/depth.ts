import {defineGraphAlgorithm} from '@student-api';
import {distances} from '../lib/routes';
export default defineGraphAlgorithm({
  id:'depth',label:'Spatial depth (BFS)',inputs:[{kind:'node',label:'Starting room'}],
  run({graph,inputs}){
    const d=distances(graph.edges,[inputs[0]!]);
    const high=Math.max(...d.values());
    const last=[...d].filter(([,v])=>v===high).map(([id])=>'#'+id);
    return {kind:'analysis',value:high,nodeValues:Object.fromEntries(d),
      text:'Deepest '+last.join(', ')+' · Unreachable '+(graph.nodes.length-d.size)};
  }
});
