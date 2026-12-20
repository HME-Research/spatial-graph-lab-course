# Original designs

Both files contain schema-v2 layouts on Level 0, before any changes. Each grid cell covers 9 m². Design B’s floor area excludes the courtyard.

| File | Layout | Entrance | Nodes | Edges | Floor area |
| --- | --- | --- | ---: | ---: | ---: |
| `u493-ek-design-a.json` | Shared housing | 4 | 10 | 9 | 216 m² |
| `u493-ek-design-b.json` | Courtyard housing | 1 | 19 | 21 | 567 m² |

## Routes to check

The sequences use room IDs and start at each entrance. Apply **Partial Circulation Insertion** to obtain the revised routes. The independent routes avoid all other private rooms.

| Bedroom | Original shortest route | Independent route after the change |
| --- | --- | --- |
| A · 2 | 4 → 5 → 10 → 2 | 4 → 5 → 11 → 2 |
| A · 8 | 4 → 5 → 3 → 8 | 4 → 7 → 8 |
| B · 8 | 1 → 2 → 6 → 7 → 8 | 1 → 2 → 6 → 8 |
| B · 9 | 1 → 2 → 6 → 7 → 8 → 9 | 1 → 2 → 6 → 9 |
| B · 17 | 1 → 11 → 15 → 16 → 17 or 1 → 11 → 15 → 18 → 17 | 1 → 11 → 12 → 13 → 20 → 17 |

Hall 11 in A measures 3 × 9 m. Bedroom 10 gives up 18 m² and Bedroom 2 gives up 9 m². Hall 20 in B measures 3 × 6 m. Study 15 gives up 18 m² and Bedroom 16 shifts one cell to the right without losing floor area. All existing doors stay in place.
