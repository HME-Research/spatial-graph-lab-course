import { defineDesignAnalysis } from '@student-api';
import { reportQuietRooms } from '../lib/quiet-room-report';

// The app enables this check when the project contains its declared noise field.
export default defineDesignAnalysis({
  id: 'quiet-room-check-project',
  label: 'Quiet room check',
  inputs: [],
  uses: { functions: ['garden'], nodeFields: ['noise_level'] },
  run(ctx) {
    return reportQuietRooms(ctx, 'noise_level');
  },
});
