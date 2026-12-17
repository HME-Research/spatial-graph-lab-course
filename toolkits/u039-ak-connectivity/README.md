# One Door, Maximum Impact
## Maximising Spatial Efficiency in Museum Layouts

How much can a single additional connection improve accessibility within a museum?

Draw Design A and Design B manually. For each, record 02-A, preview 03, apply it and run 02-A again. Keep the room geometry fixed within each comparison.

### Movement

Each walkable direct or routed relationship costs one step in either direction. Both access and open links count. All five Functions share the same defaults. Clearing walkable blocks movement. Clearing connectable only prevents a new door. Both fields default to true and require a true value to grant permission.

### Reading the results

- **01 — Spatial Depth (BFS)** starts at zero and visits neighbours one layer at a time. Room colours give depths. Highlighted rooms are furthest away. Unreachable rooms have no depth.
- **02-A — Spatial Efficiency** counts each reachable pair once. For N rooms and R reachable pairs, unreachable pairs = N(N−1)/2 − R. Mean = sum of reachable distances / R. Maximum = largest reachable distance. Both are undefined when R = 0.
- **02-B — Missing Link Potential** tests each unlinked pair of eligible rooms sharing a wall. For a door x–y, take the minimum of the old distance from a to b, d(a,x) + 1 + d(y,b), and d(a,y) + 1 + d(x,b). Missing paths count as infinity. Recalculate both statistics using finite distances. Gain = before − after. The large number is mean gain. The highlighted pair is preferred. Long tie lists show the total and two alternatives.
- **03 — Add Optimal Connection** previews one access edge only for a positive mean gain. Equal means favour the smaller resulting maximum, then the lower pair of numeric IDs. Ranking uses unrounded values. For a percentage improvement use 100 × mean gain / original mean.

### Limits

Joining separate components changes which pairs enter the mean. Always compare reachable counts alongside it. With no baseline pair, no improvement can be measured. Existing relationships reserve their pairs even when blocked. New doors exclude stacked rooms. Staircases are ordinary nodes. The model does not measure metres, visitor behaviour, step-free access or construction feasibility.

Run `node toolkits/u039-ak-connectivity/tests/check.mjs` from the repository root with Node 26. Tests use simulated app inputs and exit silently on success.
