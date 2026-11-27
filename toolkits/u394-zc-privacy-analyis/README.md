# Family house privacy

This toolkit explores how rooms in a small family house connect and how privacy changes from public spaces to private spaces. Each room has a privacy level from 1 (most public) to 5 (most private); its Function supplies the starting value, which can be changed for an individual room.

**Toolkit name:** `u394-zc-privacy-analyis`. Open the app with `?toolkit=u394-zc-privacy-analyis`.

## Functions (`functions/`)

| id | label | colour | window fraction | own default |
|---|---|---|---:|---:|
| `entrance` | Entrance | `#c58b52` | 0.15 | privacyLevel 1 |
| `living` | Living | `#e5b75c` | 0.65 | privacyLevel 2 |
| `kitchen` | Kitchen | `#d98555` | 0.4 | privacyLevel 2 |
| `balcony` | Balcony | `#73a987` | 0.75 | privacyLevel 2 |
| `circulation` | Circulation | `#9b8ab8` | 0.1 | privacyLevel 3 |
| `bedroom` | Bedroom | `#6688b8` | 0.35 | privacyLevel 4 |
| `bathroom` | Bathroom | `#62a8b0` | 0.15 | privacyLevel 5 |

## Custom attributes (`toolkit.ts`)

| key | kind | meaning |
|---|---|---|
| `privacyLevel` | number, 1–5 | How private the room is: 1 is most public and 5 is most private. |

## Algorithms (`algorithms/`)

- **Privacy levels** (design analysis, Analyse › Network): shows each room's `privacyLevel` as a colour value and reports rooms with missing scores.
- **Abrupt privacy transitions** (design analysis, Analyse › Network): highlights connected room pairs whose privacy scores differ by 2 or more.

## Designs (`designs/`)

The folder contains only `README.md`. Draw designs in the app and add them here later.

## How to try it

1. Run `npm run check:toolkit -- -t u394-zc-privacy-analyis`.
2. Run `npm run dev`, then open `http://localhost:5173/?toolkit=u394-zc-privacy-analyis` and choose **Create project**.
3. Add rooms and relationships, then run **Privacy levels** or **Abrupt privacy transitions** in **Analyse › Network**.
