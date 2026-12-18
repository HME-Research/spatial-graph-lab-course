# One Door, Multiple Possibilities

How can minimal changes to spatial connectivity improve circulation and exhibition flexibility in museums while preserving exhibition space?

## Compare layouts

1. Run `npm run dev` and open http://localhost:5173/?toolkit=u039-ak-museum. Open your saved project. For an older project, use **Attributes → Add toolkit attributes** to add missing fields without resetting existing values.
2. Keep Walkable on for passages and stairs. Turn it off for geometry-only openings. Turn Sealable off where a passage cannot be temporarily closed. Turn Connectable off on either room to exclude a proposed door. These three fields default to true. The original Staircase ID is `landing`. The visibility field remains available but does not influence walking.
3. Record circulation and adaptability before applying changes. Preview the transformation in a duplicate scenario, inspect the walls in plan, apply and repeat both analyses. Compare the same minimum area across scenarios, the viewer and the transformation. Each input defaults independently to 0 m².
4. Report added doors alongside any reduction in repeated traversals or increase in exhibition options. The graph models spatial access. It cannot predict visitor behaviour.

## 01 Spatial Depth

Select a room under **Analyse → Node**. Breadth-first search counts one step for each resolved direct or routed, walkable Access or Open edge in either direction. The start is depth zero. Unreachable rooms have no depth.

## 02-A Circulation

The architectural objective is to minimise retracing while visiting every gallery and returning to the entrance. A longer loop can therefore beat a shorter out-and-back walk. Every resolved, walkable connection costs one step in either direction, including connections through common spaces. A routed connection counts once per crossing regardless of its physical length.

Choose **Analyse → Queries → 02-A Circulation**. **1 Complete Circulation Network** (default) highlights all selected connections. **2 Repeated Connections** highlights only the doubled connections. Colours show total visits to each gallery. Both modes report the same scores. The panel lists repeated room pairs with their traversal counts, switching to shorter edge IDs when necessary. The app limits text to 300 characters.

### Calculation steps

1. Check for one entrance, at least one gallery and at most 20 rooms. Sort physical connections by numeric ID. Exclude unresolved links and those explicitly marked non-walkable.
2. Check reachability from the entrance using BFS. Stop if any gallery is unreachable. Ignore rooms outside the entrance component. Call its room and connection counts V and E.
3. Build a tree by adding edges in ID order. Each edge whose endpoints are already joined in the tree forms an independent cycle with the unique tree path. There are C = E − V + 1 such cycles.
4. Include or exclude each cycle, giving 2^C patterns including the empty pattern. Combine included cycles by XOR. An edge appearing an odd number of times is used once. Even occurrences cancel.
5. Include the entrance, all galleries and every room on a single-use edge. Enumerate every subset of the remaining common spaces, including none.
6. Count the connected components K, counting each isolated selected room separately. Adding one optional room to the fixed set adds one component.
7. If K = 1, evaluate the single-use network directly. Otherwise enumerate combinations of exactly K − 1 unused physical connections between selected rooms. Count each chosen connection twice. Skip sets that cannot beat the incumbent on repeats or, for equal repeats, steps. Keep equal scores eligible for the gallery-revisit comparison.
8. Check that all required rooms are present, every selected room is reachable from the entrance and each selected room has a positive even traversal degree. Degree counts a doubled connection twice at each endpoint.
9. Compare valid networks in strict order. First minimise **Repeated Connections** (number of doubled edges), then **Tour Steps** (single edges + 2 × doubled edges), then **Gallery Revisits** (sum of gallery visits minus one per gallery). Gallery visits equal traversal degree divided by two. Common-space visits carry no gallery penalty.
10. Keep the first exact tie. The search includes each cycle before excluding it, considers optional subsets in increasing numeric mask order over sorted room IDs, and chooses doubled edges in ascending ID order. Retain the winning edge counts and gallery visit counts.

### Why the calculation works

Every closed walk has even traversal degree at every used room. Conversely, a connected network of positive even degrees admits a closed walk using every selected traversal. The entrance can be its start and finish. No sequential walking route is reconstructed or displayed.

An optimal network needs at most two traversals per physical edge. Removing two copies from any edge used three or more times keeps it connected and preserves parity while reducing repeats. Single-use edges must therefore form an even-degree subgraph, represented by a cycle combination. Each doubled connection preserves parity and joins at most two components. Joining K components needs at least K − 1 connections. Any surplus doubled connection can be removed if the components remain connected, improving the primary objective.

### Limits and comparison with transformations

The search allows 1,000,000 work units. Each cycle pattern, optional subset and recursive doubled-edge selection call costs one unit. If the patterns alone exceed this budget, the search stops immediately. A limit reached later also returns **Search incomplete**, without publishing a provisional score or highlights. The number of cycle combinations, optional subsets and possible doubled-edge sets can grow exponentially even within 20 rooms.

**03-A and 03-B still measure repeats on their selected shortest tours.** Their previews can differ from 02-A for the same design. For a consistent before/after comparison, run 02-A independently in both scenarios. The existing transformation and report calculations are unchanged.

## 02-B Exhibition Adaptability

Choose **Analyse → Queries** and enter the minimum area of each exhibition. Zero disables the area filter. For two, three and four exhibitions, the analysis counts distinct ways to assign every gallery once. Swapping group labels gives the same pattern. The total sums all three counts. The maximum is the largest feasible count tested, or none if no pattern works.

Each group must be connected internally by gallery-only links and have an entry from the entrance through common spaces alone. Each crossing gallery link must be sealable. Shared spaces stay open. The example colours show a pattern at the largest feasible count.

## Partition Viewer

Under **Analyse → Queries**, select 2, 3 or 4 exhibitions, a pattern number starting at 1 and the same minimum area. The panel lists each group's room IDs and the links to close. Colours identify exhibitions and highlights show closures. Numbering restarts for each count and can change with the threshold. Long text may be shortened to fit the 300-character display.

## 03-A Connection Optimisation

Under **Transform**, choose a priority and a maximum of one, two or three new doors. The default is Circulation with one door. Candidates are unlinked Connectable rooms sharing a wall on overlapping storeys. Stacked-only contact, duplicate relationships and connections rejected by the app are excluded. The search simulates each distinct set of doors using the project's Walkable and Sealable defaults. Applying the preview creates Access edges together.

| Priority | Improvement required | Tie-breaks in order |
|---|---|---|
| Circulation | Fewer repeats on the selected shortest tour | Fewer tour steps, then fewer doors |
| Adaptability | Higher capacity, or the same capacity with more configurations | More configurations, fewer revisits, fewer doors |
| Minimum Intervention | Fewer repeats and improved adaptability | Fewest doors first, then fewer repeats, fewer steps and greater adaptability |

Remaining ties use ascending numeric room pairs. Minimum Intervention completes the smallest qualifying set size before stopping. A tour with zero repeats cannot improve on repeats. Adaptability keeps its independent minimum-gallery-revisit tie-break. No improvement or an incomplete search returns no operations.

## Measuring exhibition space

The app supplies `actual-area` in m² for each room after applied boundary shifts. Only Exhibition Adaptability displays the following measurements.

- **Gallery** sums gallery room plans. Each exhibition sums its own assigned galleries.
- **All rooms** sums every modelled room plan once, including rooms on different levels. A tall room contributes once. Generated connectors and unmodelled space are outside this sum. The API does not supply verified gross building floor area.
- **Gallery share** is 100 × gallery area / all-room area. Missing measurements show N/A. A positive minimum requires reliable areas for every gallery.

The viewer and transformation still apply the minimum-area filter. Recheck areas in Exhibition Adaptability after applying changes. The optimiser does not trade wall area against connectivity.

### Exhibition Wall Area Lost (m²)

After 03-A Connection Optimisation selects a proposal, the preview lists each new door by room IDs and sums the estimated loss of gallery-facing display surface. The estimate has no effect on door selection or tie-breaking.

Each standard interior doorway measures 1.00 m × 2.20 m. Count 2.20 m² for each endpoint whose Function is Gallery. Two galleries lose 4.40 m² between them, a gallery and a common space lose 2.20 m², and two common spaces lose 0.00 m².

This assumes solid, usable wall on each gallery side before the opening. Existing glazing or open sides can reduce the actual loss. The estimate excludes frames, door swings and display clearances. It covers only new direct interior doors and cannot establish the building's total net exhibition wall area. The Student API does not expose opening dimensions, so recheck the constants if the app's standard door geometry changes.

## 03-B Strategic Extension

Choose **Transform → 03-B Strategic Extension** to compare locations for one new rectangular Gallery. Start from a duplicate scenario with at most 19 rooms. Use the same minimum area as in 02-B. Check the proposed coordinates and doors, then **Apply** to add the room and doors together. **Discard** leaves the original unchanged. Inspect the plan and rerun 02-A and 02-B after applying.

| Input | Default | Meaning |
|---|---|---|
| Priority | Adaptability | Choose Adaptability or Circulation |
| Gallery width and depth | 3 × 2 | Whole grid cells, 1–32 along each axis. A cell is 3 × 3 m |
| Allow rotation | Yes | Also test the swapped dimensions |
| Maximum new doors | 2 | Test one through the chosen maximum of 1, 2 or 3 |
| Minimum area per exhibition | 0 m² | Every exhibition must meet this threshold before and after extension |

### How the search works

1. Slide the footprint along every side of each eligible room occupying level zero, including partial wall contacts and internal courtyard gaps. The lower corner is [x, y, 0] and the height is one storey. Remove duplicate footprints, overlaps and placements beyond the grid bounds. Upper rooms are unchanged.
2. Reserve the entire band of possible straight ground-floor corridor lanes between the facing sides of routed rooms, including non-walkable routes. The API does not identify the occupied lane. This conservative check can exclude otherwise free sites. Unknown route status or unresolvable corridor geometry stops the search.
3. Keep placements with at least one Connectable neighbour sharing a horizontal wall. Corners and floor contact do not qualify. Test each combination of distinct neighbours up to the door limit. Every proposed door is a direct Access edge. New doors must default to walkable and inherit the project's Sealable setting. Existing room permissions and resolved walking links are preserved.
4. Run the shortest complete tour and the two-, three- and four-exhibition calculations on temporary graphs. The new gallery is a required destination. The minimum-area filter includes its footprint. Graphs with identical sorted door endpoints share one calculation because rotation preserves area and the existing walking graph stays fixed.
5. Compare each candidate with the original. A **Circulation** proposal must strictly reduce repeated traversals. An **Adaptability** proposal must strictly increase maximum feasible simultaneous exhibitions in the tested range. More patterns at unchanged capacity do not qualify. If four exhibitions already work, this priority cannot improve capacity.

| Priority | Ranking, in order |
|---|---|
| Circulation | Fewest repeated traversals, fewest steps, fewest gallery revisits, fewest new doors, most configurations |
| Adaptability | Highest feasible exhibition count, most configurations, fewest repeated traversals, fewest steps, fewest new doors |

Remaining ties favour the lowest x, then y, then width, then the first ascending list of room IDs. There are no weights. Configuration counts compare different numbers of galleries. Compare equal-area extensions as well to study the effect of location.

### Reading the preview

The summary gives position, size, connected room IDs, door count and changes in both analyses. Feasible placements count distinct rectangles with eligible contact. Evaluated candidates count placement and door-set combinations, including cache hits. Subtract reused evaluations to find the number of distinct candidate graphs scored.

The extension adds 9 × width × depth m² to both gallery and total modelled area. The gallery ratio uses the updated totals. The preview assumes existing built areas and boundary adjustments remain unchanged. The site test uses nominal room boxes. It does not check site ownership, structural support, setback rules or construction feasibility.

Each new door occupies 1.00 × 2.20 m of wall. **Existing exhibition wall lost** counts 2.20 m² per existing gallery endpoint. **Total gallery-facing door openings** adds another 2.20 m² for every door on the new gallery side. These estimates assume previously solid walls and exclude frames and clearances. Neither affects ranking.

03-B keeps the 20-room limit including the new gallery. It needs a complete baseline tour and measured room areas. It applies the same search budgets as 03-A to distinct graphs, with the baseline sharing the movement and partition budgets. An incomplete search returns no changes. A complete search covers the eligible rectangles and door sets under the stated clearance rules.

## Limits and verification

The combined tools require exactly one entrance, at least one gallery and at most 20 rooms. Optimisation needs a feasible baseline tour. Unreachable galleries prevent a complete tour. The older tour searches in the transformations allow 200,000 movements each. Each exhibition count allows 300,000 group trials and caches group validity. Ordered viewing requires at most 20,000 retained patterns per count.

Optimisation checks at most 2,000 door sets with shared budgets of 2,000,000 tour moves and 1,800,000 group trials. It avoids sequence counting during optimisation. If a budget runs out, reduce the door limit or narrow the eligible rooms. Incomplete results do not establish an optimum.

Run the checks from the repository root.

```powershell
# Verify 02-A against exhaustive edge multiplicities and time synthetic layouts.
node toolkits/u039-ak-museum/tests/network.mjs
node toolkits/u039-ak-museum/tests/change.mjs
node toolkits/u039-ak-museum/tests/exhibitions.mjs
node toolkits/u039-ak-museum/tests/circulation.mjs
node toolkits/u039-ak-museum/tests/walkable.mjs
# Run connectivity, optimisation and strategic extension tests through Vite.
node --input-type=module -e "import {createServer} from 'vite'; const s=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}}); try {await s.ssrLoadModule('/toolkits/u039-ak-museum/tests/connectivity.mjs');} finally {await s.close()}"
npm run check:toolkit -- -t u039-ak-museum
npm run typecheck
```


## Generate JSON, an interactive gallery and PowerPoint SVG sheets

The separate report utility uses the original zero-area threshold and toolkit defaults. Use **Project → Export project**. In PowerShell at the repository root, change the file path, scenario number and unresolved edge list. The utility reads the export and prints output. Store the generated reports outside the repository. Use fresh filenames to keep previous exports.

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
