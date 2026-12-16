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
3. **Transform → Add buffer rooms** takes one grid strip from the room with the larger floor area at the shared wall. The strip becomes a Moderate Buffer room with direct access doors to both rooms. If floor areas tie, the preview favours the cut that displaces fewer doors, then the one that preserves the Quiet room. A neighbouring door displaced by the strip gets direct access through the buffer. Review these door changes and the original edge IDs in the preview. After **Apply**, delete the listed edges and rerun **Quiet room check**. If the larger room cannot spare a strip, the transform skips that cut.

To try it, draw a Bedroom and Living room at least two cells deep on either side of a shared wall. Connect them and run the transform. After deleting the original connection, the route is Bedroom → Buffer → Living room. It has one buffer and still receives Fail under the three-step quiet-room rule.
