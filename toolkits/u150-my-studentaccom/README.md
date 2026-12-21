# u150-my-studentaccom — student accommodation

**What it is for:** standard student accommodation: private Bedrooms, each with its own Ensuite, off a Hallway that also leads to a shared open-plan Living room and Dining kitchen, entered through an Entrance. Every room has a wall to the outside for daylight. A Lift lobby outside the flat, used by everyone in the building, leads to the front door.

**Design question:** can someone walk from the Lift lobby into a private room without passing through the flat's shared space first?

Another analysis checks that every room has an outside wall.

**Toolkit name:** `u150-my-studentaccom` (the folder name). Open the app with `?toolkit=u150-my-studentaccom`. The file `toolkit.ts` keeps exactly that name: the app looks for it in every toolkit folder.

## Functions (`functions/`)

| id | label | colour | window fraction | beds | privacy |
|---|---|---|---:|---:|---|
| `bedroom` | Bedroom | `#5b8fd1` | 0.35 | 1 | private |
| `ensuite` | Ensuite | `#7fc6c2` | 0.10 | 0 | private |
| `living-room` | Living room | `#e8a33d` | 0.60 | 0 | shared |
| `dining-kitchen` | Dining kitchen | `#d9694a` | 0.50 | 0 | shared |
| `entrance` | Entrance | `#c96fa8` | 0.30 | 0 | shared |
| `hallway` | Hallway | `#b9b4a6` | 0.10 | 0 | shared |
| `lift-lobby` | Lift lobby | `#5d6470` | 0.20 | 0 | communal |

## Custom attributes (`toolkit.ts`)

| key | on | kind | meaning |
|---|---|---|---|
| `privacy` | rooms | communal / shared / private | who uses the room: everyone in the building, only the students of this flat, or one student |
| `closedOff` | relationships | yes / no (default no) | yes = the door is blocked up and nobody can walk through it; the three main algorithms skip it |
| `beds` | rooms | number ≥ 0 | how many students sleep in the room (Bedroom 1, every other room 0) |

## Algorithms (`algorithms/`)

The three main algorithms (all three use the breadth-first search in `lib/bfs.ts`; the analysis and the transform also share the privacy test in `lib/privacy.ts`):

- **Steps from a room (BFS)** (design analysis, Analyse › Node): select a start room; every room shows how many doors away it is as a colour gradient. Rooms that cannot be reached show no value. The text names the deepest room(s) and says how many rooms cannot be reached.
- **Exposed private rooms** (design analysis, Analyse › Network): walks out from the communal rooms and stops at every shared room. Any private room it still reaches is exposed and is highlighted, with the door to blame. The big number is how many are exposed (0 = all protected).
- **Protect private rooms** (transform, Transform): runs the same privacy test as Exposed private rooms (`lib/privacy.ts`), so the analysis decides what is fixed. It closes off every door between a communal and a private room. If the private room then has no way in from the shared rooms, it first adds a door to a shared room beside it (Hallway, then Entrance, then any other). If there is none, it leaves the door alone and says so. A transform cannot delete a relationship in this app, so the door is marked `closedOff`: **the plan still draws it**; delete it by hand if you want it gone from the drawing. At the end it runs the test again on the changed design and reports the count before and after (after = 0 means fixed).

Also in the toolkit:

- **Daylight check** (design analysis, Analyse › Network, works in any project): highlights every room with no wall to the outside (the app's calculated value *has exterior façade*). The big number is how many rooms have none (0 = every room can get daylight).
- **Generate flat** (transform, Transform): draws a whole flat as rooms and relationships, to the right of any rooms already in the design (one empty cell between). For every number of bedrooms, both layouts and every room size:
  - **circulation:** Lift lobby → Entrance → Hallway (Access); the Hallway gives Access to every Bedroom and the Living room; the Living room and Dining kitchen are one open-plan space (Open); each Bedroom has its own Ensuite (Access);
  - **daylight:** every room has at least one wall to the outside. Each Bedroom and its Ensuite sit side by side along the Hallway, with their back wall outside. A Hallway longer than 32 cells (the app’s limit for one room) is made of several Hallway rooms joined by Access; with bedrooms on both sides, each piece ends in a cell with a window to the south.

  ```
  default: 6 bedrooms, one side        4 bedrooms, both sides
  K L L B E B E B E B E B E E B O      K L L B E E B O O
  K L L H H H H H H H H H H H H X      K L L H H H H H X
                                       K L L B E B E
  ```
  The last north Bedroom is always beside the Lift lobby.

  O Lift lobby (outside the front door), K Dining kitchen, L Living room, H Hallway, X Entrance, B Bedroom, E Ensuite; one letter = one 3 × 3 m cell.

  Parameters (sizes in cells, 1 cell = 3 m):
  - *Number of bedrooms*, 1–16 (default 6);
  - *Bedroom layout*, `one-side` (default) or `both-sides` of the Hallway;
  - *Bedroom width* 1–4 (default 1, along the Hallway) and *Bedroom depth* 1–4 (default 1, from the Hallway to the outside wall);
  - *Ensuite width* 1–2 (default 1; an Ensuite is always 1 cell deep);
  - *Dining kitchen width* 1–4 (default 1) and *Living room width* 1–8 (default 2): both are as deep as the flat, so by default the Living room is twice the Dining kitchen (2 : 1);
  - *Bigger bedrooms* (default on): asks each Bedroom–Ensuite wall to move 1.5 m into the Ensuite (a boundary shift), so the Bedroom gains the area the Ensuite loses (default sizes: Bedroom 13.5 m², Ensuite 4.5 m²).

  Every generated room can also be moved and resized afterwards in the app, like any room you draw.

## Designs (`designs/`)

None yet: draw them in the app and add them here (see `designs/README.md`).

## How to try it

1. `npm run check:toolkit -- -t u150-my-studentaccom` and `npm run typecheck`
2. `npm run dev`, open `http://localhost:5173/?toolkit=u150-my-studentaccom`, **Create project**
3. Transform › **Generate flat**: set the parameters, **Run**, look at the preview, **Apply**.
4. Analyse › Network › **Daylight check**: it shows 0 (every room has an outside wall). Draw a room that closes off a Bedroom's outside wall and run it again: that Bedroom is highlighted.
