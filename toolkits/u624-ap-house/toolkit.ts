import { defineToolkit } from '@student-api';

/**
 * u624-ap-house: a two-storey family house toolkit about privacy and sound.
 *
 * - `privacy` (rooms): is the room private (bedroom, bathroom, study) or shared? Each Function
 *   gives its own default; change it on a single room in Properties.
 * - `acoustic_door` (connections): does this connection have a sound-insulating door?
 */
export default defineToolkit({
  name: 'u624-ap-house',
  defaultDesign: 'u624-ap-design-a',
  custom: {
    nodes: {
      privacy: {
        kind: 'enum',
        values: ['private', 'shared'],
        default: 'shared',
        label: 'Privacy',
        description: 'Private rooms (bedroom, bathroom, study) need quiet; shared rooms are used by everyone.',
      },
    },
    edges: {
      acoustic_door: {
        kind: 'boolean',
        default: false,
        label: 'Acoustic door',
        description: 'True if this connection has a sound-insulating door.',
      },
    },
  },
});
