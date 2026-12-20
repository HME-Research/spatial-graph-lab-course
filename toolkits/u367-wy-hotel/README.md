# Backpacker hostel

**What it is for:** small, self-service city hostels for young backpackers on one or two levels. Social rooms (reception, lounge, shared kitchen, bar) sit close to sleeping rooms (dorms with two bunk beds, twin private rooms). The toolkit measures how deep each room lies from a chosen room, checks whether quiet rooms are far enough from loud ones, sets each room's privacy from its depth, and adds shared bathrooms until every bedroom has one with space nearby.

**Toolkit name:** `u367-wy-hotel` (the folder name; the toolkit started as a small-hotel toolkit and became a hostel). Open the app with `?toolkit=u367-wy-hotel`.

## Functions (`functions/`)

| id | label | colour | noise | privacy | beds |
|---|---|---|---|---|---|
| `porch` | Entrance porch | #d81b60 | medium | public | 0 |
| `reception` | Entrance & reception | #f4c20d | medium | public | 0 |
| `lounge` | Lounge | #e53935 | loud | public | 0 |
| `kitchen` | Shared kitchen | #fb8c00 | loud | public | 0 |
| `bar` | Bar & café | #8e24aa | loud | public | 0 |
| `laundry` | Laundry | #9ccc65 | medium | semi-private | 0 |
| `storage` | Storage (reception staff only) | #8d6e63 | medium | private | 0 |
| `corridor` | Corridor | #cfcfcf | medium | semi-private | 0 |
| `stair` | Stair | #455a64 | medium | semi-private | 0 |
| `bathroom` | Shared bathroom | #00acc1 | medium | semi-private | 0 |
| `ensuite` | En-suite bathroom | #3949ab | medium | private | 0 |
| `dorm` | Dorm room (two bunk beds) | #1e88e5 | quiet | private | 4 |
| `private-room` | Private room (two single beds) | #43a047 | quiet | private | 2 |

The hostel is self-service, so there is no staff office. In the designs the porch has open walls and a pergola roof (a look in `settings.styles`).

## Custom attributes (`toolkit.ts`, every room)

| key | kind | meaning |
|---|---|---|
| `noise` | quiet / medium / loud | how much noise the room makes or must be protected from |
| `privacy` | public / semi-private / private | who may enter: anyone, only guests, only the room's own guests |
| `beds` | number ≥ 0 | guests who sleep in the room (dorm 4, private room 2, others 0) |

No custom edge attributes. Every edge (Access or Open) counts as one step, both ways.

## Algorithms (`algorithms/`, shared BFS in `lib/graph.ts`)

- **Steps from a room (BFS)** (analysis, Analyse › Node): pick a start room; every room is coloured by its steps from it; unreachable rooms get no value. The text names the deepest room(s) and counts the unreachable ones.
- **Noise buffer** (analysis, Analyse › Queries, input *Minimum steps*, 3): one BFS from all loud rooms together gives each quiet room its steps to the nearest loud room. Quiet rooms closer than the minimum light up, with the loud room that is too close.
- **Privacy from depth** (transform, parameters *Public up to* 1, *Semi-private up to* 2): BFS from the Entrance & reception; depth 0–1 → public, 2 → semi-private, 3 or more → private. Only rooms that change are listed; unreachable rooms keep their value.
- **Bathroom load** (transform, parameters *Guests per bathroom* 4, *Steps to a bathroom* 2): bedrooms in id order each take the nearest bathroom (shared or en-suite) that still has space within the step limit, walking never through another bedroom (so an en-suite serves only its own room). While a bedroom fails, a Shared bathroom is added in the first free cell next to its corridor or stair, with a door, and every bedroom is checked again.

## Designs (`designs/`)

- `u367-wy-design-a.json`: one level, 10 rooms, 9 edges (a tree). Porch and reception, lounge open to the kitchen, a guest bathroom at the front; a corridor to one dorm, two private rooms and a shared bathroom at the back.
- `u367-wy-design-b.json`: two levels, 17 rooms, 16 edges. Social rooms downstairs; the stair is reached from both reception and lounge (loop 1–2–5); upstairs two dorms, one shared bathroom and two private rooms with en-suites. The storage room (7) is deliberately unconnected.

## Checked results (default inputs)

| | Design A | Design B |
|---|---|---|
| BFS from room 1 | 2, 10:1; 3, 4, 9:2; 5–8:3; deepest 5, 6, 7, 8 (3 steps); 0 unreachable | 2, 5, 17:1; 3, 4, 6, 8:2; 9:3; 10–14:4; 15, 16:5; deepest 15, 16 (5 steps); 1 unreachable (7) |
| Noise buffer (min 3) | 3 of 3 quiet rooms too close (6, 7, 8: 2 steps from 2 Lounge) | all 4 quiet rooms pass (4 steps) |
| Privacy from depth | 2 change: 3 → semi-private, 5 → private | 5 change: 3, 4 → semi-private; 5 → public; 9, 14 → private; 7 kept |
| Bathroom load | fails on distance (7, 8: bathroom 9 is 3 steps away); adds a Shared bathroom at (-1, 1), door to 4 | fails on capacity (11: bathroom 14 full, en-suites not shared); adds a Shared bathroom at (4, 1) on level 1, door to 9 |

## How to try it

1. `npm run check:toolkit -- -t u367-wy-hotel`
2. `npm run dev`, open `http://localhost:5173/?toolkit=u367-wy-hotel`, **Open toolkit design…** › Design A or B.
3. Select room 1 › Analyse › Node › **Steps from a room (BFS)**; Analyse › Queries › **Noise buffer**; Transform › **Privacy from depth** or **Bathroom load** › Run › Apply.
