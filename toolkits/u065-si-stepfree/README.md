# u065-si-stepfree — Step-free mixed-use toolkit

**Building type:** mixed-use buildings with homes and small offices (a ground-floor flat; an office with a flat above).

**Design question:** can everyone, including wheelchair users, reach the rooms they need, and where does the building stop them?

## Functions

Residential: Entrance, Hall / Landing, Living, Kitchen, Bedroom, Bathroom, Study, Storage, Terrace.
Office: Reception, Open Office, Meeting Room, Accessible WC, Plant Room.
Vertical: Stair.

## Custom attributes

| Attribute | On | Type | Meaning |
|---|---|---|---|
| Name (`roomName`) | rooms | text | A readable room name for the Data table. |
| Access need (`accessNeed`) | rooms | yes / no | Must a wheelchair user be able to reach this room? Each Function gives a default. |
| Step-free (`stepFree`) | relationships | yes / no | Can you pass between the two rooms without a step, threshold or stair? |

## Designs

- `u065-si-design-a` — two-bed ground-floor flat, 8 rooms, one floor.

## Try it

`npm run dev`, open `http://localhost:5173/?toolkit=u065-si-stepfree`, then **Open toolkit design…** and choose Design A.
