# u606-ah-branch

Explore natural ventilation potential in a house or school. Each node represents a space. Use a Habitable room for a bedroom or classroom and set its occupancy in Properties.

| Function (saved ID) | Colour | Window fraction | Function defaults |
|---|---|---:|---|
| Habitable room (`room`) | #4f7cc0 | 0.35 | 2 people, 0 openable windows |
| Kitchen (`kitchen`) | #cb873f | 0.25 | 0 windows, mechanical ventilation off |
| Bathroom (`bathroom`) | #5f999d | 0.15 | Window absent, bearing unknown, mechanical ventilation off |
| Circulation space (`circulation`) | #9b9a8f | 0.10 | 0 people, 3 m wide, 3 m long, allows airflow |
| Service space (`service`) | #887599 | 0.10 | 0 windows |
| Outdoor space (`outdoor`) | #679862 | 0 | Bearing unknown, exposed to exterior air |

## What to record

- `occupancy` is the number of people using a space. Set it above zero wherever people should be included in the direct-window check.
- `openableWindows` is a whole-number count of openable **external** windows. Enter their distinct bearings in `windowOrientations`, e.g. `N, W`. Use N (+y), E (+x), S (−y), W (−x). The analysis trusts your survey. A positive count with an unknown bearing can establish direct access. A through-path needs known bearings, up to the window count.
- Bathrooms use `hasOpenableWindow` (yes/no) and `windowOrientation` (one bearing). Kitchens and bathrooms record `mechanicalVentilation` (yes/no) separately. Glazing fractions describe appearance.
- Circulation `width` and `length` record dimensions in metres. `allowsAirflow` switches passage through a circulation space on or off. Draw the actual geometry using the app's room size.
- An outdoor endpoint needs `exposed` (yes/no), an `orientation` (bearing), and an airflow connection. A sheltered outdoor space cannot supply a route.
- The edge field `airflow` defaults to **By relationship**. Open connections pass air, and access doors require an explicit **Passes air** setting. **Blocked** closes either relationship. Unresolved connections are excluded. Adjacent spaces need an airflow connection to exchange air.

## Try it

Run `npm run dev`, open `http://localhost:5173/?toolkit=u606-ah-branch` and choose **Create project**. Draw a classroom, a corridor and a second classroom in a row. Give the first classroom one north-facing external window and the second one south-facing external window. Connect each classroom to the corridor with an open relationship.

1. **Analyse → Network → Natural ventilation analysis** colours occupied rooms by direct window access and highlights those missing a window. Both classrooms should have direct access.
2. **Analyse → Network → Cross-ventilation analysis** colours each indoor space and highlights representative paths. The two classrooms and corridor should all have cross-ventilation potential. Block either connection and rerun. The classrooms should become single-sided and the corridor limited. A single-sided result means a recorded local opening or an airflow connection to exposed outdoors with no confirmed through-path.
3. **Transform → Ventilation optimisation** previews one room at a time. It tries one edit before a pair, starting with rooms lacking recorded windows. It can record new external windows on exposed walls or add open connections across shared vertical walls. It tests each proposal with the same breadth-first path search. Inspect the preview, choose **Apply** or **Discard**, then rerun the analysis. If a generated corridor makes wall exposure ambiguous, the transform skips window proposals for that room.

The paths indicate a layout's potential. The model does not calculate wind pressure, air changes, or indoor air quality. Window proposals update the opening schedule in Properties. You decide the detailed façade design.

The `designs/` folder has instructions for adding your own drawing. Saved designs appear in **Open toolkit design…**.
