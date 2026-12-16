# Noise buffers for houses and schools

Use this toolkit to count graph connections between indoor Quiet rooms and Loud rooms across one or two floors. Every connection counts as one step in either direction. A change of floor has the same cost. Garden is the outdoor Function. A garden can lie on a route or be a Loud destination.

## Room Functions

Every room has one editable field, **Noise levels** (`noiselevel`). Choose Quiet, Moderate or Loud in Properties. Each Function uses its own colour and the app's default façade.

The **Quiet room check** also reads the school's numeric scale: 1 = Quiet, 2 = Moderate and 3 = Loud. Both formats use the identifier `noiselevel`. New buffers use the middle level in the project's field format.

| Function | ID | Colour | Default noise |
|---|---|---|---|
| Bedroom | `bedroom` | `#6483c4` | Quiet |
| Classroom | `classroom` | `#598eb0` | Quiet |
| Teachers' office | `teachers-office` | `#8d78aa` | Quiet |
| Garden | `garden` | `#498149` | Quiet |
| Library | `library` | `#476994` | Quiet |
| Entrance | `entrance` | `#cca263` | Moderate |
| Corridor | `corridor` | `#a68f7a` | Moderate |
| Kitchen | `kitchen` | `#df996f` | Moderate |
| Toilet | `toilet` | `#76b6c5` | Moderate |
| Storage | `storage` | `#998667` | Moderate |
| Buffer room | `buffer-room` | `#c4bb79` | Moderate |
| Living room | `living-room` | `#c77a70` | Loud |
| Auditorium | `auditorium` | `#ab5674` | Loud |
| Basketball court | `basketball-court` | `#d37b3e` | Loud |
| Swimming pool | `swimming-pool` | `#368f9e` | Loud |
| Canteen | `canteen` | `#b75849` | Loud |

## Try it

Open the app with `?toolkit=u606-ah-branch`, choose **Create project**, then draw your house or school. You can add your own drawings later using the instructions in `designs/README.md`.

1. **Analyse → Node → Breadth-first search**. Select a start room. Give it 0, then visit rooms in queue order, numbering each unvisited neighbour one step farther. A gradient shows the step counts. The summary names the deepest rooms and counts unreachable rooms.
2. **Analyse → Network → Quiet room check** checks every indoor Quiet room automatically. 🔴 Fail means a Loud room is one or two connections away. 🟢 Pass means the nearest Loud room is at least three connections away or none is reachable. Each failure lists the quiet room, its nearest Loud room and the distance. If two Loud rooms are equally close, the lower room ID wins. For long reports, read the details in each failed room’s result row. The app assigns the map fill colours.
3. **Transform → Add buffer rooms**. On a working copy, split the first connection on the lowest-ID failed room's route with a Moderate Buffer room. Recheck and repeat until every indoor Quiet room passes. Each buffer goes beside the Quiet room on its floor, favouring the wall facing the next room on the route. If all walls are blocked, it uses the nearest free cell on that floor. Preview all buffers together and note the listed original connections. Press **Apply**, manually delete those original connections, then rerun **Quiet room check**. The preview's pass predictions assume all listed connections have been deleted. Finish those deletions before running the transform again.

For a quick check, draw Bedroom connected directly to Living room and leave a Library disconnected. Bedroom should fail at one step and Library should pass. The preview should add one buffer. After deleting the original connection, Bedroom should pass at two steps. The Moderate buffer counts as a step and receives no verdict.
