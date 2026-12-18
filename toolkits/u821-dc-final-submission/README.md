# Co-living house — collective circulation

Toolkit `u821-dc-final-submission` (Dolathep Chetty, `u821-dc`). It studies how directly each bedroom in a co-living house reaches the shared living room, and rearranges the plan so that private rooms open only onto a hallway.

## Custom attributes used by the algorithms

- **Collective access** (`collectiveAccess`, yes/no): the room may be crossed on a shared route.
- **Privacy classification** (`privacy`: shared / household / restricted): restricted rooms are never crossed.

`zone`, `roomName`, `residentGroup` and `floorLevel` are recorded in the designs for reference.

## Algorithms

| Panel | Algorithm | What it does |
|---|---|---|
| Analyse › Node | **BFS Room Depth** | Steps from the chosen start room to every room; names the deepest rooms and counts unreachable ones. |
| Analyse › Network | **Collective Accessibility (%)** | Steps and metres from each bedroom to the collective living room through shared rooms only; % of bedrooms within the step limit (default 2), depth gap and distance gap; highlights the longest route. |
| Transform | **Collective Circulation Optimisation (X)** | Hallway-only rule: bedrooms, shared bathrooms and laundry/utility rooms open only to a hallway. Adds missing hallway doors and searches room positions (seed 1, 1000 attempts) keeping sizes, floors and links. Links that break the rule must be deleted by hand first. |
| Transform | **Collective Circulation Optimisation Y (X + two storeys)** | One storey: applies X unchanged. Two storeys: also aligns the two stairs and the upper floor over the ground floor. The two-storey part was tested on Design B's layout only. |

## Designs

- `designs/u821-dc-design-a.json` — Design A, one storey.
- `designs/u821-dc-design-b.json` — Design B, two storeys.

Try it: `npm run dev`, open `http://localhost:5173/?toolkit=u821-dc-final-submission`, then **Open toolkit design…**.
