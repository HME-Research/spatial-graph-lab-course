# Backpacker hostel

**What it is for:** small city hostels for young backpackers on one or two levels. Social rooms (reception, lounge, shared kitchen, bar) sit close to sleeping rooms (dorms, private rooms). The toolkit measures how deep each room lies from a chosen room, checks whether quiet rooms are far enough from loud ones, and sets each room's privacy from its depth.

**Toolkit name:** `u367-wy-hotel` (the folder name; the toolkit started as a small-hotel toolkit and became a hostel). Open the app with `?toolkit=u367-wy-hotel`.

## Functions (`functions/`)

| id | label | colour | noise | privacy |
|---|---|---|---|---|
| `reception` | Entrance & reception | #e0a43a | medium | public |
| `lounge` | Lounge | #e8603c | loud | public |
| `kitchen` | Shared kitchen | #d98c2b | loud | public |
| `bar` | Bar & café | #c0392b | loud | public |
| `laundry` | Laundry | #8fb3a5 | medium | semi-private |
| `corridor` | Corridor | #c9c2b2 | medium | semi-private |
| `stair` | Stair | #56606e | medium | semi-private |
| `bathroom` | Shared bathroom | #5fb3b3 | medium | semi-private |
| `staff` | Staff office | #7d6b91 | medium | private |
| `storage` | Storage | #9a9a9a | medium | private |
| `dorm` | Dorm room | #4f7cc0 | quiet | private |
| `private-room` | Private room | #2f4f8f | quiet | private |

## Custom attributes (`toolkit.ts`, every room)

| key | kind | meaning |
|---|---|---|
| `noise` | quiet / medium / loud | how much noise the room makes or must be protected from |
| `privacy` | public / semi-private / private | who may enter: anyone, only guests, only the room's own guests or staff |

No custom edge attributes. Every edge (Access or Open) counts as one step, both ways.

## Algorithms (`algorithms/`, shared BFS in `lib/graph.ts`)

- **Steps from a room (BFS)** (analysis, Analyse › Node): pick a start room; every room is coloured by its steps from it; unreachable rooms get no value. The text names the deepest room(s) and counts the unreachable ones.
- **Noise buffer** (analysis, Analyse › Queries, input *Minimum steps*, 3): one BFS from all loud rooms together gives each quiet room its steps to the nearest loud room. Quiet rooms closer than the minimum light up, with the loud room that is too close.
- **Privacy from depth** (transform, parameters *Public up to* 1, *Semi-private up to* 2): BFS from the Entrance & reception; depth 0–1 → public, 2 → semi-private, 3 or more → private. Only rooms that change are listed; unreachable rooms keep their value.

## Designs (`designs/`)

- `u367-wy-design-a.json`: one level, 8 rooms, 7 edges. Social rooms at the front, a corridor, two dorms, a private room and a bathroom at the back.
- `u367-wy-design-b.json`: two levels, 16 rooms, 14 edges. Social rooms downstairs, sleeping rooms upstairs; the storage room (8) is deliberately unconnected.

## Checked results (default inputs)

| | Design A | Design B |
|---|---|---|
| BFS from room 1 | 2:1, 3:2, 4:2, 5–8:3; deepest 5, 6, 7, 8 (3 steps); 0 unreachable | 2:1, 5:1, 3/4/6/9:2, 7/10/16:3, 11–15:4; deepest 11–15 (4 steps); 1 unreachable (8) |
| Noise buffer (min 3) | 3 of 3 quiet rooms too close (6, 7, 8: 2 steps from 2 Lounge) | all 4 quiet rooms pass (4 steps) |
| Privacy from depth | 2 change: 3 → semi-private, 5 → private | 6 change: 3, 4 → semi-private; 5 → public; 10, 15, 16 → private; 8 kept |

## How to try it

1. `npm run check:toolkit -- -t u367-wy-hotel`
2. `npm run dev`, open `http://localhost:5173/?toolkit=u367-wy-hotel`, **Open toolkit design…** › Design A or B.
3. Select room 1 › Analyse › Node › **Steps from a room (BFS)**; Analyse › Queries › **Noise buffer**; Transform › **Privacy from depth** › Run › Apply.
