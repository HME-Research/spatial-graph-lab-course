import {defineToolkit} from '@student-api';
export default defineToolkit({
  name: 'u187-yc-rest',
  defaultDesign: 'u187-yc-design-a',
  custom: {nodes: {
    roomName: {kind:'text',label:'Room name'},
    publicAccess: {kind:'boolean',default:true,label:'Open to visitors'},
    hasSeating: {kind:'boolean',default:false,label:'Seating available'},
    canSplit: {kind:'boolean',default:false,label:'May give up exhibition area'}
  }}
});
