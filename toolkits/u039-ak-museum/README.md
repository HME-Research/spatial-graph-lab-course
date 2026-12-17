# Designing for Change

**Exploring Spatial Resilience and Adaptability in Museum Layouts**

Final Skills Assignment · `u039-ak-museum`

How can museum layouts accommodate diverse exhibition configurations while maintaining accessibility during partial closures?

Compare Design A (interconnected galleries) and Design B (two-storey atrium) under the same walking, closure and exhibition rules. The measures describe the layout. They do not predict visitor behaviour or travel time.

## Open an existing museum

1. Run `npm run dev` and open http://localhost:5173/?toolkit=u039-ak-museum.
2. Open your museum project. In **Attributes**, choose **Add toolkit attributes** if Connectable is missing under Nodes or Walkable or Sealable is missing under Edges. This merges missing definitions and keeps existing values. Avoid **Reset to toolkit attributes**. Repeat for separate projects. Scenarios in one project share the definitions.
3. Select each relationship in Properties. Leave **Walkable** on for passages and stairs. Turn it off for geometry-only atrium openings. Leave **Sealable** on if the connection can be temporarily closed. Turn it off for an opening that would require construction to close. A passage can be walkable and unsealable.
4. Select the entrance for **Analyse → Node → 01 Spatial Depth**. The twelve network analyses are under **Analyse → Network**. **Analyse → Queries → Partition Viewer** shows an individual pattern. Use the same entrance and assumptions for each comparison.

Both edge fields default to true. Each resolved direct or routed Access or Open edge is one two-way step unless Walkable is explicitly false. Unresolved edges are excluded. Distance counts edges, regardless of corridor length. Sealable affects exhibition partitions and measures derived from them. Analyses simulate changes in memory. Only applying the new transformation adds a stored edge.

The toolkit recognises Gallery (`gallery`) and Entrance (`entrance`) by ID. Atrium (`atrium`), Staircase (`landing`) and Corridor (`corridor`) are common spaces. The entrance also acts as common space. The original colours, IDs and `visibleSpaces` field remain. No analysis reads visibility. There is no default design.

## One Door, Maximum Impact

How much can one new door improve accessibility? Run these tools in the app for each scenario. They include all rooms and use the same BFS and Walkable rules as Spatial Depth.

1. **Analyse → Network → 02-A — Spatial Efficiency** gives the mean and maximum shortest distance across reachable unordered room pairs. Each pair counts once. Record reachable and unreachable counts too.
2. **Analyse → Network → 02-B — Missing Link Potential** tests each pair of Connectable rooms sharing a wall without an existing relationship. Connectable defaults to true. Turn it off to exclude a room from new doors without changing existing routes. Floor-only contact is excluded. The highlighted pair gives the smallest new mean. Gain is the original value minus the new value. Long tie lists show a count and examples.
3. **Transform → 03 — Add Optimal Connection** previews one Access edge only when the mean falls. Equal means favour a smaller new maximum, then lower numeric room IDs. Apply it in a comparison scenario and rerun 02-A. Keep the original scenario for comparison.

A shortest route either keeps its old path or crosses the proposed door once in either direction. The calculation takes the shortest of those three possibilities. Joining disconnected groups changes which pairs enter the mean. Without a reachable baseline pair, the gain is undefined and no door is added. Check the proposed opening in plan for construction feasibility.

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

The app colours numeric values from light yellow to dark purple using each result's range. Equal values receive the midpoint. Compare numbers across designs because the scale adjusts automatically. Exhibition A and B use the app's categorical blue and orange. The Student API cannot specify green and blue, fixed scale endpoints, custom charts or a custom dropdown. Use the numeric query described below. Common rooms have no exhibition value. The app controls rendering of missing values. Large numbers are rounded to at most two decimals here. The result card accepts 300 characters, so long lists and routes may be shortened.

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

A search limit means incomplete, never an exact partial count or optimum. B1, B2, C1 and C2 finish every combination within the room limit. C3, C4 and D1 have additional limits below. Both store summaries instead of all scenarios. Dense designs near the limit may briefly pause the browser.

Run the checks from the repository root.

```powershell
node toolkits/u039-ak-museum/tests/change.mjs
node toolkits/u039-ak-museum/tests/exhibitions.mjs
node toolkits/u039-ak-museum/tests/circulation.mjs
node toolkits/u039-ak-museum/tests/walkable.mjs
# Use Vite to resolve the app imports in the connectivity tests.
node --input-type=module -e "import {createServer} from 'vite'; const s=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}}); try {await s.ssrLoadModule('/toolkits/u039-ak-museum/tests/connectivity.mjs');} finally {await s.close()}"
npm run check:toolkit -- -t u039-ak-museum
npm run typecheck
```


## Comparing simultaneous exhibitions

**02-C3 Multi-Exhibition Potential** counts all valid patterns for two, three and four exhibitions. The large result is their combined count. The smaller results give counts, diversity percentages and the largest feasible count **tested**. Four is the search boundary. A layout with four independently accessible gallery pairs and no links between pairs can support four exhibitions with zero closures even when two or three are impossible.

For each K, the denominator is the Stirling number S(G,K). Starting with S(0,0) = 1, the recurrence is S(n,k) = k × S(n−1,k) + S(n−1,k−1). Impossible group counts have denominator zero and no percentage. The recurrence gives exact integers throughout the supported range. The report includes sizes as sorted group lengths, closure frequencies and minimum, mean and maximum closures.

The same entry and gallery-only connectivity checks as C1 apply. Each gallery belongs to exactly one nonempty group. Each group must be reachable from the entrance via shared spaces to its first gallery, then internally via gallery edges. This proves independent access with every crossing edge closed. A non-sealable crossing invalidates the split. No common-space link is counted as a closure. Components bound the possible groups and the entry count bounds K. Each next group includes the smallest unused gallery ID, so relabelling groups never creates another pattern. Previously checked subsets reuse their validity.

The displayed example uses the largest feasible tested K, then the smallest sum of squared group sizes, then fewest closures and finally lexicographically ordered gallery IDs. Common spaces stay unassigned. Highlighted edges must close.

### Inspect each pattern in the app

1. Run C3 to find the valid count for each K.
2. Open **Analyse → Queries → Partition Viewer**. Enter the exhibition count (2, 3 or 4) and pattern number starting at 1, then click **Run**.
3. For 13 two-exhibition patterns, keep the first number at 2 and run the query for 1 through 13. Indexing restarts for each K. The order uses the balance, closure and ID rules above. Changes to the design can change the numbering.
4. The panel shows the index, sizes, gallery groups and closures. Match the categorical colours to Exhibition A–D and the highlighted edges to closures. Long lists may end with an ellipsis. The full IDs are in the report.

The Student API has numeric inputs and one result per run. It has no custom previous/next buttons, dropdowns, edge colour scales or structured file downloads. Use the standalone report below for these comparisons.

### 02-C4 Exhibition Transition Cost

A pattern is identified by K and its one-based index. For example, 2#3 means the third two-exhibition pattern. Moving from P to Q reopens the edges closed only in P and closes those closed only in Q. Count each change once. For M configurations there are M(M−1)/2 unordered pairs. Fewer than two configurations give N/A.

The primary result is mean operations. The panel also gives the pair count, range and proportion costing at most two operations. For a minimum-cost example, gallery colours show the destination and highlighted links include both kinds of changes. Read **Open** and **Close** in the text to distinguish them. In JSON, `transitions.within` separates K = 2, 3, 4. `mixed` covers different counts and `all` covers every pair. Each complete distribution includes the histogram, cumulative counts and percentages at one, two and three operations, and minimum/maximum examples with edge IDs.

For an edge closed in f patterns, f × (M−f) pairs change its state. Summing over edges gives the exact total cost without enumerating pairs. Mixed totals subtract within-count totals. This measures connection operations only. It excludes artwork relocation, construction time, staffing, visitor capacity and financial cost. Intermediate states need not be valid configurations.

### 02-D1 Connection Criticality

Each resolved walkable edge is removed separately from a fresh copy of the original physical graph. The JSON baseline is shared by all rows under `criticality.edges`. Each row identifies the edge and rooms, modified counts for each K and their sum, and signed changes (modified minus original). Positive changes are possible when removing a non-sealable connection. The large number is the greatest loss, bounded below by zero. Ties use the lowest edge ID. The graph highlights a losing edge only when a loss exists. The panel also counts improving and reducing removals.

`immediatelyLost` lists galleries disconnected by removal alone. For later single-gallery closures the new baseline excludes already disconnected galleries, so immediate loss is always reported separately. Compare frequency in percentage points, mean and maximum new isolation. A one-gallery museum has no eligible single closure. Tour status distinguishes complete, impossible and incomplete. A missing step difference means at least one exact tour length is unavailable. No penalty or combined score is applied.

## Generate JSON, an interactive gallery and PowerPoint SVG sheets

Use **Project → Export project**. In PowerShell at the repository root, change the file path, scenario number and unresolved edge list. The utility reads the export and prints output. Store the generated reports outside the repository. Use fresh filenames to keep previous exports.

```powershell
$project = 'C:\path\museum.project.json'
$scenario = 1
$unresolved = 'none'
$report = 'toolkits/u039-ak-museum/report.mjs'
$out = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'MuseumReports'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$inputText = Get-Content -Raw -Encoding utf8 -LiteralPath $project
$inputText | node $report $scenario $unresolved json | Set-Content -Encoding utf8 "$out\museum.json"
$inputText | node $report $scenario $unresolved html | Set-Content -Encoding utf8 "$out\museum.html"
$inputText | node $report $scenario $unresolved svg 1 2 | Set-Content -Encoding utf8 "$out\two-exhibitions.svg"
Invoke-Item "$out\museum.html"
```

If edges 7 and 12 are unresolved, use `$unresolved = '7,12'`. Missing edge attributes use toolkit defaults. Check changed project defaults before comparing. Each SVG page holds up to 15 patterns. The last two arguments select page and exhibition count. Use `svg 2 all` for page two across all counts. In PowerPoint choose **Insert → Pictures** and select the SVG. The offline HTML includes previous/next controls, clickable thumbnails, size and K filters, closure sorting, and printing of the current six-pattern page.

The diagrams are graphs of resolved walkable connections. Non-walkable and unresolved links are omitted. Red dashed links require closure. Grey rooms are shared. Diagrams use room centres projected by base level when available, otherwise a circular layout in ID order. Lines show adjacency, not actual corridor traces. Dense layouts can have overlapping labels. The utility does not create room geometry or edit the exported project.

## Extended analysis limits

- C3 tests at most 300,000 candidate groups per K. Each candidate costs up to O(V + E) plus sorting retained patterns. Worst-case unrestricted work grows with the Stirling numbers and partial assignments. The cache covers at most 2^G gallery subsets. Incomplete rows have null counts and the combined total is unavailable. The viewer computes just its requested K.
- At most 20,000 assignments per K are retained. When `complete` is true and `truncated` is true, the full statistics are exact but the exported assignments are a sorted sample of the first retained results. No global index is claimed for a sample. The viewer requires a complete ordered list.
- C4 accumulates edge frequencies in O(M × E) worst case. It evaluates at most 500,000 unordered pairs per category for distributions, O(M² × E) worst case. Above that threshold or with truncated assignments, the exact aggregate mean and pair count remain available for completed searches. Missing distributions are flagged. An incomplete partition search prevents an exact combined mean.
- D1 repeats the counts, single closures and shortest-tour search for the baseline and each of E edges. Its worst-case time is O((E + 1) × (partition search + G × (V + E) + tour search)). The app shares 1,800,000 candidate trials and 2,000,000 tour moves across those evaluations, in addition to individual limits. JSON reuses its already computed baseline. Check `complete` for adaptability and `tourIncomplete` separately. Missing counts or tour lengths are never used to rank partial results.
- Example Node 26 timings on this computer for a nine-gallery grid with two adjacent perimeter entries were about 9 ms for C3, 4 ms for C4 after enumeration and 48 ms for D1. With nine entries, 751 patterns and 281,625 pairs, the corresponding times were about 36, 347 and 111 ms. A fully connected 20-room stress test reached the limits in roughly four seconds for C3 and two to three seconds for D1. Browser timings vary. These are test layouts, not measurements from saved projects.
