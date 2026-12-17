# Designing for Change

**Exploring Spatial Resilience and Adaptability in Museum Layouts**

Final Skills Assignment · `u039-ak-museum`

How can museum layouts accommodate diverse exhibition configurations while maintaining accessibility during partial closures?

Compare Design A (interconnected galleries) and Design B (two-storey atrium) under the same walking, closure and exhibition rules. The measures describe the layout. They do not predict visitor behaviour or travel time.

## Open an existing museum

1. Run `npm run dev` and open http://localhost:5173/?toolkit=u039-ak-museum.
2. Open your museum project. In **Attributes**, choose **Add toolkit attributes** if Sealable is missing under Edges. This merges missing definitions and keeps existing values. Avoid **Reset to toolkit attributes**. Repeat for separate projects. Scenarios in one project share the definitions.
3. Select each relationship in Properties. Leave **Walkable** on for passages and stairs. Turn it off for geometry-only atrium openings. Leave **Sealable** on if the connection can be temporarily closed. Turn it off for an opening that would require construction to close. A passage can be walkable and unsealable.
4. Select the entrance for **Analyse → Node → 01 Spatial Depth**. The other seven analyses are under **Analyse → Network**. Use the same entrance and assumptions for each comparison.

Both edge fields default to true. Each resolved direct or routed Access or Open edge is one two-way step unless Walkable is explicitly false. Unresolved edges are excluded. Distance counts edges, regardless of corridor length. Sealable affects only partitions. All changes to access are simulated in memory. Geometry and stored edges stay intact.

The toolkit recognises Gallery (`gallery`) and Entrance (`entrance`) by ID. Atrium (`atrium`), Staircase (`landing`) and Corridor (`corridor`) are common spaces. The entrance also acts as common space. The original colours, IDs and `visibleSpaces` field remain. No analysis reads visibility. There is no default design or transformation.

## Circulation

**01 Spatial Depth** uses breadth-first search (BFS) from the selected room. Depth starts at zero. The graph shows minimum steps and the panel identifies deepest rooms and counts unreachable rooms. An unreachable room has no depth.

**02-A1 Valid Sequences** counts distinct gallery orders starting and ending at the same entrance. Each gallery is visited exactly once. Common rooms, including the entrance, can be revisited after a new gallery. Depth-first search keeps one simple common-space path per next gallery because a gallery resets the common-room record. Backtracking explores every order, counting reversals separately. The panel gives a representative route, feasibility and 100 × count / G!, where G is the gallery count. Positive ratios below 0.01% display as `<0.01%`. An incomplete search with a found route proves possibility but leaves count and ratio unavailable.

**02-A2 Circulation Effort** minimises steps to visit every gallery at least once and return home, then minimises gallery revisits. The panel gives steps, steps per gallery and revisits. Each gallery shows its number of visits.

**02-A3 Minimum Gallery Revisits** minimises gallery revisits first, then steps. Every arrival after the first in a gallery counts once. Common rooms never add revisits. Each gallery shows visits minus one. The panel gives revisits, required steps and extra steps compared with A2. Additional movement is 100 × (required steps − A2 steps) / A2 steps, unavailable for a zero denominator or unavailable comparison.

Both searches use Dijkstra's algorithm on (current room, visited gallery set). A priority queue compares the two costs in order. Equal costs use discovery order from edges sorted by ID. Only a completed optimum is displayed. Highlighted edges show the route footprint, while the ordered room IDs show repetitions and direction. In a four-gallery chain from the entrance, the return trip requires eight steps and three gallery revisits. Closing the loop back to the entrance gives five steps and zero revisits.

## Spatial resilience

For each closure size from 1 to G − 1, test every gallery subset of that size. Leave common spaces open. BFS from the entrance skips the closed rooms and all their connections. The baseline uses the same graph with no closures. The graph and panel focus on single closures. For each gallery the plotted value measures the consequence of closing it. Baseline unreachable galleries are reported separately. At least two galleries are required.

**02-B1 Closure Impact** counts previously reachable galleries that stay open but lose access. The large number is the percentage of single closures causing any isolation. The panel adds maximum, mean, a worst single closure and the smallest simultaneous closure size causing isolation at any size. Each detailed row gives the number of combinations, maximum, mean, affected count and percentage, and one worst closure set.

**02-B2 Detour Impact** sums the increases in shortest distance over open galleries reachable before and after closure. The large number is the maximum single-closure total. The panel includes the mean, one worst closure, the number of scenarios with isolation and the number without a comparison. Zero means measured access without added steps. A scenario with no comparable gallery has no plotted value and is excluded from the mean and maximum. Each detailed row gives these statistics for its closure size. No distance penalty is assigned to isolated rooms. For ties both analyses retain the first mask in ascending order over sorted gallery IDs.

## Spatial adaptability

Fix the lowest gallery ID in A, and enumerate every nonempty B among the remaining galleries. Both groups must be internally connected by walkable gallery-to-gallery edges alone. Each needs at least one gallery reachable from the entrance through common spaces alone before entering the group. Together these tests guarantee independent access to every gallery after separation. Every crossing walkable gallery edge must be sealable and counts as one closure. Shared-space edges never count. A routed edge directly joining two gallery nodes still counts as one graph edge.

**02-C1 Partition Diversity** reports the valid count, 100 × count / (2^(G−1) − 1), and counts by smaller + larger exhibition size. With one gallery the count is zero and the ratio is unavailable. The example minimises size imbalance, then closures.

**02-C2 Partition Effort** reports mean closures across the same valid partitions, minimum, maximum and frequency by closure count, including zero when applicable. The example minimises closures, then size imbalance. Its crossing edges are highlighted. Remaining ties in both analyses use the sorted IDs of A in lexicographic order. If no split works, C1 shows zero, C2 shows N/A and neither colours an example.

## Reading and exporting results

The app colours numeric values from light yellow to dark purple using each result's range. Equal values receive the midpoint. Compare numbers across designs because the scale adjusts automatically. Exhibition A and B use the app's categorical blue and orange. The Student API cannot specify green and blue, fixed scale endpoints, custom charts or an interactive split selector. Common rooms have no exhibition value. The app controls rendering of missing values. Large numbers are rounded to at most two decimals here. The result card accepts 300 characters, so long lists and routes may be shortened.

For full closure rows, complete optimal routes and partition distributions, choose **Project → Export project**. The app calculates which edges are unresolved at runtime. Check those edge IDs in the selected scenario first. From the repository root in PowerShell, using Node 26, replace the example path with your exported file.

```powershell
Get-Content -Raw -Encoding utf8 'C:\path\museum.project.json' | node toolkits/u039-ak-museum/report.mjs 1 none
```

The first argument is the scenario's one-based position in the export. Use 1 for a single design. Replace `none` with the comma-separated unresolved edge IDs, for example `7,12`, when necessary. The script prints JSON to the terminal without editing the input. It treats all remaining edges as resolved and assumes the toolkit defaults for missing fields. Check these assumptions before comparing with the app. See `closures.details` for rows by size. The optional callback in `partitions(model, callback)` receives every valid split with gallery and edge IDs.

## Limits and verification

Network analyses require exactly one entrance, at least one gallery and at most 20 rooms. Disconnected galleries make full tours impossible. A1 reports zero when disconnection proves impossibility. A2 and A3 report no feasible tour. B1 and B2 compare only baseline-accessible galleries. C1 and C2 still require both groups to be accessible.

Let V be rooms, E resolved walkable edges, G galleries and S = V × 2^G. The following are worst-case time bounds before search limits.

| Analysis | Time and safeguards |
|---|---|
| 01 | O(V + E) |
| A1 | O((G + 1)(V + E) + G! × (V + G)) with a 500,000-call limit |
| A2 and A3 | O((V + E) × 2^G × log S) per search. Each search stops before 200,000 candidate movements. A3 also runs A2 for comparison. |
| B1 and B2 | O(2^G × (V + E)) each, with 2^G − 2 scenarios |
| C1 and C2 | O(2^(G−1) × (V + E)) each, with 2^(G−1) − 1 candidates |

A search limit means incomplete, never an exact partial count or optimum. The closure and partition analyses finish every combination within the room limit. Both store summaries instead of all scenarios. Dense designs near the limit may briefly pause the browser.

Run the checks from the repository root.

```powershell
node toolkits/u039-ak-museum/tests/change.mjs
node toolkits/u039-ak-museum/tests/circulation.mjs
node toolkits/u039-ak-museum/tests/walkable.mjs
npm run check:toolkit -- -t u039-ak-museum
npm run typecheck
```
