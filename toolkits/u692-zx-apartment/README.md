# u692-zx-apartment — small family apartments

**What it is for:** small family apartments: bedrooms, a kitchen, a bathroom, a balcony, a living room and a garage arranged around an entrance and its corridors (circulation). The toolkit checks whether every Bedroom is quiet and private: not exposed to noise from the Living room, Kitchen or Garage, and reachable from the Entrance or a Circulation room without walking through another room. It can also propose the missing door from the Entrance or a Circulation room.

**Toolkit name:** `u692-zx-apartment` (the folder name). Open the app with `?toolkit=u692-zx-apartment`.

## Functions (`functions/`)

| id | label | colour | window fraction | own defaults |
|---|---|---|---|---|
| `bedroom` | Bedroom | `#4f7cc0` | 0.35 | beds 1 |
| `kitchen` | Kitchen | `#d4623b` | 0.4 | has a window: yes |
| `bathroom` | Bathroom | `#5fb3b3` | 0.15 | has a bathtub: no |
| `living-room` | Living room | `#e8a33d` | 0.5 | seats 4 |
| `balcony` | Balcony | `#7cb85a` | 0.9 | faces south: no |
| `entrance` | Entrance | `#9b9a8f` | 0.1 | has storage: yes |
| `circulation` | Circulation (a corridor, hall or landing) | `#c9b99a` | 0.2 | — |
| `garage` | Garage | `#5a5a66` | 0.05 | car spaces 1 |

## Custom attributes (`toolkit.ts`)

Every room has every attribute; only the Function it belongs to gives it a default.

| key | kind | meaning |
|---|---|---|
| `beds` | number ≥ 0 | number of beds in a Bedroom |
| `hasWindow` | yes/no | whether a Kitchen has a window |
| `hasBathtub` | yes/no | whether a Bathroom has a bathtub |
| `seats` | number ≥ 0 | number of seats in a Living room |
| `facesSouth` | yes/no | whether a Balcony faces south |
| `hasStorage` | yes/no | whether an Entrance has storage |
| `carSpaces` | number ≥ 0 | number of car spaces in a Garage (shown as "Car spaces") |

## Algorithms (`algorithms/`)

- **Quiet bedrooms** (analysis, Analyse › Network): checks every Bedroom for two problems and highlights the Bedrooms that have one; the text names the room that causes it.
  1. *Noise*: the Bedroom touches a Living room, Kitchen or Garage through a door (Access), an opening (Open), a shared wall, or because that room is directly above or below it.
  2. *Inner room*: the Bedroom has no door or opening to an Entrance or Circulation room but is joined to a Living room, Kitchen or Garage, so you reach it by walking through that room. Walking through an Entrance or Circulation room is fine.
- **Doors to the entrance** (transform): for every inner-room Bedroom that already shares a wall with an Entrance or a Circulation room, proposes a new door (Access) between them. Inner Bedrooms with no Entrance or Circulation room next to them are left alone (the summary counts them).
- **Steps from a room** (analysis, Analyse › Node): a breadth-first search (BFS) from the selected room along every relationship (Access or Open). Every room is coloured by how many steps it is from that room (a colour gradient); rooms that cannot be reached show no value. The text names the deepest room(s) with their step count and says how many rooms cannot be reached.

The rules for a noisy room, a way in (Entrance or Circulation) and an inner room are in `lib/bedrooms.ts`, shared by Quiet bedrooms and Doors to the entrance so they always agree.

## Designs (`designs/`)

I draw my designs in the app and add them here (see `designs/README.md`).

- **Design A: one-storey family flat** (`u692-zx-design-a.json`): 8 rooms on one level around an Entrance, joined by 7 relationships.
  - Entrance 1 leads to Living room 2, Bathroom 4, and Bedrooms 5 and 8.
  - Living room 2 opens to Kitchen 3 and leads to Bedroom 6 and Balcony 7.
  - It uses 6 of the 8 Functions (no Circulation, no Garage).
- **Design B: two-storey family apartment** (`u692-zx-design-b.json`): 17 rooms on two levels, joined by 18 relationships. It uses all 8 Functions.
  - *Ground floor:* Entrance 7, Garage 10, Circulation 3 and 17, Living room 1, Kitchen 4, Bedrooms 2, 6 and 9, Bathrooms 5 and 8. Bedroom 2 opens off Living room 1.
  - *Upper floor:* Living room 11, Circulation 15, Bedrooms 13 and 14, Bathroom 12, Balcony 16.

Open either one with **Open toolkit design…** › *Toolkit: u692-zx-apartment*. `npm run check:toolkit` checks both designs, but runs the algorithms only on the first one (Design A), because `toolkit.ts` sets no `defaultDesign`.

## How to try it

1. `npm run check:toolkit -- -t u692-zx-apartment`
2. `npm run dev`, open `http://localhost:5173/?toolkit=u692-zx-apartment` and **Create project**.
3. Draw a row on one level: Living room, Bedroom, Entrance (each one cell, side by side). Join the Living room and the Bedroom with an Access edge, and the Living room and the Entrance with another.
4. Analyse › Network › **Quiet bedrooms**: the Bedroom lights up, with noise from the Living room (door) and inner room, reached through the Living room.
5. Transform › **Doors to the entrance** › Run › Apply: a new door joins the Entrance and the Bedroom. Run **Quiet bedrooms** again: only the noise problem is left.
6. Select the Entrance, then Analyse › Node › **Steps from a room**: the Entrance is 0, the Living room and Bedroom 1 step. Add a Bathroom with no edge and run it again: it shows no value and the text says 1 room cannot be reached.
7. Put a Circulation room between the Entrance and a new Bedroom (Access edges Entrance–Circulation–Bedroom): **Quiet bedrooms** does not call that Bedroom an inner room. Join a Bedroom only to a Garage instead: it is an inner room, reached through the Garage.
