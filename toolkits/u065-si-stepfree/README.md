# u065-si-stepfree — Step-free mixed-use toolkit

**Building type:** mixed-use buildings with homes and workplaces (a ground-floor flat; a courtyard office building).

**Design question:** can everyone, including wheelchair users, reach the rooms they need, and where does the building stop them?

## Functions

Residential: Entrance, Hall / Landing, Living, Kitchen, Bedroom, Bathroom, Study, Storage, Terrace.
Office: Reception, Open Office, Meeting Room, Accessible WC, Plant Room.
Shared and other uses: Courtyard (open air), Café, Library, Studio, Seminar Room.
Vertical: Stair.

## Custom attributes

| Attribute | On | Type | Meaning |
|---|---|---|---|
| Name (`roomName`) | rooms | text | A readable room name for the Data table. |
| Access need (`accessNeed`) | rooms | yes / no | Must a wheelchair user be able to reach this room? Each Function gives a default. |
| Step-free (`stepFree`) | relationships | yes / no | Can you pass between the two rooms without a step, threshold or stair? |

## Algorithms

| Algorithm | Where in the app | What it does |
|---|---|---|
| BFS: steps from a room | Analyse › Node | Select a start room: every room is coloured by its steps from it (unreachable rooms: no value); the text names the deepest room(s) and counts unreachable rooms. |
| Step-free reach | Analyse › Network | From the Entrance, follows only step-free relationships: rooms with an access need are marked reachable or blocked; blocked rooms are highlighted and listed. |
| Ramp the steps | Transform | Sets Step-free = yes on each same-floor step between a room reachable step-free and one that is not; skips steps that are not barriers; reports stairs. |

## Designs

- `u065-si-design-a` — two-bed ground-floor flat, 8 rooms, one floor.
- `u065-si-design-b` — two-storey office around an open courtyard, 18 rooms on a 5 x 5 grid; corridors wrap the courtyard so every room opens off a corridor; one stair; a plant room reached only by a roof hatch.

## Try it

`npm run dev`, open `http://localhost:5173/?toolkit=u065-si-stepfree`, then **Open toolkit design…** and choose Design A or Design B.
