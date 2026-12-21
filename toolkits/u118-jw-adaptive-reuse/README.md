# Adaptive Reuse Toolkit

Which workrooms can provide a bedroom and a living room while keeping enough area for work? Both tests use a 216 m² ground floor, a shared kitchen and bathroom, and a target of at least 18 m² per new residential room.

## Run the two studies

Install the complete folder at `toolkits/u118-jw-adaptive-reuse/`. In the app choose **Open toolkit design** and select a baseline. For the portable project file use **Open project** instead. Its two **After** scenarios show the transformation outputs.

1. Select the entrance (#1). In **Analyse → Node** run **01 Spatial depth (BFS)**.
2. In **Analyse → Network** run **02 Reuse potential**. Read the total available area, the node values and the selected rooms.
3. In **Transform** run **03 Adaptive transformation**. Preview on a baseline. Use **Discard** to keep it unchanged, or duplicate the baseline before **Apply**.
4. Compare **Data → Nodes → Proposed use** for A. Compare floor plans, the 3D view with roofs off and the graph for B. Check the deepest rooms again.

## Baseline and result checks

| Design | Depth from entrance | Available ground area | Intervention | Depth after |
| --- | --- | --- | --- | --- |
| A · Cellular office | 3 steps to #6 and #10 | 18 + 18 = 36 m² | L1. #6 bedroom, #10 living room in Proposed use | 3 steps, same graph |
| B · Double-height studio | 3 steps to #6 and #8 | 108 − 99 = 9 m² in #3 | L3. Insert two upper rooms and a stair | 6 steps to #10 bedroom |

In B, work remains in three connected zones at ground level (#3, #11, #12). Their areas are 36 + 27 + 36 = 99 m². #13 reserves a 9 m² stair footprint. Its upper landing #14 is separate from the 36 m² of housing. The route to the bedroom runs through the studio. This matters if the studio closes at night.

The files in `designs/` contain the two original layouts. See `algorithms/README.md` for decision rules and limitations.

## Functions

| ID | Function | Colour | Window fraction |
| --- | --- | --- | ---: |
| `entrance` | Entrance | #D6A33B | 0.45 |
| `circulation` | Circulation | #A8B3BA | 0.18 |
| `office` | Office | #456E9C | 0.42 |
| `studio` | Open studio | #2C8586 | 0.55 |
| `meeting` | Meeting room | #8063A5 | 0.38 |
| `kitchen` | Kitchen | #BB7050 | 0.3 |
| `bathroom` | Bathroom | #74BAD6 | 0.1 |
| `living` | Living room | #769D53 | 0.45 |
| `bedroom` | Bedroom | #C86075 | 0.35 |
| `stair` | Stair zone | #8D6947 | 0.2 |

Window fractions control the model appearance. They do not establish actual glazing or daylight compliance.

## Room data

| Field | Type | How to enter it |
| --- | --- | --- |
| `useRate` | Number, 0 to 100 | Occupied hours divided by observed working hours, as a percentage. An empty field means unknown. |
| `retainArea` | Number, 0 or more | Square metres to retain for the existing activity. Zero permits full release. An empty field leaves the requirement undecided. |
| `allowMezzanine` | Boolean | Off by default. Enable only for a volume to study. This does not verify structure or headroom. |
| `proposedUse` | Choice | Start at Unchanged. A whole-room proposal can record Bedroom or Living room while keeping the existing Function. |

These fields have the same definitions for all Functions. Use the built-in room dimensions for geometry. Each plan cell measures 3 m by 3 m and a vertical cell represents 3 m. Built-in edges use access or open. No additional edge fields are required.

## Verification in the course repository

```sh
npm run check:toolkit -- -t u118-jw-adaptive-reuse
npm run typecheck
```
