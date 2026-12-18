# One Door, Multiple Possibilities

How can minimal changes to spatial connectivity improve circulation and exhibition flexibility in museums while preserving exhibition space?

## Compare layouts

1. Run `npm run dev` and open http://localhost:5173/?toolkit=u039-ak-museum. Open your saved project. For an older project, use **Attributes → Add toolkit attributes** to add missing fields without resetting existing values.
2. Keep Walkable enabled for passages and stairs. Disable it for visual links such as atrium voids. Set Exhibition Status on galleries and check Shared Circulation for individual rooms.
3. Record circulation and adaptability before applying changes. Preview the transformation in a duplicate scenario, inspect the walls in plan, apply and repeat both analyses. Compare the same minimum area across scenarios, the viewer and the transformation. Each input defaults independently to 0 m².
4. Report added doors alongside any reduction in repeated traversals or increase in exhibition options. The graph models spatial access. It cannot predict visitor behaviour.

## Functions and project attributes

| Function | ID | Colour | Shared Circulation |
|---|---|---|---|
| Entrance | entrance | #B4B4B4 | True |
| Gallery | gallery | #83AE98 | False |
| Corridor | corridor | #C9C2AE | True |
| Atrium | atrium | #D9BC80 | True |
| Staircase | landing | #8FAEC5 | True |
| BOH (Back of House) | boh | #A78FAE | False |
| Toilet | toilet | #CB9580 | False |

The two node attributes are **Exhibition Status** (Temporary by default) and **Shared Circulation** (general default false, Function defaults above). The only custom edge attribute is **Walkable** (true by default). An individual setting overrides its Function default. The Entrance is always the start. All galleries are required destinations, even if their shared flag changes. A gallery can never provide shared through-access to another exhibition.

Public circulation excludes BOH and Toilet by default. Enable Shared Circulation to include a particular room. Disable it on a staff-only corridor. Spatial Depth and total modelled floor area still include all rooms.

### Migrating saved projects

1. Export a backup of the existing project. Open it with this toolkit and choose **Attributes → Add toolkit attributes**. This merges missing fields and Function defaults while preserving existing values. Avoid Reset. Queries needing missing fields can be disabled until the merge.
2. Verify individual overrides and Permanent assignments. Review built-in Access/Open relationships and Walkable in each scenario. Earlier custom permissions no longer affect the analyses. Re-run the baseline before comparing proposals.
3. The additive merge leaves old definitions in place. If desired, remove Connectable and Visible Spaces in Attributes → Nodes and Sealable in Attributes → Edges separately. Review the deletion impact first. Stored values can remain outside the project schema.

### Operational separation

Resolved walkable Access relationships are assumed to permit temporary closure. A resolved walkable Open link between two galleries requires them to belong to the same exhibition. Non-walkable Open relationships can cross boundaries, including visual links through atrium voids. Unresolved and non-walkable links of either type are ignored. This measures circulation and operational separation. It makes no guarantee of visual or acoustic isolation. The relationship assumption also applies to routed and vertical links without verifying physical closure hardware.

## 01 Spatial Depth

Select a room under **Analyse → Node**. Use all rooms, including BOH and Toilet, regardless of Shared Circulation. Breadth-first search counts one step for each resolved direct or routed, walkable Access or Open edge in either direction. The start is depth zero. Unreachable rooms have no depth.

## 02-A Circulation

The architectural objective is to minimise retracing while visiting every gallery and returning to the entrance. A longer loop can therefore beat a shorter out-and-back walk. Every resolved, walkable connection costs one step in either direction, including connections through common spaces. A routed connection counts once per crossing regardless of its physical length.

Choose **Analyse → Queries → 02-A Circulation**. **1 Complete Circulation Network** (default) highlights all selected connections. **2 Repeated Connections** highlights only the doubled connections. Colours show total visits to each gallery. Both modes report the same scores. The panel lists repeated room pairs with their traversal counts, switching to shorter edge IDs when necessary. The app limits text to 300 characters.

### Calculation steps

1. Check for one entrance, at least one gallery and at most 20 rooms. Retain the Entrance, every Gallery and other rooms with Shared Circulation enabled. Remove links incident to excluded rooms. Sort physical connections by numeric ID. Exclude unresolved links and those explicitly marked non-walkable.
2. Check reachability from the entrance using BFS. Stop if any gallery is unreachable. Ignore rooms outside the entrance component. Call its room and connection counts V and E.
3. Build a tree by adding edges in ID order. Each edge whose endpoints are already joined in the tree forms an independent cycle with the unique tree path. There are C = E − V + 1 such cycles.
4. Include or exclude each cycle, giving 2^C patterns including the empty pattern. Combine included cycles by XOR. An edge appearing an odd number of times is used once. Even occurrences cancel.
5. Include the entrance, all galleries and every room on a single-use edge. Enumerate every subset of the remaining shared rooms, including none.
6. Count the connected components K, counting each isolated selected room separately. Adding one optional room to the fixed set adds one component.
7. If K = 1, evaluate the single-use network directly. Otherwise enumerate combinations of exactly K − 1 unused physical connections between selected rooms. Count each chosen connection twice. Skip sets requiring more repeats than the best network so far. At equal repeats even longer networks can save gallery revisits.
8. Check that all required rooms are present, every selected room is reachable from the entrance and each selected room has a positive even traversal degree. Degree counts a doubled connection twice at each endpoint.
9. Compare valid networks in strict order. First minimise **Repeated Connections** (number of doubled edges), then **Gallery Revisits** (sum of gallery visits minus one per gallery), then **Tour Steps** (single edges + 2 × doubled edges). Gallery visits equal traversal degree divided by two. Common-space visits carry no gallery penalty.
10. Keep the first exact tie. The search includes each cycle before excluding it, considers optional subsets in increasing numeric mask order over sorted room IDs, and chooses doubled edges in ascending ID order. Retain the winning edge counts and gallery visit counts.

### Why the calculation works

Every closed walk has even traversal degree at every used room. Conversely, a connected network of positive even degrees admits a closed walk using every selected traversal. The entrance can be its start and finish. No sequential walking route is reconstructed or displayed.

An optimal network needs at most two traversals per physical edge. Removing two copies from any edge used three or more times keeps it connected and preserves parity while reducing repeats. Single-use edges must therefore form an even-degree subgraph, represented by a cycle combination. Each doubled connection preserves parity and joins at most two components. Joining K components needs at least K − 1 connections. Any surplus doubled connection can be removed if the components remain connected, improving the primary objective.

### Limits and comparison with transformations

The search allows 1,000,000 work units. Each cycle pattern, optional subset and recursive doubled-edge selection call costs one unit. If the patterns alone exceed this budget, the search stops immediately. A limit reached later also returns **Search incomplete**, without publishing a provisional score or highlights. The number of cycle combinations, optional subsets and possible doubled-edge sets can grow exponentially even within 20 rooms.

03-A Circulation uses this same network search. For a hand check, draw triangles 1–2–3–1 and 2–4–5–2 with Entrance 1 and Galleries 2–5. Both loops together give zero repeats, one gallery revisit and six steps. A bypass 3–6–7–4 through two shared rooms permits 1–2–5–4–7–6–3–1. Zero repeats and zero revisits win despite seven steps.

## 02-B Exhibition Adaptability

Choose **Analyse → Queries** and enter the minimum area of each exhibition. Zero disables the area filter. For two, three and four exhibitions, the analysis counts distinct ways to assign every gallery once. Swapping group labels gives the same pattern. The total sums all three counts. The maximum is the largest feasible count tested, or none if no pattern works.

### Exhibition Status

Choose **Temporary** (default) or **Permanent**. The field is project-wide and only galleries participate. Missing values count as Temporary. If an older project's field definition is absent, use **Attributes → Add toolkit attributes** to enable the two queries. Keep the same status and area settings for comparisons.

1. Build the same filtered public graph as 02-A. Starting at the Entrance, traverse shared rooms and stop at every gallery reached. Record these independent entries, gallery-only components and walkable Open links between galleries.
2. Combine all Permanent galleries into one fixed group and check it once. Reject a walkable Open gallery boundary, insufficient actual area, missing independent access or disconnected interior, in that order. Report the first failure and zero configurations.
3. For each total of 2, 3 and 4 exhibitions, subtract one when the permanent group exists. The theoretical count is the Stirling number S(temporary galleries, temporary groups). Skip impossible counts, including unreachable galleries, too few independent entries or too many gallery components.
4. Anchor each temporary group on its smallest unused ID. Try subsets from its gallery component, leaving enough rooms for every remaining group. The last group receives all remaining galleries.
5. Check each group against the same four conditions. Internal BFS may use only its own galleries. One independent entry suffices. Cache group results and abandon invalid branches immediately.
6. Count each full assignment once. The panel gives permanent (P) and temporary (T) counts at each total. At the largest feasible total, show a pattern minimising the sum of squared gallery counts, then closures, then ordered group IDs. The graph distinguishes Permanent and each Temporary group and highlights doors to close.

**Hand check.** Give six consecutive galleries independent doors to a shared entrance. Use walkable Access links and set the minimum to zero. Splitting at one, two or three of five boundaries gives 5 + 10 + 10 = 25 valid configurations out of 186. Fixing the first two galleries leaves four temporary galleries and three boundaries. The result is 1 + 3 + 3 = 7 out of 14. A walkable Open link across the fixed boundary gives zero.

## Partition Viewer

Under **Analyse → Queries**, select 2, 3 or 4 exhibitions, a pattern number starting at 1 and the same minimum area. The panel lists each group's room IDs and the links to close. Colours identify exhibitions and highlights show closures. Numbering restarts for each count and can change with the threshold. Long text may be shortened to fit the 300-character display.

## 03-A Connection Optimisation

Under **Transform**, choose a priority and a maximum of one, two or three new doors. The default is Circulation with one door. Both endpoints must be the Entrance, a Gallery or a Shared Circulation room. They must share a wall on overlapping storeys. Structural feasibility, load-bearing walls and detailed construction constraints are outside this study. Stacked-only contact, duplicate relationships and connections rejected by the app are excluded. Each hypothetical and applied door is a direct horizontal Access relationship. The preview is withheld if the project defaults new edges to non-walkable. Apply creates all proposed doors together.

| Priority | Improvement required | Tie-breaks in order |
|---|---|---|
| Circulation | Strictly reduce the first differing metric in (repeats, gallery revisits, steps) | Fewer doors, then numeric room pairs |
| Adaptability | Increase maximum feasible exhibitions, or increase total configurations at equal capacity | Fewer doors, then numeric room pairs |

The search identifies eligible walls, scores the baseline, then tests combinations in increasing size and ascending endpoint ID order. Proposed doors have no saved IDs yet. Each simulation starts from the original graph. Only the chosen priority runs. Circulation ignores minimum area and exhibition status. Adaptability uses the 02-B engine in counting mode. It can repair a currently invalid permanent group by adding access or connectivity. Keep the first exact tie. Compare the winner against the baseline on research metrics alone. Equal results, incomplete searches and unavailable baselines return no operations.

## Measuring exhibition space

The app supplies `actual-area` in m² for each room after applied boundary shifts. Only Exhibition Adaptability displays the following measurements.

- **Gallery** sums gallery room plans. Each exhibition sums its own assigned galleries.
- **All rooms** sums every modelled room plan once, including rooms on different levels. A tall room contributes once. Generated connectors and unmodelled space are outside this sum. The API does not supply verified gross building floor area.
- **Gallery share** is 100 × gallery area / all-room area. Missing measurements show N/A. A positive minimum requires reliable areas for every gallery.

The viewer and Adaptability priority apply the minimum-area filter. Recheck areas in Exhibition Adaptability after applying changes. The optimiser does not trade wall area against connectivity.

### Exhibition Wall Area Lost (m²)

After 03-A Connection Optimisation selects a proposal, the preview lists each new door by room IDs and sums the estimated loss of gallery-facing display surface. The estimate has no effect on door selection or tie-breaking.

Each standard interior doorway measures 1.00 m × 2.20 m. Count 2.20 m² for each endpoint whose Function is Gallery. Two galleries lose 4.40 m² between them, a gallery and a common space lose 2.20 m², and two common spaces lose 0.00 m².

This assumes solid, usable wall on each gallery side before the opening. Existing glazing or open sides can reduce the actual loss. The estimate excludes frames, door swings and display clearances. It covers only new direct interior doors and cannot establish the building's total net exhibition wall area. The Student API does not expose opening dimensions, so recheck the constants if the app's standard door geometry changes.

## Limits and verification

Use one entrance, at least one gallery and at most 20 rooms. Circulation requires reachable galleries. Exhibition searches allow 300,000 group trials per count. An incomplete count leaves the total and maximum unknown. Ordered viewing requires at most 20,000 valid patterns per count.

03-A checks up to 2,000 door sets. The baseline and simulations share a budget of 2,000,000 circulation work units or 1,800,000 exhibition group trials. Each network retains its own 1,000,000 unit limit. Dense graphs can exceed these limits. Reduce the door maximum or restrict eligible rooms if the combination search is incomplete.

Run the checks from the repository root.

```powershell
# Verify 02-A against exhaustive edge multiplicities and time synthetic layouts.
node toolkits/u039-ak-museum/tests/network.mjs
node toolkits/u039-ak-museum/tests/change.mjs
node toolkits/u039-ak-museum/tests/exhibitions.mjs
node toolkits/u039-ak-museum/tests/circulation.mjs
node toolkits/u039-ak-museum/tests/walkable.mjs
# Run connectivity, optimisation and archived extension regressions through Vite.
node --input-type=module -e "import {createServer} from 'vite'; const s=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}}); try {await s.ssrLoadModule('/toolkits/u039-ak-museum/tests/connectivity.mjs');} finally {await s.close()}"
npm run check:toolkit -- -t u039-ak-museum
npm run typecheck
```


## Generate JSON, an interactive gallery and PowerPoint SVG sheets

Strategic Extension remains archived outside the active algorithms. Its earlier tour scoring is outside this methodology. The separate legacy report utility assumes all exhibitions are Temporary and uses the original zero-area threshold and toolkit defaults. Use the app for final research results. Use **Project → Export project**. In PowerShell at the repository root, change the file path, scenario number and unresolved edge list. The utility reads the export and prints output. Store the generated reports outside the repository. Use fresh filenames to keep previous exports.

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
