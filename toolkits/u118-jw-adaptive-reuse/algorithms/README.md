# Algorithms

## 01 Spatial depth (BFS)

Which rooms are farthest from the selected start? Count changes of room, with Open and Access each worth one step. This is graph distance, independent of metres.

1. Assign zero to the selected room and put it in a queue.
2. Take the first unprocessed room.
3. Assign its depth plus one to each unseen neighbour and queue that neighbour.
4. Repeat until no rooms remain in the queue.
5. Return the maximum depth, all tied room IDs and Function names, and the unreachable count.

The app maps numerical depths to a colour gradient. Omitted rooms have no value. Both directions count. The algorithm reads graph relationships, including any unresolved ones. The subsequent reuse check requires direct connections.

## 02 Reuse potential

How much work area could be released? Which rooms can accommodate both residential uses? No selection is needed.

1. For each surveyed office, studio or meeting room, subtract its retained area from nominal area. Report the non-negative results in m² per room and sum them. Missing inputs leave a room unscored. This sum describes area, not feasibility.
2. Require one entrance, connected rooms, direct edges, unshifted walls, a kitchen and a bathroom. Stop on an existing residential use or an impossible retention target.
3. Consider workrooms with an exposed facade. Sort by lower use rate, then greater entrance depth, then lower ID.
4. Try L1, L2 and L3 in order. Highlight the first matching option. Explain when none matches.

## 03 Adaptive transformation

Which of three tested operations provides two rooms with the least change? Run the same selection rule as 02, then preview the operations. The order expresses a design preference. It does not optimise cost or carbon.

- **L1 — Reuse.** Choose two end rooms of at least 18 m² each with zero required retention and use rates at or below 30%. Assign the first to sleeping and the second to living. Update Proposed use, keeping the surveyed Function and all doors. The 30% threshold is a study assumption.
- **L2 — Insert.** Find a four-cell exterior strip one cell wide in a workroom with at least 36 m² to spare. Keep the existing doors on the work side. Split the strip into two 18 m² rooms and connect work to living, then living to sleeping.
- **L3 — Mezzanine.** Require permission to study a mezzanine, two cells of height, a width of at least three cells and 9 m² of releasable floor. Keep all existing connections in the retained core. Partition the remaining volume into open work zones, two stacked stair zones and two upper rooms. An Access edge connects the stair to the landing.
- **No option.** Return zero operations. The user can change inputs and rerun. A repeated run on a completed proposal adds nothing.

## Limits

The insert templates test a straight four-cell side in both orientations. They leave the host's exterior volume intact. The stair and timber platform are spatial reservations. The model does not size structural members, verify daylight, private access, fire safety or constructability.
