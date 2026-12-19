# Exploring and Optimising Museum Circulation and Exhibition Adaptability

**Final Submission: Spatial Graph Toolkit, Term 1 (2026/27)**

**Toolkit** `u039-ak-museum` · **GitHub** [@akikashiwagi](https://github.com/akikashiwagi) · **Branch** `toolkit/u039-ak`

## Research question

How can a single additional connection enhance museum circulation and exhibition adaptability with minimal spatial intervention?

The study tests whether one door can reduce repeated movement for visitors or give operators more ways to run independent exhibitions without changing the layout.

## Run the study

1. From the repository root, run `npm run dev` and open [the museum toolkit](http://localhost:5173/?toolkit=u039-ak-museum).
2. Use **Open toolkit design…** to select either of the two [included designs](designs/README.md). For separate project exports, use **Open project** instead.
3. Keep an original scenario and run the sequence below on a duplicate. In **Transform**, select **03 Connection Optimisation**, choose the priority, click **Run**, review the proposed connection and click **Apply** before the next step. Rerun the analyses after each change.
4. Use **0 m²** for each minimum area input unless a test specifies 60 m². The analysis, viewer and transformation have separate inputs.

## Rooms and attributes

| Function | Role | Shared Circulation default |
|---|---|---|
| Entrance | Start and finish of the tour | Yes |
| Gallery | Exhibition room and required tour destination | No |
| Corridor | Horizontal circulation | Yes |
| Atrium | Shared central space | Yes |
| Staircase (`landing`) | Vertical circulation | Yes |
| BOH | Staff and support space | No |
| Toilet | Visitor facilities | No |

**Shared Circulation** on a node admits other rooms to the public network. The Entrance and Galleries retain their roles regardless of this flag. **Exhibition Status** defaults to Temporary for galleries and N/A elsewhere. Assign each gallery Temporary or Permanent. All permanent galleries form one fixed exhibition.

**Walkable** defaults to true on edges. Disable it for visual links across voids. Movement uses resolved direct or routed links in either direction, with one step per connection. Access doors can be closed temporarily. Walkable Open connections between galleries cannot separate exhibitions.

## Analyses and transformation

- **Analyse → Node → 01 Spatial Depth**. Select any room as the BFS starting point. To reproduce the report, select Entrance 1. BFS counts steps to all reachable rooms, including BOH and Toilet, and identifies the deepest and unreachable rooms.
- **Analyse → Queries → 02-A Circulation**. Visit all galleries and return to the entrance. Minimise **repeated traversals / gallery revisits / tour steps**, in that order. Reusing a connection in either direction counts as a repeat. Mode 1 highlights all used links, mode 2 only repeats. Gallery colours show visit counts.
- **Analyse → Queries → 02-B Exhibition Adaptability**. The analysis evaluates configurations for 2, 3 and 4 simultaneous exhibitions. Each group needs internal gallery connectivity, at least one independent entrance route via shared spaces, no walkable Open boundary to another gallery and sufficient area. After validation, combine groups to assign every temporary gallery exactly once. Group order does not matter. The headline sums the three counts. The graph shows one example at the highest feasible count.
- **Analyse → Queries → Partition Viewer**. Select the exhibition count, pattern number (from 1) and minimum area. P and TA–TD identify groups. Highlights show doors to close.
- **Transform → 03 Connection Optimisation**. Both rooms must be the Entrance, galleries or shared rooms. They must share a wall, permit a direct horizontal Access door and have no existing relationship. Circulation uses the 02-A priorities. Adaptability maximises feasible exhibition count, then total configurations. Equal scores favour the lowest room ID pair. Only a strict improvement produces a proposal.

## Reproduce the report

Circulation triples below follow the order shown in 02-A. Exhibition triples give configuration counts for **2 / 3 / 4** simultaneous exhibitions.

### Design A — Interconnected Galleries (report pp. 4, 8, 10, 12, 15–16)

One storey, 10 rooms, 10 connections and 8 temporary galleries. From Entrance 1, maximum depth is 4 at Gallery 20. There are no unreachable rooms.

| Step | Door added | Circulation | Exhibitions | Total |
|---|---|---|---|---:|
| Original layout | None | 1 / 1 / 10 | 6 / 0 / 0 | 6 |
| Run Circulation on the original | No improvement | 1 / 1 / 10 | 6 / 0 / 0 | 6 |
| Apply Adaptability | 3–7 | 1 / 1 / 10 | 11 / 0 / 0 | 11 |
| Then apply Circulation | 3–21 | 0 / 0 / 9 | 11 / 0 / 0 | 11 |

### Design B — Atrium Galleries (report pp. 5–6, 8, 10, 13, 17–18)

Two storeys, 18 rooms, 25 connections and 8 galleries around an atrium. Galleries 3 and 4 are Permanent. Edges 42–44 are non-walkable. From Entrance 1, maximum depth is 5 at Galleries 7, 14, 17 and 18. There are no unreachable rooms.

| Step | Door added | Circulation | Exhibitions | Total |
|---|---|---|---|---:|
| Original layout | None | 7 / 3 / 24 | 0 / 1 / 2 | 3 |
| Test 02-B at 60 m² on the original | None | 7 / 3 / 24 | 0 / 1 / 0 | 1 |
| Return to 0 m² and apply Circulation | 4–18 | 2 / 0 / 19 | 0 / 1 / 2 | 3 |
| Apply Circulation again | 1–6 | 1 / 0 / 18 | 0 / 1 / 2 | 3 |
| Then apply Adaptability | 6–18 | 1 / 0 / 18 | 0 / 1 / 4 | 5 |

For the separate comparison on p. 18, run Adaptability on the untouched original at 0 m². Door 6–18 also gives five configurations.

## Assumptions and limits

Use one Entrance, at least one Gallery and at most 20 rooms for 02-A, 02-B, the viewer and 03. The tour requires every gallery to be reachable. The model excludes travel distance, congestion, visitor behaviour, visual and acoustic separation, structural feasibility and construction cost. A 1.00 × 2.20 m opening removes an estimated 2.20 m² per gallery-facing side. This estimate does not affect ranking. Successive single-door choices do not guarantee a globally optimal set of doors.

Search limits can prevent completion. Incomplete results cannot establish an optimum and 03 withholds the proposal. See [test instructions and limits](tests/README.md).

## Verification

Run from the repository root. Run the checks below, then open both designs to reproduce the report examples.

```sh
npm run check:toolkit -- -t u039-ak-museum
npm run typecheck
```

Compare the results with the tables above. The [regression suite](tests/README.md) also checks circulation and exhibition results against independent enumerations.
