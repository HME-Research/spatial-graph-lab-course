import { defineToolkit } from '@student-api';

/**
 * u150-my-studentaccom: one flat of a student accommodation building, entered from a lift lobby.
 * Bedrooms with their own ensuite open off a hallway, with a shared living room and dining kitchen.
 *
 * - `name` is exactly the folder name (the toolkit name): the app shows it ("Toolkit: u150-my-studentaccom").
 * - No `defaultDesign` yet: you draw your designs in the app and add them to `designs/`.
 * - `custom.nodes` lists attributes that EVERY room has; `custom.edges` those every relationship has.
 *   A Function gives its own default for a room attribute (see `functions/`).
 */
export default defineToolkit({
  name: 'u150-my-studentaccom',
  custom: {
    nodes: {
      privacy: {
        kind: 'enum',
        values: ['communal', 'shared', 'private'],
        label: 'Privacy',
        description:
          'Who uses the room: communal = everyone in the building, shared = only the students of this flat, private = one student.',
      },
      beds: {
        kind: 'number',
        min: 0,
        default: 0,
        label: 'Beds',
        description: 'How many students sleep in this room.',
      },
    },
    edges: {
      closedOff: {
        kind: 'boolean',
        default: false,
        label: 'Closed off',
        description: 'Yes = this door is blocked up and nobody can walk through it. The algorithms skip it.',
      },
    },
  },
});
