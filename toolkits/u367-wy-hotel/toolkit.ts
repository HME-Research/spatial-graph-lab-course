import { defineToolkit } from '@student-api';

/**
 * Backpacker hostel: a small city hostel for young travellers on one or two levels. Social rooms
 * (reception, lounge, shared kitchen, bar) sit next to sleeping rooms (dorms, private rooms), so the
 * toolkit checks how deep each room lies, whether loud rooms are too close to quiet ones, and whether
 * every bed has a bathroom near enough. The hostel is self-service: reception is the only staffed room.
 *
 * - `name` is the folder name, so the app shows "Toolkit: u367-wy-hotel".
 * - `custom` lists the three attributes EVERY room has. Each Function in `functions/` gives its own
 *   default; a design can change a single room's value.
 */
export default defineToolkit({
  name: 'u367-wy-hotel',
  custom: {
    nodes: {
      noise: {
        kind: 'enum',
        values: ['quiet', 'medium', 'loud'],
        label: 'Noise level',
        description: 'How much noise the room makes or needs to be protected from. "Noise buffer" checks quiet rooms against loud ones.',
      },
      privacy: {
        kind: 'enum',
        values: ['public', 'semi-private', 'private'],
        label: 'Privacy',
        description: 'Who may enter: anyone (public), only guests (semi-private) or only the room\'s own guests (private).',
      },
      beds: {
        kind: 'number',
        min: 0,
        default: 0,
        label: 'Beds',
        description: 'Guests who sleep in the room: a dorm has two bunk beds (4), a private room two single beds (2). "Bathroom load" uses it.',
      },
    },
  },
});
