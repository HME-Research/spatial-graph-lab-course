# Shelter Within Reach — Final Assignment

**Graph, Rules & Space** · Yizhuo Zhao · Student ID 2609511  
Name tag `u511-yz` · Branch `toolkit/u511-yz` · Toolkit `u511-yz-resilience`

How can the layout of a neighbourhood and the temporary reuse of public facilities help more residents reach shelter?

Run `npm run dev` from the repository root. Open [Spatial Graph Lab](http://localhost:5173/?toolkit=u511-yz-resilience) and choose **Open toolkit design…**. Both single-storey designs start with all Resource Hubs inactive.

| Design | File in `designs/` | Nodes / edges | Residents | Maximum depth from 01 | Initial coverage | Best single activation |
| --- | --- | --- | --- | --- | --- | --- |
| A — Twin-End Refuge | `u511-yz-design-a.json` | 10 / 9 | 24 | 4 steps | 12/24 (50%) | Hub 10 → 24/24 (100%) |
| B — Courtyard Loop | `u511-yz-design-b.json` | 16 / 16 | 36 | 5 steps | 20/36 (55.6%) | Hub 16 → 36/36 (100%) |

Coverage uses a three-step limit. In Design B, activating Hub 15 alone serves 24/36 residents (66.7%). Each comparison starts from the original design.

## Functions and fields

| Function | ID | Colour | Values to enter |
| --- | --- | --- | --- |
| Residential | residential | #4f7cc0 | residentCount (people), limitedMobilityResidents (subset) |
| Emergency Shelter | emergency-shelter | #38966b | shelterCapacity (places) |
| Medical Centre | medical-centre | #f2cc3d | medicalCapacity (people per period) |
| Resource Hub | resource-hub | #c48a32 | resourceCapacity (supply units), canConvert (false), temporaryCapacity (0 places), shelterActive (false) |
| Circulation | circulation | #90949b | wheelchairAccessible (yes or no) |

All counts are nonnegative numbers. The two conversion flags and wheelchair accessibility are booleans. Unspecified fields have no default. The app supplies the façade settings.

## Compare proposals

1. Run **Analyse → Spatial Depth (BFS)** from node 01. Each Access or Open link counts as one step in either direction. The start scores zero. Unreachable rooms have no score.
2. Run **Analyse → Queries → Shelter Coverage Assessment**. Set the maximum steps (default 3). Maximum flow assigns people to reachable places, allowing reassignment. Total capacity includes unreachable places. Highlighted homes still need places under this allocation.
3. Run **Transform → Adaptive Shelter Activation** with the same limit. Preview the best inactive convertible hub. Apply changes only shelterActive. Undo reverses that change. Repeat the assessment to check the gain.

Both calculations round counts down and treat missing counts as zero. Coverage is undefined with no residents. Active hubs already count as shelters. Equal gains favour the lowest numeric hub ID. The model measures graph connectivity and capacity only. It does not verify physical routes, wheelchair access or travel times.

## Checks

Run `npm run check:toolkit -- -t u511-yz-resilience` and `npm run typecheck` from the repository root. The toolkit check runs the algorithms on the first design. Use the steps above to compare both designs.
