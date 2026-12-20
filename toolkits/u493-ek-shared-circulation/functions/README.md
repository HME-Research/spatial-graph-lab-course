# Room functions and attributes

Each function sets the colour and default values for rooms of that type. A dash indicates an unset default. The two original layouts use eight functions between them. The transformation adds Shared Circulation. Neither layout uses Studio.

| Function | ID | Colour | Private space | Requires independent access | Minimum area |
| --- | --- | --- | --- | --- | ---: |
| Entrance | `entrance` | #60778a | No | Yes | 9 m² |
| Living Room | `living` | #80a58a | No | Yes | 18 m² |
| Dining Room | `dining` | #c8b66c | No | Yes | 9 m² |
| Kitchen | `kitchen` | #bb8059 | No | Yes | 9 m² |
| Study | `study` | #4f7cc0 | No | Yes | 18 m² |
| Storage | `storage` | #9b9a8f | No | Yes | 9 m² |
| Bedroom | `bedroom` | #b66e80 | Yes | Yes | 18 m² |
| Bathroom | `bathroom` | #8b7cac | Yes | Yes | 9 m² |
| Shared Circulation | `shared-circulation` | #328883 | No | Yes | 9 m² |
| Studio | `studio` | #e8a33d | — | — | — |

## Room settings

A room’s own value overrides its function default. Select a room in **Properties** to inspect or change its settings.

| Field | Meaning |
| --- | --- |
| `roomName` | Identifies a room among others with the same function. Each original room has a name. A new shared hall defaults to “Shared Hall”. |
| `isPrivate` | A private room can be a destination. An independent route cannot pass through it to another room. |
| `requiresIndependentAccess` | Identifies destinations that need an independent route from the entrance. |
| `minimumArea` | Sets the minimum floor area in square metres that the transformation must retain. |
| `needsDaylight` | Records a daylight preference. Both designs leave it unset. |
| `canTolerateNoise` | Records tolerance of outside noise. Both designs leave it unset. |

The two analyses count every link in both directions. All links in these designs are access links, each representing a door. The toolkit defines no custom edge attributes.
