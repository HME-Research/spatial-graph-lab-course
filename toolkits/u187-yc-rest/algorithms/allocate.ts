import {defineSpatialAlgorithm, type TransformationResult, type SpatialNode} from '@student-api';
import {audit} from '../lib/routes';

function unchanged(summary:string):TransformationResult{
  return {kind:'transformation',summary,operations:[]};
}
type Box=Pick<SpatialNode,'position'|'size'>;
function wall(a:Box,b:Box){
  const end=(box:Box,i:0|1)=>box.position[i]+box.size[i];
  if(a.position[2]!==b.position[2])return false;
  return ([0,1] as const).some(i=>{
    const j=i===0?1:0;
    return (end(a,i)===b.position[i]||end(b,i)===a.position[i]) &&
      Math.min(end(a,j),end(b,j))>Math.max(a.position[j],b.position[j]);
  });
}
export default defineSpatialAlgorithm({
  id:'allocate',label:'Rest space allocation',
  parameters:{
    radius:{kind:'number',default:2,min:1,max:10,label:'Maximum steps to seating'},
    minimum:{kind:'number',default:60,min:9,label:'Minimum original gallery area (m²)'},
    maxBay:{kind:'number',default:60,min:9,max:60,label:'Maximum rest area (m²)'}
  },
  run(ctx){
    const r=ctx.params.radius??2, minimum=ctx.params.minimum??60;
    const maxBay=Math.min(60,ctx.params.maxBay??60);
    if(!Number.isInteger(r)||r<1||r>10)return unchanged('Use whole steps.');
    const {nodes,edges}=ctx.design;
    const {depth,beyond,galleries,outside}=audit(ctx,r,n=>ctx.nodeCustom(n.id));
    if(!galleries.length)return unchanged('No public galleries.');
    if(!outside.length)return unchanged('All public rooms are within the chosen limit.');
    if(!beyond.length)return unchanged('Only non-gallery rooms exceed the limit. No gallery eligible.');
    // Avoid moving any existing routed connection.
    if(edges.some(e=>ctx.metrics.value('resolution-status',e.id)!=='direct'))
      return unchanged('Check routed or unresolved links first.');
    // Only galleries beyond the user's limit are candidates. Break equal distances by ID.
    const steps=(id:number)=>depth.get(id)??Infinity;
    beyond.sort((a,b)=>steps(b.id)-steps(a.id)||a.id-b.id);
    for(const a of beyond){
      const area=ctx.metrics.value('actual-area',a.id);
      if(ctx.nodeCustom(a.id).canSplit!==true||typeof area!=='number'||area<minimum||a.size[2]!==1)continue;
      const links=edges.filter(e=>e.source===a.id||e.target===a.id);
      const near=links.map(e=>nodes.find(n=>n.id===(a.id===e.source?e.target:e.source))!).sort((x,y)=>x.id-y.id);
      if(near.some(n=>n.size[2]!==1||n.position[2]!==a.position[2]||ctx.metrics.value('boundary-adjusted',n.id)===true))continue;
      if(ctx.metrics.value('boundary-adjusted',a.id)===true)continue;
      // Try neighbours farthest from seating first, then test each side.
      const partners=near.filter(n=>n.function==='gallery'&&ctx.nodeCustom(n.id).publicAccess===true);
      partners.sort((a,b)=>steps(b.id)-steps(a.id)||a.id-b.id);
      for(const b of partners){
        for(const [i,low] of [[1,false],[1,true],[0,false],[0,true]] as const){
          const loss=a.size[i===1?0:1]*9;
          if(a.size[i]<2||loss>maxBay||area-loss<40)continue;
          const p:[number,number,number]=[...a.position],q:[number,number,number]=[...a.position];
          const keep:[number,number,number]=[...a.size],cut:[number,number,number]=[...a.size];
          keep[i]--;cut[i]=1;
          if(low)p[i]++;else q[i]+=keep[i];
          const retained={position:p,size:keep},rest={position:q,size:cut};
          if(!near.every(n=>wall(retained,n)))continue;
          if(!wall(rest,b))continue;
          return {kind:'transformation',summary:'Limit '+r+' steps. '+(depth.has(a.id)?steps(a.id)+' steps to seating. ':'No route to seating. ')+'Split #'+a.id+' ('+area+' to '+(area-loss)+' m²). Add '+loss+' m² of seating shared with #'+b.id+'.',
            operations:[
              {op:'set-node-geometry',nodeId:a.id,...retained},
              {op:'add-node',ref:'bay',function:'rest',...rest,custom:{roomName:"Shared rest bay",hasSeating:true,publicAccess:true,canSplit:false}},
              {op:'add-edge',source:'bay',target:a.id,relationship:'access'},
              {op:'add-edge',source:'bay',target:b.id,relationship:'access'}
            ]};
        }
      }
    }
    return unchanged('No qualifying gallery with a safe shared strip.');
  }
});




