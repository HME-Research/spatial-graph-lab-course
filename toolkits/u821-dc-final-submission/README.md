# Co-living house — collective circulation

Toolkit `u821-dc-final-submission`, by Dolathep Chetty (`u821-dc`), for *Graph, Rules & Space*.

## Idea

In a co-living house, residents share the living room, but each household keeps a private bedroom. This toolkit asks how directly every bedroom reaches the communal living room **using shared space only**. It never routes through another household's bedroom or a restricted room. It then rearranges the plan so that private rooms open only onto a hallway. All bedrooms then get routes of equal length that do not pass through other rooms.

## Functions

| Function id | Label | Colour | Default zone / privacy |
|---|---|---|---|
| `main-entrance` | Main entrance | `#777685` | circulation / shared |
| `living-room` | Living room | `#d88d50` | public / shared |
| `kitchen` | Kitchen | `#65965f` | service / restricted |
| `dining-room` | Dining room | `#bc9e42` | public / shared |
| `bedroom` | Bedroom | `#6977b5` | private / household |
| `bathroom` | Bathroom | `#519b9b` | private / household |
| `hallway` | Hallway | `#8d8174` | circulation / shared |
| `staircase` | Staircase | `#817858` | circulation / shared |
| `laundry-room` | Laundry & utility room | `#819487` | – |
| `utility-room` | Utility room | `#758d83` | – |
| `storage-room` | Storage room | `#8f9a90` | – |
| `coworking-room` | Shared workspace | `#9987bb` | – |
| `upper-living-room` | Upper-floor living room | `#ca9566` | private / household |

## Custom attributes

| Key | Kind | Used for |
|---|---|---|
| `collectiveAccess` | yes / no | **Used by the algorithms.** A shared route may cross this room. |
| `privacy` | shared / household / restricted | **Used by the algorithms.** A shared route never crosses a restricted room. |
| `zone` | public / private / service / circulation | Recorded in the designs. |
| `roomName` | text | Recorded in the designs (for example "Bedroom A"). |
| `residentGroup` | A–F / All | Recorded in the designs: which household uses the room. |
| `floorLevel` | number | Recorded in the designs: the planned storey. |

A room is **shared** when it is not a bedroom, has Collective access set to yes and its privacy is not restricted. Bedrooms are destinations, never crossed.

## Algorithms

| Panel | Algorithm | Input | What it does |
|---|---|---|---|
| Analyse › Node | **BFS Room Depth** (`bfs-room-depth`) | Start room (always #1, the entrance) | Counts the fewest steps from the start room to every room along any link. It colours a depth gradient and names the deepest rooms. It counts unreachable rooms, which show no value. |
| Analyse › Network | **Collective Accessibility (%)** (`collective-accessibility`) | Maximum steps (default 2) | Runs a breadth-first search from the collective living rooms through shared rooms only. For each bedroom it reports steps and centre-to-centre metres. It also reports the % of bedrooms within the step limit, the depth gap and the distance gap, and highlights the longest route. |
| Transform | **Collective Circulation Optimisation (X)** (`collective-circulation-optimisation`) | Step limit 2, move rooms on, seed 1, 1000 attempts | Hallway-only rule: bedrooms, shared bathrooms and laundry/utility rooms open only onto a hallway. It adds the missing hallway doors and searches room positions that keep every room's size, floor and existing links. It ranks layouts by unreachable bedrooms, then coverage, depth gap, distance gap and total length. |
| Transform | **Collective Circulation Optimisation Y (X + two storeys)** (`two-storey-circulation-optimisation`) | – | On one storey, Y runs rule X unchanged and gives the same result. On two storeys, it also aligns the two stair nodes and keeps every upper-floor cell supported by a room below. It adds a stair–living-room door where they share a wall. The two-storey part was tested on Design B's layout only. |

**The Student API cannot delete links.** X and Y stop and name any link that breaks the hallway-only rule. Delete that link by hand in a scenario copy, then run the transform again.

## Designs

| File | Design | Rooms | Delete by hand before X / Y |
|---|---|---|---|
| `designs/u821-dc-design-a.json` | Design A – Three-person Co-living House, one storey | 10 | link **#2-#6** (bedroom #6 opens onto the living room) |
| `designs/u821-dc-design-b.json` | Design B – Six-person Co-living House, two storeys | 20 | link **#2-#7** (bedroom #7 opens onto the living room) |

Both files are the designs **before** any transform.

## How to run

1. In the repository root: `npm run dev`, then open `http://localhost:5173/?toolkit=u821-dc-final-submission`.
2. **Open toolkit design…** and choose Design A or Design B.
3. **Analyse › Node › BFS Room Depth**: pick room **#1** as the start room.
4. **Analyse › Network › Collective Accessibility (%)**: keep the limit at 2.
5. Make a scenario copy. Select the link **#2-#6** (Design A) or **#2-#7** (Design B) and delete it.
6. **Transform › Collective Circulation Optimisation (X)**: **Run** to preview, **Apply** to accept. Then run the two analyses again.
7. On Design B, go back to the copy from step 5 and run **Collective Circulation Optimisation Y (X + two storeys)**, then the analyses. On Design A, Y gives the same result as X.

Check the toolkit: `npm run check:toolkit -- -t u821-dc-final-submission` must end with `PASSED`.
