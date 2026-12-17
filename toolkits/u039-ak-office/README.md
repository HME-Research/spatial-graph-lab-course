# Designing for Interaction

## 04 — Detailed Report

Open **Analyse → Queries → 04 — Detailed Report**. Choose a section and start at page 1. The heading shows the current page and page count. Change the page number and run again. Read the report before applying a change because each run uses the current plan.

| Section | What to read |
| --- | --- |
| 1 | Room traffic, E, contributor count, Office occupancy and each Office's share. “8 from Office 3=2” means two trips from Office 3 pass through room 8. |
| 2 | Each Commons candidate's mean and maximum steps, Offices reached, area, traffic, E and meeting loss. 02-C colours finite mean distances and highlights Pareto candidates. |
| 3 | All unreachable Office → destination pairs. For depth from a chosen room use 01. Rooms without a depth value are unreachable. |
| 4 | All proposed links, including rejected ones. Changes are listed in order of circulation E, Office traversal, person-steps and reachable pairs. |

The transformation previews show before → after for changed quantities and one number for unchanged quantities. In 02-A the large number is total person-steps. In 02-B it is peak E.

## Transforming Office Layouts for Productive Encounters

How can office layouts be selectively transformed to encourage interaction between departments while preserving functional independence?

Start with `npm.cmd run dev` and open [the office toolkit](http://localhost:5173/?toolkit=u039-ak-office). Create a project with this toolkit and draw Design A. Open toolkit design… has no examples yet. Include two or more Offices, two Meeting Rooms and a Kitchen. Try alternative routes through Corridors. Compare each intervention from a separate copy of A.

## Reading the plan

Each Office stands for one department. Occupants equal floor(as-built plan area in m² / areaPerPerson). The default divisor is 10, also used for missing or invalid rates. A small Office can have zero occupants. Commons supports circulation and social use. It generates no assumed trips.

Only walkable, direct or routed relationships count. Each is one two-way step, regardless of length. Each occupant makes one trip to each Kitchen and Meeting Room. Unreachable pairs are listed and contribute no trips or effort. These assumptions describe spatial opportunities. They cannot predict behaviour or meeting frequency.

## Analyse

- **01 Spatial Depth** colours distances from the chosen start using breadth-first search. Read the deepest ties and unreachable IDs separately.
- **02-A Traffic Load** colours through-trips. For each Office, count shortest paths outwards. Pass trips back through predecessors in proportion to their path counts. This gives each whole shortest route an equal share. Count only intermediate rooms, including a destination passed en route elsewhere. Effort sums occupants × steps across reachable pairs.
- **02-B Encounter Potential** colours E = Σᵢ<ⱼ Fᵢ Fⱼ, where Fᵢ is through-traffic from Office i. Four trips from one Office give zero overlap. Two each from two Offices give four.
- **02-C Commons Accessibility** highlights candidates for which no alternative is at least as good on all four criteria and strictly better on one. Prefer larger E and area, smaller mean and maximum depth. Mean = Σ(occupants × depth) / Σ occupants. An unreachable Office makes both distances unavailable, ranked worst. With no occupants the mean is unavailable. Check reach counts and meeting loss separately. The final Meeting Room remains visible for comparison but protected from conversion.
- **02-D Office Traversal** highlights Offices carrying other Offices’ trips. The total counts each Office crossed.

## Transform

Clear convertible to protect a room. The API supports Function defaults so only Corridors and Meeting Rooms start checked. Both the Function and the checkbox must qualify.

**03-A and 03-B are previews only.** The Student API has no operation for changing an existing Function. Read the recommendation, discard the preview and manually set the indicated room’s Function to Commons. Leave its geometry and connections intact. Rerun Analyse. Physical paths stay identical.

- **03-A** maximises E, then minimises mean depth. A busy single-department Corridor may lose to a quieter shared route.
- **03-B** minimises finite mean depth, then maximum depth. Both previews break remaining ties by larger area and lower numeric ID. Removing a Meeting Room reduces provision. Compare retained trips on the same network before and after. Any fall in total effort comes from dropping demand.
- **03-C** tests each unrelated pair sharing a wall or floor, including Office pairs. Preview and Apply adds at most one direct Access with the toolkit’s default walkable setting. Require higher summed E in Corridors and Commons, no increased Office traversal and no lost reachable pairs. Ignore numerical differences up to 10⁻⁹ for E and traversal. Prefer larger E gain, lower traversal, more reachable pairs, lower effort, then lower IDs. Read each change as proposed minus baseline. Reaching new destinations may increase effort. Review privacy and door placement in plan before applying.

## Checks

From the repository root run `npm.cmd run check:toolkit -- -t u039-ak-office` and `npm.cmd run typecheck`. For the in-memory checks in Node 26, this command resolves the local TypeScript import and exits silently on success.

```powershell
node --input-type=module -e "import {registerHooks} from 'node:module'; registerHooks({resolve(s,c,next){return next(s==='./model'?'./model.ts':s,c)}}); await import('./toolkits/u039-ak-office/checks.mjs')"
```
