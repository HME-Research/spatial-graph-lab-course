# Designing for Discovery

**Exploring Physical and Visual Connectivity in Museum Layouts**

Final Skills Assignment toolkit `u039-ak-museum`

How can the spatial configuration of museums encourage diverse exploration while reducing missed opportunities to discover galleries and unnecessary revisits?

Compare **A · Interconnected Galleries** (one floor) and **B · Atrium-based Galleries** (two floors) with eight galleries each. The analyses describe spatial opportunities. They cannot predict visitor behaviour.

## Drawing a museum

Run `npm run dev`, open http://localhost:5173/?toolkit=u039-ak-museum and choose **Create project** with this toolkit. Draw one Entrance, exhibition rooms as Gallery and shared spaces as Atrium, Staircase or Corridor. Use Corridor to draw a passage as its own room. Each walkable direct or routed Access or Open relationship counts as one step in both directions. Check unresolved links before comparing designs because they are excluded.

Enter visible room IDs such as `2, 5, 8` in each source room's **Visible spaces** field. Leave it blank for no views. Each direction is independent. Duplicate and self references are ignored. Unknown IDs and malformed entries appear in the results.

## Walking routes and atrium openings

Staircase keeps the original Function ID `landing`, so existing rooms use the new label after reloading the museum toolkit. It remains a common space.

In an existing project, open **Attributes → Add toolkit attributes** if **Walkable** is missing under Edges. This adds missing fields without resetting your attributes. Old edges default to walkable. Select a geometry-only relationship in Design B and switch **Walkable** off in its properties. Keep it on for real passages and stair connections.

Spatial Depth, Physical Encounter, Visual–Physical Gap and Circulation Diversity skip non-walkable edges in both directions. The opening stays in the building. Visual Exposure still counts every valid view in `visibleSpaces`, even across a void with no walking route.

## Reading Analyse

- **Node → 01 Spatial Depth** starts at the selected room. Breadth-first search assigns the fewest steps from that room. Unreachable rooms have no depth. Use the entrance for both comparisons.
- **Network → 02-A Physical Encounter** colours each gallery by its mean share of shortest paths between reachable pairs of other galleries. Equal paths split credit. No eligible pairs means unavailable. A four-gallery ring gives 1/6 each.
- **Network → 02-B1 Visual Exposure** colours galleries by the number of spaces with a view into them. The mean includes galleries with zero views.
- **Network → 02-B2 Visual–Physical Gap** averages physical depth minus one across reachable directed views, including zero for direct connections. It shows the number of unreachable views separately. Highlighted rooms are endpoints of maximum-gap views. Arrows in the text show the direction. Both analyses shorten long lists with a count of omitted entries to fit the 300-character panel limit.
- **Network → 02-C Circulation Diversity** shows the valid sequence count above the revisit-free status, Sequence Diversity Ratio and one example route. A route visits every gallery exactly once and returns to its starting entrance. Long routes end in … to fit the 300-character panel.

## Understanding circulation diversity

The **Sequence Diversity Ratio (%)** equals 100 × valid sequence count ÷ n!, where n counts galleries only. The entrance, atria, staircases and corridors are excluded. Eight galleries have 40,320 possible orders. Two valid orders give less than 0.01%, displayed as `<0.01%`. A complete search with no valid order gives `0.00%`.

Depth-first search keeps one path through common spaces to each next gallery because visiting it resets the common-space record. Backtracking tries all gallery orders, including reversals. A central atrium serving four galleries and an entrance gives 24 orders (100.00%). If the search is still unfinished after 500,000 calls, both the count and ratio are unavailable. A route already found proves circulation is possible. Otherwise its status remains unknown.

Run the circulation tests from the repository root with Node 26 using `node toolkits/u039-ak-museum/tests/circulation.mjs`.

No default design is included. Discovery Enhancement is reserved for a later stage.
