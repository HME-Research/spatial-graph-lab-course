# Quiet Library

Yezhen Gu · 26211449 · Spatial Graph Lab · AD Skills  
Branch `toolkit/u449-yg` · Toolkit `u449-yg-quiet-library`

Where can readers settle for a long stay without sitting beside the entrance?
This toolkit compares two neighbourhood libraries. It uses the number of room
connections from the entrance to screen for potential conflicts between
arriving visitors and quiet reading.

## Try the two designs

Place this folder directly under `toolkits/` in the course repository.
With the course dependencies installed, run `npm run dev` from the repository
root. Select this toolkit and open either example in `designs/`.
Use room 1 as the entrance for each run. Start with an unchanged design.

1. In Analyse, choose **Entrance depth** and select room 1. Breadth-first
   search assigns zero to the start and adds one per link in either direction.
   Read the depth badges and colour gradient within each design. The text
   lists all rooms tied for maximum depth and counts unreachable rooms.
   Unreachable rooms have no depth value.
2. In Analyse, choose **Quiet rooms at entry** and select room 1. Each
   highlighted room has the reading-room function, high quiet need and
   depth 1. The panel lists the IDs and names and gives a count.
3. In Transform, choose **Quick browsing**. Set Entrance ID to 1 and preview.
   Each match gains the name prefix “Quick browse - ”. Noise and quiet need
   become medium. Seating is capped at four. Apply the preview and repeat
   step 2 to check the result. The function, shelves, room geometry and
   connections stay unchanged.

## Results to check by hand

| Original design | Maximum depth from room 1 | Quiet rooms at entry | Quick browsing |
| --- | --- | --- | --- |
| A · 8 rooms, 7 links | 3 · #7 Garden reading room and #8 Silent study | None | No changes |
| B · 12 rooms, 12 links | 5 · #12 Silent carrels | #8 Periodicals room | #8 changes from 12 seats to 4 |

In A, the path 1 → 4 → 6 → 7 has three links. Room 8 has the same depth.
In B, the direct link 1 → 8 also leads visitors through the periodicals room
to reader services in room 9. Reassigning room 8 costs eight seats. Both
designs have zero unreachable rooms. After applying the change, the quiet
room check returns zero matches and a second preview proposes no changes.

Depth treats every link equally. It does not measure walking distance or
sound transmission. The four-seat limit is a design choice. Changing the
intended use of room 8 does not establish that the room became quieter.

## Data and files

- `toolkit.ts` registers the five node attributes and sets Design A as the default.
- `functions/` defines colours for Entrance, Café, Stacks, Staff, Group study and Reading room.
- `designs/` contains `u449-yg-design-a.json` and `u449-yg-design-b.json`.
- `algorithms/` contains the two analyses and one transformation.
- `lib/depth.ts` supplies the shared breadth-first search.
- `tests/` contains the test suite and its Vitest configuration.

| Node attribute | Values | Meaning |
| --- | --- | --- |
| room_name | Text | Room label shown in the results |
| quiet_need | low, medium, high | Need for quiet during the activity |
| noise | quiet, medium, loud | Expected noise from the activity |
| seats | Non-negative number | Seating capacity |
| shelves | Non-negative number | Shelf count |

Links use the standard source and target room IDs. No additional edge fields are required.

## Verification

Run both commands from the course repository root after installing its dependencies.

```sh
npm run check:toolkit -- -t u449-yg-quiet-library
npx vitest run --config toolkits/u449-yg-quiet-library/tests/vitest.config.mjs
```

The first command checks the toolkit in Spatial Graph Lab. The second runs
the three algorithm modules against copies of both examples. It checks
room depths, ties, reverse traversal, disconnected rooms, matches, preview
operations, the seat cap and repeat runs. The test applies preview operations
to a copy in memory, leaving both submitted designs unchanged.

