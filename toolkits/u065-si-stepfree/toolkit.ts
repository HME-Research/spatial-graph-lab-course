import { defineToolkit } from '@student-api';

/**
 * Step-free mixed-use toolkit (u065-si): homes and small offices.
 *
 * Question: can everyone, including wheelchair users, reach the rooms they need?
 *
 * - accessNeed (rooms): must a wheelchair user be able to reach this room? Each Function gives its own default.
 * - roomName (rooms): a readable name for the Data table and the report.
 * - stepFree (relationships): can you pass between the two rooms without a step or stair?
 */
export default defineToolkit({
  name: 'u065-si-stepfree',
  defaultDesign: 'u065-si-design-a',
  custom: {
    nodes: {
      roomName: {
        kind: 'text',
        label: 'Name',
        description: 'A readable room name, e.g. "Bedroom 1".',
      },
      accessNeed: {
        kind: 'boolean',
        default: false,
        label: 'Access need',
        description: 'Yes if a wheelchair user must be able to reach this room.',
      },
    },
    edges: {
      stepFree: {
        kind: 'boolean',
        default: true,
        label: 'Step-free',
        description: 'Yes if you can pass between the two rooms without a step, threshold or stair.',
      },
    },
  },
});
