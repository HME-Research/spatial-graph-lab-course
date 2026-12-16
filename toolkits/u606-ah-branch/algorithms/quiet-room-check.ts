import { defineDesignAnalysis } from '@student-api';
import { reportQuietRooms } from '../lib/quiet-room-report';

// The app enables this check when the project contains its declared noise field.
export default defineDesignAnalysis({
  id: 'quiet-room-check',
  label: 'Quiet room check (toolkit field)',
  inputs: [],
  uses: { functions: ['garden'], nodeFields: ['noiseLevel'] },
  run(ctx) {
    return reportQuietRooms(ctx, 'noiseLevel');
  },
});
