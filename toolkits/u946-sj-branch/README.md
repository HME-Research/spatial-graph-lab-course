# Spatial Resilience · Community centres

Which circulation spaces can close without cutting off other rooms? How much can one additional doorway improve access?

## Run the toolkit in Spatial Graph Lab

Run `npm run dev` from the course repository. Open the local URL printed by Vite and append `?toolkit=u946-sj-branch`. Choose Open toolkit design and select A or B. Each opens a project. Keep the unmodified version for comparison.

1. Select Porch #1. In Analyse → Node, choose 01 · Spatial depth (BFS). Colours count connections from the start. A missing value means unreachable.
2. In Analyse → Network, choose 02 · Critical spaces. Each coloured room is closed in a separate trial. The colour value counts other rooms lost and the highlight marks the worst closure. The large number adds the losses across trials. A room can contribute to more than one trial.
3. In Transform choose 03 · Add best bypass. Run, inspect the preview and Apply. Repeat step 2. Compare the same plan or graph before and after.
4. Try a second door, then run again. No additional door should be proposed. Reopen the original design to start over.

## Designs and expected results

| Layout | Nodes / links | Maximum depth from 1 | First door | Second door | Total losses |
|---|---|---|---|---|---|
| A · The Forum | 8 / 8 | 3, rooms 5 and 8 | 3–4 | 5–6 | 6 → 4 → 0 |
| B · Twin stairs | 15 / 17 | 6, room 14 | 1–9 | 13–14 | 13 → 1 → 0 |

A has a single central hall and a small loop. Closing the hall cuts off five rooms. Closing the exhibition cuts off one. B has stacked stair pairs 7–10 and 5–12. Closing the atrium cuts off twelve rooms, while closing the west landing cuts off the seminar room.

## Assumptions

Use one Entrance. Set Room name to distinguish repeated functions. Test closure defaults on for Hall, Gallery and Stair. Edit this flag in Properties to change the trials. The entrance always stays open. Rooms already unreachable are excluded.

Both Access and Open count as two-way links. Each step costs one. Candidate doors must join reachable rooms on the same level sharing a wall without an existing edge. Each candidate is tested separately. The smallest pair of IDs wins a tie. Only a strict improvement is offered. In B, 3–4 ties with 1–9 on the first run.

Zero means no secondary losses under the selected single closures. The calculation does not assess simultaneous failures, occupancy, permissions, physical door clearance or evacuation compliance. Check whether routing through an occupied studio is appropriate.
