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

The two node attributes are **Exhibition Status** (Temporary for galleries, N/A for other Functions) and **Shared Circulation** (general default false, Function defaults above). The only custom edge attribute is **Walkable** (true by default). An individual setting overrides its Function default. The Entrance is always the start. All galleries are required destinations, even if their shared flag changes. A gallery can never provide shared through-access to another exhibition.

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

Choose **Analyse → Queries → 02-A Circulation**. **1 Complete Circulation Network** (default) highlights all selected connections. **2 Repeated Connections** highlights only the doubled connections. Colours show total visits to each gallery. Both modes show minimum repeated connections, gallery revisits, tour steps and search completion status.

### Calculation steps

1. Check for one entrance, at least one gallery and at most 20 rooms. Retain the Entrance, every Gallery and other rooms with Shared Circulation enabled. Remove links incident to excluded rooms. Sort physical connections by numeric ID. Exclude unresolved links and those explicitly marked non-walkable.
2. Use BFS from the Entrance. Stop if any Gallery is unreachable.
3. Give each Gallery and each physical connection its own bit in two separate sets. Both directions use the same connection bit. Start the priority queue at the Entrance with empty sets and zero counts.
4. Remove the state with fewest repeated traversals, then fewest gallery revisits, then fewest steps. Break exact ties by insertion order. Skip superseded states.
5. If this state is at the Entrance with every Gallery visited, stop. Follow its predecessor links backwards to count physical connection traversals and gallery visits for the two displays. No sequential route viewer is needed.
6. Otherwise consider each incident connection in numeric edge ID order. Move to its neighbour and add one step. Add one repeat if the connection was already used, even in reverse. Add one gallery revisit if entering a previously visited Gallery. Mark the connection and destination Gallery as used and remember the predecessor.
7. Compare the new state with the best known arrival at the same room using exactly the same physical connection set. Discard an equal or worse score. Queue an improvement.
8. Repeat from step 4. An empty queue means no feasible return. A time, movement or storage limit means **Search incomplete** with no provisional optimum or highlights.

### Why the result is exact

This is Dijkstra’s search over movement histories. The same room and used connections imply the same galleries visited, since the walk starts at the Entrance and every visited Gallery is an endpoint of a used connection. The gallery set is kept explicitly for quick checks. Future moves therefore add exactly the same costs to either arrival. Keeping only the best arrival is safe. Different used connection sets stay separate.

Every move adds nonnegative costs and one step. Extending a route cannot improve its score, so the first complete return **removed from the queue** is optimal. Repeats equal steps minus distinct connections used. A third crossing adds another repeat. A winning route never needs three crossings of one edge because removing two copies preserves connectivity and even degrees and reduces repeats.

### Hand checks

For Entrance 1 and Galleries 2 and 3 in a line, 1–2–3–2–1 gives two repeats, one gallery revisit and four steps. With an eligible door 1–3 the triangle gives zero repeats, zero revisits and three steps.

03 Circulation uses this same network search. For a hand check, draw triangles 1–2–3–1 and 2–4–5–2 with Entrance 1 and Galleries 2–5. Both loops together give zero repeats, one gallery revisit and six steps. A bypass 3–6–7–4 through two shared rooms permits 1–2–5–4–7–6–3–1. Zero repeats and zero revisits win despite seven steps.

## 02-B Exhibition Adaptability

Choose **Analyse → Queries** and enter the minimum area of each exhibition. Zero disables the area filter. For two, three and four exhibitions, the analysis counts distinct ways to assign every gallery once. Swapping group labels gives the same pattern. The headline shows the sum of all three counts. The graph shows one configuration for the highest feasible count. The maximum is the largest feasible count tested, or none if no pattern works.

### Exhibition Status

Choose **Temporary** (Gallery default) or **Permanent** for each Gallery. Other Functions default to **N/A** (Not Applicable) and their status is ignored. The dropdown is project-wide. If a Gallery has an explicit N/A, 02-B, Partition Viewer and 03 Adaptability request a correction before scoring. Older galleries without an assignment inherit Temporary.

For an existing two-choice field, edit **Attributes → Nodes → Exhibition Status**, append **N/A** to the choices and save. Then use **Add toolkit attributes** to merge missing Function defaults. Adding attributes alone does not extend an existing choice list. Keep existing assignments and avoid Reset. Explicit room values and existing project overrides take precedence over new defaults.
 If an older project's field definition is absent, use **Attributes → Add toolkit attributes** to enable the two queries. Keep the same status and area settings for comparisons.

### Stage 1 — Generate, validate and retain exhibition groups

1. Build the same filtered public graph as 02-A. Read the actual gallery areas and the minimum area. For a positive minimum, stop if any gallery area is missing.
2. Starting at the Entrance, traverse shared rooms and stop at every Gallery reached. Record these independent entries, gallery-only components and resolved walkable Open links between galleries.
3. Set aside all Permanent galleries as one fixed exhibition. Check it once, in the existing order of Open boundary, minimum area, independent entrance access and internal connectivity. If it fails, report the first reason and zero valid configurations.
4. Generate each non-empty subset of Temporary galleries once. With T Temporary galleries there are 2^T − 1 candidate groups. A single gallery is a possible group.
5. Starting inside the group, follow gallery links only within the group. Reject it if any member cannot be reached.
6. Reject the group if it has no independently accessible gallery.
7. Reject the group if a resolved walkable Open link joins a member to any gallery outside it.
8. Reject the group if its summed actual area is below the minimum. Zero disables this restriction.
9. Save each passing group under its lowest gallery ID and in a lookup for exact membership. Finish the entire list before combining any groups. A partial list cannot establish a result.
10. If validation reaches the search limit before finishing, stop and report an incomplete search. The counts remain unknown.
11. Are there any valid temporary exhibition groups? If none remain, return zero for every requested count and skip Stage 2. Even with one permanent exhibition, reaching two exhibitions requires a temporary group. Otherwise proceed to Stage 2.

Exhibition Adaptability, Partition Viewer and Connection Optimisation (Adaptability priority) share these checks.

### Stage 2 — Combine valid groups into complete exhibition configurations

1. For each total of 2, 3 and 4 exhibitions, subtract one if the permanent exhibition exists. The viewer uses just the selected total. Calculate the theoretical partition count S(T, required temporary groups).
2. Skip impossible totals with no theoretical partition, too many gallery components, too few independent entries or unreachable galleries.
3. Start with the permanent group if present. All temporary galleries are initially unassigned.
4. If just one group remains, look up the exact set of remaining galleries in the Stage 1 list. Record the configuration only if this set is present.
5. Otherwise take the lowest unassigned gallery ID. Try the saved groups starting with this ID. Skip groups containing already assigned galleries or leaving too few galleries for the remaining groups.
6. Assign a fitting group, remove its galleries from the unassigned set and repeat from step 4. Undo that choice before trying the next group. This fixed order counts each partition once, regardless of group labels.
7. Count every complete configuration. The panel gives permanent (P) and temporary (T) counts at each total. At the largest feasible total, show a pattern minimising the sum of squared gallery counts, then closures, then ordered group IDs. The graph distinguishes Permanent and each Temporary group and highlights doors to close.

The combination stage performs no connectivity, accessibility, Open boundary or area tests. All four depend solely on the group and the current design. The same list therefore works across exhibition counts. Each 03 candidate has its own graph and its own list. The Adaptability priority counts the configurations without storing display patterns.

**Hand check.** Give six consecutive galleries independent doors to a shared entrance. Use walkable Access links and set the minimum to zero. Splitting at one, two or three of five boundaries gives 5 + 10 + 10 = 25 valid configurations out of 186. Fixing the first two galleries leaves four temporary galleries and three boundaries. The result is 1 + 3 + 3 = 7 out of 14. A walkable Open link across the fixed boundary gives zero.

## Partition Viewer

Under **Analyse → Queries**, select 2, 3 or 4 exhibitions, a pattern number starting at 1 and the same minimum area. The panel lists each group's room IDs and the links to close. Colours identify exhibitions and highlights show closures. Numbering restarts for each count and can change with the threshold. Long text may be shortened to fit the 300-character display.

## 03 Connection Optimisation

Under **Transform**, choose Circulation (default) or Adaptability. Each run proposes at most one new door. Both endpoints must be the Entrance, a Gallery or a Shared Circulation room. They must share a wall on overlapping storeys. Structural feasibility, load-bearing walls and detailed construction constraints are outside this study. Stacked-only contact, duplicate relationships and connections rejected by the app are excluded. Each hypothetical and applied door is a direct horizontal Access relationship. The preview is withheld if the project defaults new edges to non-walkable. Review the proposed pair in Preview and choose Apply or Discard. You may run the transformation again manually after applying. Repeated single-door decisions do not guarantee the globally best multi-door combination.

| Priority | Improvement required | Tie-breaks in order |
|---|---|---|
| Circulation | Strictly reduce the first differing metric in (repeats, gallery revisits, steps) | Ascending numeric endpoint IDs |
| Adaptability | Increase maximum feasible exhibitions, or increase total configurations at equal capacity | Ascending numeric endpoint IDs |

The search scores the baseline, identifies eligible walls, then tests each location separately in ascending endpoint ID order. Proposed doors have no saved IDs yet. Each simulation starts from the original graph. Only the chosen priority runs. Circulation ignores minimum area and exhibition status. Adaptability uses the 02-B engine in counting mode. It can repair a currently invalid permanent group by adding access or connectivity. Keep the first exact tie. Compare the winner against the baseline on research metrics alone. Equal results, incomplete searches and unavailable baselines return no operations.

## Measuring exhibition space

The app supplies `actual-area` in m² for each room after applied boundary shifts. 02-B calculates the following measurements internally and omits them from its results.

- **Gallery** sums gallery room plans. Each exhibition sums its own assigned galleries.
- **All rooms** sums every modelled room plan once, including rooms on different levels. A tall room contributes once. Generated connectors and unmodelled space are outside this sum. The API does not supply verified gross building floor area.
- **Gallery share** is 100 × gallery area / all-room area. Missing measurements remain unavailable. A positive minimum requires reliable areas for every gallery.

The viewer and Adaptability priority apply the minimum-area filter. Use the same minimum when comparing configurations after applying changes. The optimiser does not trade wall area against connectivity.

### Exhibition Wall Area Lost (m²)

After 03 Connection Optimisation selects a proposal, the preview identifies the door by room IDs and estimates the loss of gallery-facing display surface. The estimate has no effect on door selection or tie-breaking.

Each standard interior doorway measures 1.00 m × 2.20 m. Count 2.20 m² for each endpoint whose Function is Gallery. Two galleries lose 4.40 m² between them, a gallery and a common space lose 2.20 m², and two common spaces lose 0.00 m².

This assumes solid, usable wall on each gallery side before the opening. Existing glazing or open sides can reduce the actual loss. The estimate excludes frames, door swings and display clearances. It covers only new direct interior doors and cannot establish the building's total net exhibition wall area. The Student API does not expose opening dimensions, so recheck the constants if the app's standard door geometry changes.

## Limits and verification

Use one entrance, at least one gallery and at most 20 rooms. Circulation requires reachable galleries. The exhibition engine allows 900,000 trials overall for a standalone query, including 300,000 combination trials per requested exhibition count. Each temporary subset tested in Stage 1 costs one overall trial. Each saved group considered or final group lookup in Stage 2 costs one overall trial and one trial for that count. Stage 1 can require up to 524,287 subset tests at 19 temporary galleries. An incomplete count leaves the total and maximum unknown. Ordered viewing requires at most 20,000 valid patterns per count.

Each circulation search allows 4,000,000 attempted moves and 1,800,000 stored arrivals, including the start and superseded entries. Each 03 circulation trial gets these same allowances. Numeric storage can be reused between trials. 02-A has a 10-second deadline per run. In 03 Circulation, the baseline and all eligible walls share one 20-second deadline, checked at the start of each search and every 2,048 queue removals. The warning identifies the elapsed-time, attempted-movement or stored-state limit. In 03 it also identifies the baseline or the door under evaluation. The time limit is soft. The app can pause during computation and garbage collection. On slower devices the same graph can reach the time limit sooner.

A single-door run needs one baseline plus one evaluation per eligible wall. If any required search is incomplete, no door is proposed. The Adaptability budget remains 1,800,000 exhibition trials across the baseline and candidates. Many different connection sets can reach the same room. With V rooms and E edges, up to V × 2^E keys are possible even within the 20-room limit. The number of floors alone does not predict search size.

For benchmarking, generated states include the initial state and attempted arrivals before pruning. Expanded states are current, non-goal states taken for expansion. Queue peaks include superseded entries awaiting removal. Node peak resident memory includes the entire test process. The retired cycle solver is a test reference only. Synthetic benchmarks do not measure saved designs.

Run the checks from the repository root.

```powershell
# Compare 02-A with exhaustive edge multiplicities and the retired cycle solver.
node toolkits/u039-ak-museum/tests/network.mjs
# Two-storey stress test. Optional arguments set the stored arrival and attempted move limits.
node toolkits/u039-ak-museum/tests/limits.mjs 300000 1000000
node toolkits/u039-ak-museum/tests/limits.mjs
node toolkits/u039-ak-museum/tests/change.mjs
node toolkits/u039-ak-museum/tests/exhibitions.mjs
node toolkits/u039-ak-museum/tests/circulation.mjs
node toolkits/u039-ak-museum/tests/walkable.mjs
# Run connectivity, optimisation and archived extension regressions through Vite.
node --input-type=module -e "import {createServer} from 'vite'; const s=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}}); try {for(const test of ['connectivity','doors']) await s.ssrLoadModule('/toolkits/u039-ak-museum/tests/'+test+'.mjs');} finally {await s.close()}"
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
