import { defineToolkit } from '@student-api';
export default defineToolkit({
  name: 'u449-yg-quiet-library', defaultDesign: 'u449-yg-design-a',
  custom: { nodes: {
    room_name: {kind:'text', label:'Room name'},
    quiet_need: {kind:'enum', label:'Quiet need', values:['low','medium','high']},
    noise: {kind:'enum', label:'Noise', values:['quiet','medium','loud']},
    seats: {kind:'number', label:'Seats', min:0, default:0},
    shelves: {kind:'number', label:'Shelves', min:0, default:0}
  }}
});
