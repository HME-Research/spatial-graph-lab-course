# u606-ah-branch

Explore room-by-room natural ventilation potential in a house or school. Habitable rooms, kitchens, bathrooms, circulation spaces and service spaces start with one openable window on each of their four walls. Outdoor spaces are excluded.

## Edit a room's windows

Select the room and edit **Properties → Openable windows by wall**. The starting value is `Default: N, E, S, W`. Replace it with one compass letter per openable external window. Delete a letter to remove a window, repeat a letter to add another on the same wall, or enter `none` for zero windows. Use `?` for a window whose wall is unknown. North is +y and east is +x.

The default represents a starting assumption. Edit the record to match the external walls in your drawing, including deleting entries for shared internal walls. These edits update the ventilation analyses. The Student API controls 3D glazing through a Function's window fraction and does not expose individual window geometry.

| Windows in one room | Natural ventilation | Cross-ventilation |
|---|---|---|
| `none` | No | No |
| `N`, `N, N` or `N, E` | Yes | No |
| `N, S` or `E, W` | Yes | Yes |

## Try it

Run `npm run dev`, open `http://localhost:5173/?toolkit=u606-ah-branch`, choose **Create project**, and draw a room.

- **Analyse → Network → Natural ventilation analysis** checks every indoor room for at least one recorded window, regardless of occupancy.
- **Analyse → Network → Cross-ventilation analysis** highlights each room with a north–south or east–west pair. Connecting a room with only a north window to another with only a south window gives both rooms natural ventilation only.
- **Transform → Ventilation optimisation** previews adding one or two windows to complete a pair in one room. Try `N` in an isolated room and look for a south window in the preview. Choose **Apply** or **Discard**. The transform skips ambiguous façade exposure and incomplete earlier surveys.

Older window counts, orientations and bathroom window records are read when the room uses its starting layout. An edited wall list takes precedence. Use **Openable windows by wall** for all new edits. Create a project with the updated toolkit to get the new field.

## Other room properties

| Function (saved ID) | Colour | Glazing fraction | Other starting values |
|---|---|---:|---|
| Habitable room (`room`) | #4f7cc0 | 0.35 | 2 occupants |
| Kitchen (`kitchen`) | #cb873f | 0.25 | Mechanical ventilation off |
| Bathroom (`bathroom`) | #5f999d | 0.15 | Mechanical ventilation off |
| Circulation space (`circulation`) | #9b9a8f | 0.10 | 0 occupants, 3 m wide, 3 m long, allows airflow |
| Service space (`service`) | #887599 | 0.10 | Four starting windows |
| Outdoor space (`outdoor`) | #679862 | 0 | Bearing unknown, exposed to exterior air |

Occupancy, mechanical ventilation, circulation dimensions, outdoor exposure and connection airflow settings remain available for documenting designs. The two ventilation results depend on the room's recorded windows. They indicate layout potential without estimating airflow rates.

The `designs/` folder explains how to add a drawing for **Open toolkit design…**.
