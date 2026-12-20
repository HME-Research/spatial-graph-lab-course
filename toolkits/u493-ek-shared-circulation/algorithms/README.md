# Algorithms

## BFS Spatial Depth

`bfs-spatial-depth.ts` uses the selected room as the start. Breadth-first search assigns depth 0 to the start and adds one for each successive link. Access and open links work in either direction. The output gives the greatest depth, all rooms at that depth and the number of unreachable rooms.

Depth counts connections and ignores walking distance. Both analyses include unresolved links. All links in the supplied layouts resolve directly.

## Privacy Analysis

`privacy-analysis.ts` finds the single entrance and uses the room settings to check independent access. It first identifies rooms that the entrance cannot reach. For each reachable target requiring independent access, it repeats the search with all other private rooms blocked. A target that loses access counts as one conflict.

A separate pass removes one private room at a time from the original graph to identify unavoidable passages. In Design B, blocking either Bedroom 16 or Bedroom 18 leaves a route to Bedroom 17. Blocking both cuts it off. The report therefore counts Bedroom 17 as one conflict even though neither adjacent bedroom is individually essential.

## Partial Circulation Insertion

`partial-circulation-insertion.ts` works on a connected, single-storey layout with one entrance, direct links and no boundary shifts. It requires privacy and independent access settings and a positive minimum area for each room.

1. Test doors between affected rooms and adjacent shared spaces.
2. If conflicts remain, test straight or L-shaped halls using strips one grid cell wide from one or two rooms. Each cell measures 3 × 3 m.
3. Reject changes that break an existing connection or violate a minimum area. Each new hall must enable independent access to at least one affected room.
4. Rank improvements by fewest remaining conflicts, then smallest hall area, then fewest new links.
5. Preview the best candidate found. If no candidate reduces conflicts, the plan stays unchanged.

The search checks up to 2,400 candidates. It accepts at most 100 rooms and 300 links. The model assumes residents can walk through any shared room on a connected route, including Storage 13 in Design B.
