# Co-living house — collective circulation

Toolkit `u821-dc-final-submission`, by Dolathep Chetty (`u821-dc`), for *Graph, Rules & Space*.

## Idea

In a co-living house, residents share the living room, but each household keeps a private bedroom. This toolkit asks how directly every bedroom reaches the shared living room **using shared space only**. It never routes through another household's bedroom or a restricted room. It then rearranges the plan, floor by floor, so that every bedroom opens only onto a hallway and all bedrooms on a floor have walks of (almost) the same length.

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

Edge attributes:

| Key | Kind | Used for |
|---|---|---|
| `doorStatus` | open / closed (default open) | **Used by the algorithms.** A closed link stays in the design, but no route uses it. X2 closes links that break its door rules. |
| `doorPosition` | number 0–1 (default 0.5) | **Used by the door-to-door distance.** Where the door sits along the shared wall: 0 = one end, 1 = the other, 0.5 = middle. X2 may slide doors. The plan drawing does not move the door. |

A room is **shared** when it is not a bedroom, has Collective access set to yes and its privacy is not restricted. Bedrooms are destinations, never crossed.

## Two ways to measure a walk

- **Centre to centre**: each link counts as the straight line between the centres of the two rooms. Simple, but a long hallway becomes one point at its centre.
- **Door to door** (used by X2 by default): the walk starts at the bedroom door, crosses each room in a straight line from the door you enter by to the door you leave by, and ends at the destination's door. Doors sit on the shared wall at their `doorPosition`.

Rooms are on a 3 m grid, so lengths are in metres. Steps are always counted first; metres only compare routes with the same number of steps.

## Algorithms

| Panel | Algorithm | Input | What it does |
|---|---|---|---|
| Analyse › Node | **BFS Room Depth** (`bfs-room-depth`) | Start room (always #1, the entrance) | Counts the fewest steps from the start room to every room along any open link. It colours a depth gradient and names the deepest rooms. |
| Analyse › Network | **Collective Accessibility (%)** (`collective-accessibility`) | Maximum steps (default 2) | Breadth-first search from the living room through shared rooms and open links only. For each bedroom it reports steps and centre-to-centre metres, the % of bedrooms within the step limit, the depth gap and the distance gap, and highlights the longest route. |
| Analyse › Network | **Collective Accessibility (%) - door to door** (`collective-accessibility-door`) | Maximum steps (default 2) | The same, with door-to-door metres. |
| Transform | **Collective Circulation Optimisation X2** (`floor-circulation-x2`) | Distance door / centre (default door), mode equal / balanced / compact (default equal), equal within 0.5 m, step limit 2, seed 1, 1000 attempts | See below. |

### X2, step by step

1. **Door rules.** A bedroom opens only onto the hallway of its own floor. The stair (one node spanning both floors) links only to hallways. Links that break a rule are **closed** (`doorStatus`), because the Student API cannot delete links. Missing doors are added: bedrooms and shared service rooms to their hallway, the ground hallway to the living room, the stair to each hallway.
2. **Search.** Grow 1000 Level 0 layouts from the hallway (rooms keep their size and floor; closed links keep their shared wall so no corridor is drawn). Build the upper floor on the best Level 0 layouts. Every plan must keep each bedroom on an outside wall (window), must not get a longer outer wall than the original on any floor, must keep the entrance on the outside, and must not leave more upper-floor area without a room below than the original.
3. **Score each floor on its own.** Level 0 bedrooms walk to the living room. Upper-floor bedrooms walk to the stair. The stair counts as one step, like a hallway. Plans are ranked: fewer steps, then walks equal within the tolerance, then the smallest difference between walks, then the shortest total walk, then the outer wall. Level 0 is ranked first, then each upper floor.
4. **Refine.** From the best plans on four different ground floors, move, turn or swap rooms one cell at a time while the score improves. With door-to-door distance, also slide each door on a hallway, stair or living-room wall in steps of 0.05.
5. **Modes.** *equal* (most equal walks first), *balanced* (walks within 1 m count as equal, then the most compact plan), *compact* (shortest outer wall first). All modes keep every rule.

## Designs

| File | Design | Rooms | Link X2 closes |
|---|---|---|---|
| `designs/u821-dc-design-a.json` | Design A – Three-person Co-living House, one storey | 10 | **#2-#6** (bedroom #6 opens onto the living room) |
| `designs/u821-dc-design-b.json` | Design B – Six-person Co-living House, two storeys; the stair is one node (#11) spanning both floors | 19 | **#2-#7** (bedroom #7 opens onto the living room) |

Both files are the designs **before** X2.

## How to run

1. In the repository root: `npm run dev`, then open `http://localhost:5173/?toolkit=u821-dc-final-submission`.
2. **Open toolkit design…** and choose Design A or Design B.
3. **Analyse › Node › BFS Room Depth**: pick room **#1** as the start room.
4. **Analyse › Network › Collective Accessibility (%) - door to door**: keep the limit at 2.
5. **Transform › Collective Circulation Optimisation X2**: keep the default parameters, **Run** to preview (Design B takes a few seconds), **Apply** to accept. Then run the analyses again.
6. To try again, reopen the design. Running X2 on a plan it has already changed treats that plan as the new original.

Note: on Design B the analyses measure the whole house to the ground-floor living room, so upper bedrooms need 4 steps (bedroom, hallway, stair, hallway). X2 instead aims for 2 steps on each floor: to the living room on Level 0 and to the stair on Level 1.

Check the toolkit: `npm run check:toolkit -- -t u821-dc-final-submission` must end with `PASSED`.
