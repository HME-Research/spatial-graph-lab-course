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

Choose **Analyse → Queries → 02-A Circulation**. Enter **1** for **Complete Tour** (default) to highlight every connection used, or **2** for **Repeated Connections** to highlight only connections used at least twice. Both modes show the same route, results and gallery colours.

The shortest complete tour starts at the entrance, visits every gallery and returns to the entrance. Equal lengths favour fewer gallery revisits, then discovery order using ascending edge IDs.

- **Repeated Connections** is the main result. Subtract the number of distinct connections used from Tour Steps. Each use after the first counts, including reverse travel. A connection used three times contributes two repeats.
- **Tour Steps** counts every movement along a walkable resolved connection, including corridors, staircases and other common spaces.
- **Gallery Revisits** counts gallery arrivals after the first on this same route. Walking out and back to a single gallery through a corridor gives four steps, two repeats and zero gallery revisits.

The repeat count describes the selected shortest tour. Another tour may have fewer repeats. The panel lists repeated connections by endpoint room IDs and total traversals. For example, **8–9: 2 visits** means two crossings in either direction combined, contributing one repeat. Gallery colours show total visits. Long text may be shortened by the display limit.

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

The combined tools require exactly one entrance, at least one gallery and at most 20 rooms. Optimisation needs a feasible baseline tour. Unreachable galleries prevent a complete tour. Tour searches allow 200,000 movements each. Each exhibition count allows 300,000 group trials and caches group validity. Ordered viewing requires at most 20,000 retained patterns per count.

Optimisation checks at most 2,000 door sets with shared budgets of 2,000,000 tour moves and 1,800,000 group trials. It avoids sequence counting during optimisation. If a budget runs out, reduce the door limit or narrow the eligible rooms. Incomplete results do not establish an optimum.

Run the checks from the repository root.

```powershell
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
