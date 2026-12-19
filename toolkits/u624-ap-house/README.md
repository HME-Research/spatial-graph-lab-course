# u624-ap-house: privacy and sound in a family house

**What it is for:** Two-storey family houses. The toolkit checks whether private rooms (bedrooms, bathrooms, study) are protected from the noise of shared rooms, and how deep each room sits in the plan.

**Toolkit name:** `u624-ap-house` (branch `toolkit/u624-ap`). Open the app with `?toolkit=u624-ap-house`.

## Functions (`functions/`)

| id | label | colour | window fraction | privacy default |
|---|---|---|---:|---|
| `entrance` | Entrance | `#e8b04a` | 0.30 | shared |
| `circulation` | Circulation | `#f07b3a` | 0.10 | shared |
| `stair` | Stair | `#b07a4f` | 0.15 | shared |
| `living-room` | Living room | `#2fbfa5` | 0.45 | shared |
| `kitchen` | Kitchen | `#8cc63f` | 0.30 | shared |
| `patio` | Patio | `#f4cf8a` | 0.00 | shared |
| `utility` | Utility | `#9aa3ad` | 0.05 | shared |
| `bedroom` | Bedroom | `#e0469b` | 0.30 | private |
| `bathroom` | Bathroom | `#6c8fd6` | 0.08 | private |
| `study` | Study | `#8e5cc9` | 0.35 | private |

## Custom attributes (`toolkit.ts`)

| key | on | kind | meaning |
|---|---|---|---|
| `privacy` | rooms | enum: private / shared | Private rooms need quiet; each Function gives its own default. |
| `acoustic_door` | connections | boolean (default false) | Whether the connection has a sound-insulating door. |

## Algorithms (`algorithms/`)

- **BFS depth from a room** (design analysis, Analyse › Node): breadth-first search from the selected room; colours every room by its number of steps, names the deepest room(s) and counts unreachable rooms.
- **Privacy & acoustic conflicts** (design analysis, Analyse › Network): finds private rooms joined to shared rooms without an acoustic door (H) and private rooms directly above shared rooms (V).
- **Add acoustic doors** (transform, Transform): sets `acoustic_door` to true on every Access connection between a private and a shared room that has none.

## Designs (`designs/`)

- **Design A – single-storey house** (`u624-ap-design-a.json`, the default): 8 rooms on one floor.
- **Design B – two-storey house** (`u624-ap-design-b.json`): 14 rooms on two floors; the Utility room (14) has no connection, to test unreachable rooms.

## How to try it

1. `npm run check:toolkit -- -t u624-ap-house` and `npm run typecheck`
2. `npm run dev`, open `http://localhost:5173/?toolkit=u624-ap-house`
3. **Open toolkit design…** › *Toolkit: u624-ap-house* › Design A or B.
4. Select the Entrance (1), Analyse › Node › **BFS depth from a room**.
5. Analyse › Network › **Privacy & acoustic conflicts** (A: 2 conflicts, B: 6).
6. Transform › **Add acoustic doors** › Run › Apply, then run the conflicts analysis again (A: 0, B: 2 vertical left).
