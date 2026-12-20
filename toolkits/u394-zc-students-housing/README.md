# Student Housing Toolkit

**What it is for:** This toolkit describes shared student flats and records how private each room should be and how many people typically use it.

**Toolkit name:** `u394-zc-students-housing`.

## Functions

| ID | Label | Colour | Window fraction |
|---|---|---|---:|
| `entrance` | Entrance | `#e87851` | 0.35 |
| `corridor` | Corridor | `#9aa6b2` | 0.10 |
| `circulation` | Circulation | `#9aa6b2` | 0.10 |
| `bedroom` | Bedroom | `#5ca8cb` | 0.75 |
| `shared-kitchen` | Shared kitchen | `#f3aa55` | 0.45 |
| `shared-lounge` | Shared lounge | `#d9b66f` | 0.65 |
| `living` | Living room | `#d9b66f` | 0.65 |
| `kitchen` | Kitchen | `#f3aa55` | 0.45 |
| `study-roon` | Study room | `#a58ac4` | 0.60 |
| `bathroom` | Bathroom | `#6c8fc7` | 0.20 |
| `stair` | Stair | `#c5c7c9` | 0.10 |

## Custom attributes

- `privacy`: shared, semi-private or private.
- `occupancy`: typical number of people using the room.
- `noise`: quiet, moderate or loud; Function defaults describe typical use.
- `noiseLevel`: numeric rating from 1 (quietest) to 5 (noisiest).

Noise ratings: bathroom 1; bedrooms and study room 2; entrance, circulation and stairs 3; living rooms 4; kitchens 5.

## Designs

- `design_a.json`: the submitted single-floor design (10 nodes).
- `design_b.json`: the updated student flat (17 rooms across two storeys).

## Algorithm

- `room-network-depth` (Analyse, Node): runs BFS from the selected room, colours reachable rooms by connection count, highlights the deepest rooms and reports the number of unreachable rooms.
- `noise-conflict-map` (Analyse, Network): shows each room's numeric noise rating on the graph and highlights all connections with the largest rating difference.
- `circulation-bottleneck-map` (Analyse, Network): shows how many room pairs lose a route if each room is removed, and highlights critical rooms and single-connection bottlenecks.
- `functional-adjacency-map` (Analyse, Network): shows a compact Function adjacency matrix and highlights bedrooms directly connected to kitchens or living rooms, missing kitchen-living links and bathrooms without bedroom or circulation access.
- `privacy-gradient-map` (Analyse, Network): numbers rooms as shared (1), semi-private (2) or private (3), and highlights direct links that skip a level.
- `soften-privacy-transitions` (Transform): changes shared rooms directly connected to private rooms to semi-private, creating a one-level privacy transition without changing geometry.
- `bedroom-area-rebalance` (Transform): requests a 1.5 m boundary shift into an adjacent bathroom so its bedroom gains area, while checking bathroom area, shared-wall geometry and existing shifts.

The transformation previews report which bedroom-bathroom pairs can be adjusted and which need a different spatial solution.
