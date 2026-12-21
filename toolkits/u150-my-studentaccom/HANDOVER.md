# Handover: u150-my-studentaccom (for the next AI agent)

Notes from the first working session (27 November 2026) so another coding agent can review the work and carry on. The student's own summary for the tutor is `README.md` in this folder; this file is the agent's view: state, decisions, verification and open issues. The app ignores this file.

**Read first:** `AGENTS.md` (repository root) and `lab/docs/ai-kit/toolkit/PROMPT.md`. The student is an architecture student and a beginner in git and programming: plain English, short steps, show real command output. They often type git commands one at a time and expect you to run them; push only their branch, and only when they ask.

## 0. Update, 20 December 2026 (final submission)

- Added Function `lift-lobby`, room attribute `privacy` (default per Function), relationship attribute `closedOff`, `lib/bfs.ts`, and the algorithms `breadth-first-search`, `exposed-private-rooms` and `protect-private-rooms`. `README.md` describes them.
- The Student API has no operation that deletes an edge, so the transform sets `closedOff` to true and all three algorithms skip such doors. The plan and 3D views still draw the door.
- Tested with hand-worked layouts outside the repository and in the running app on a temporary design (deleted). Still to do: Designs A and B, then repeat the checks on them.
- Generate flat now also adds a Lift lobby north of the Entrance; the last north Bedroom–Ensuite pair is flipped so that Bedroom touches the lobby (on a both-sides flat the lobby is 2 cells wide to reach it). Ensuite check was removed at the student's request (section 2 still describes it as it was).
- `lib/privacy.ts` holds the privacy test; Exposed private rooms shows it and Protect private rooms acts on it, then reruns it and reports before/after counts.
- The Laundry (Function `laundry` and the generated room) was removed at the student's request. Sections 2 and 3 still describe the earlier version with it.

## 1. Identity and git state

| What | Value |
|---|---|
| Name tag | `u150-my` |
| Toolkit name = folder = `name` in `toolkit.ts` | `u150-my-studentaccom` |
| Branch (pushed, up to date with GitHub at the end of the session) | `toolkit/u150-my` |
| Last toolkit commit | `394c584 fix(u150-my-studentaccom): toolkit name is exactly the folder name` |
| Course update merged | `origin/main` at `5363995` (merge `a98ed41`), no conflicts |
| Try it | `npm run dev`, then `http://localhost:5173/?toolkit=u150-my-studentaccom` |

**Branch history.** The student first made `toolkit/u150-my-skillsbranch` (pushed with only an empty start commit) and later renamed the toolkit. This session then worked on a local branch, `toolkit/u150-my-studentaccom`, which was never pushed. After the course update ("one branch per student, `toolkit/<name-tag>`") it was renamed with `git branch -m` to `toolkit/u150-my` and pushed. **`toolkit/u150-my-skillsbranch` is still on GitHub**: do not delete it; the student was told to ask the tutor.

**Git identity is not configured** on this computer (`git config user.email` is empty), so the commits carry an address git made up from the computer's name. The student was shown `git config --global user.name/user.email` but has not run them. Do not amend or rewrite pushed commits; it only matters for future commits.

`npm ci` has been run (node_modules present). `.DS_Store` files are ignored by `.gitignore`.

## 2. What the toolkit contains

**Idea:** standard student accommodation: private Bedrooms, each with its own Ensuite, off a Hallway that also leads to an open-plan Living room and Dining kitchen and a Laundry, entered through an Entrance. Every room has a wall to the outside.

**Functions** (`functions/`, one `defineFunction` per file; each repeats `beds` to give its own default):

| id | label | colour | windowFraction | beds |
|---|---|---|---:|---:|
| `bedroom` | Bedroom | `#5b8fd1` | 0.35 | 1 |
| `ensuite` | Ensuite | `#7fc6c2` | 0.10 | 0 |
| `living-room` | Living room | `#e8a33d` | 0.60 | 0 |
| `dining-kitchen` | Dining kitchen | `#d9694a` | 0.50 | 0 |
| `laundry` | Laundry | `#9b9a8f` | 0.10 | 0 |
| `entrance` | Entrance | `#c96fa8` | 0.30 | 0 |
| `hallway` | Hallway | `#b9b4a6` | 0.10 | 0 |

**Custom attribute** (`toolkit.ts`): `beds`, number ≥ 0, default 0. The student did not ask for attributes; the agent chose this one and told them. Ids and keys are stored in designs: add new ones, never rename.

**Algorithms** (`algorithms/`):

- `ensuite-check.ts`, **Ensuite check**: `defineDesignAnalysis`, `inputs: []` (Analyse › Network), `uses.functions: ['bedroom', 'ensuite']`. A Bedroom "has" an Ensuite when any relationship joins them (touching not required). Highlights Bedrooms with 0 or more than 1 Ensuite and Ensuites with 0 or more than 1 Bedroom; `value` = number of problem rooms. Counting a shared Ensuite as a problem was the agent's choice ("an ensuite for each room").
- `daylight-check.ts`, **Daylight check**: `defineDesignAnalysis`, no `uses` (Any project). Highlights rooms whose `ctx.metrics.value('has-exterior-facade', id)` is not `true`.
- `generate-flat.ts`, **Generate flat**: `defineSpatialAlgorithm` (Transform) that adds a whole flat with `add-node` / `add-edge` operations (refs, never ids). Details in section 3.

`designs/` holds only its README: **the student draws the designs**. No `defaultDesign`, no `assets/`.

## 3. Generate flat: the rules the student asked for

These must stay true for **every** parameter combination (the student said "regardless of the number of rooms or any factors"):

1. **Circulation:** Entrance → Hallway (access); the Hallway gives access to every Bedroom, the Living room and the Laundry; Living room ↔ Dining kitchen is `open` (open plan); each Bedroom ↔ its own Ensuite (access). No Bedroom opens off the Living room or the kitchen.
2. **Daylight:** every generated room has at least one wall (±x / ±y face) facing an empty cell.
3. **Living room : Dining kitchen = 2 : 1** by default (same depth; widths 2 and 1).
4. **No overlap with the student's rooms:** the flat starts at `x = (max over rooms of position.x + size.x) + 1`, or 0 in an empty design.
5. Every relationship joins rooms that touch, so it is built directly (no connectors).

Layout (one letter = one 3 × 3 m cell, `·` outside, north at the top):

```
default: 6 bedrooms, one side         5 bedrooms, both sides, Bedroom 2 × 2
KLLBEBEBEBEBEBE·                      KLLBB·BB·BB···
KLLHHHHHHHHHHHHX                      KLLBBEBBEBBEU·
··············U·                      KLLHHHHHHHHHHX
                                      KLLBBEBBE·····
                                      KLLBB·BB······
```

K Dining kitchen, L Living room, H Hallway, X Entrance, B Bedroom, E Ensuite, U Laundry.

- One side: Hallway on row y = 1, Bedroom + Ensuite pairs north of it, Laundry south of the last Hallway cell.
- Both sides: Hallway on row y = bedroomDepth, pairs north (odd bedrooms) and south (even), Laundry north of the last cell.
- An Ensuite is always 1 cell deep and sits right beside its Bedroom, on the Hallway (the `·` notches behind deeper Bedrooms are deliberate light wells).
- **Hallway pieces:** a room may be at most 32 cells long, so a long Hallway is split **between pairs** into several `hallway` rooms chained by access edges. On the both-sides layout **every** piece ends in one extra "window" cell with no room to its south, so each piece keeps an outside wall. (Splitting at fixed 32-cell steps was tried first and failed the daylight rule.)

Parameters (cells, 1 cell = 3 m): `bedrooms` 1–16 (6), `layout` `one-side` | `both-sides` (`one-side`), `bedroomWidth` 1–4 (1), `bedroomDepth` 1–4 (1), `ensuiteWidth` 1–2 (1), `kitchenWidth` 1–4 (1), `livingWidth` 1–8 (2), `biggerBedrooms` boolean (true). `biggerBedrooms` adds `boundaryShift: 'toward-target'` on each Bedroom → Ensuite edge, so the shared wall moves 1.5 m into the Ensuite (the Ensuite's whole 1-cell side is shared, which is what the app needs to apply it).

## 4. How the work was verified (repeat this after changes)

1. `npm run check:toolkit -- -t u150-my-studentaccom` must end with `PASSED: …` (read the last line), and `npm run typecheck` must print no errors. Both passed at `394c584`.
2. **With no design, the check does not run the algorithms** (it prints a Note). To make it run them, temporarily add a design to `designs/` (for example `zz-temp.json`), run the check, then **delete it before committing**:
   - the blank design **Create project** makes: `nodes: []`, `edges: []`, with `settings` copied from `lab/app/document/examples/house.json`;
   - a design that already has a few rooms (to test the placement beside them).

   To try other parameter values, temporarily change the defaults in `generate-flat.ts`, run the check, and restore the file from a backup copy (`cmp` it).
3. **A scratch harness** (in the session's temporary folder, not in the repository) copied `generate-flat.ts` and `functions/`, replaced the `@student-api` import with a stub (`defineSpatialAlgorithm = d => d`), ran it under Node 24 (it runs `.ts` directly), simulated the cells and checked rules 1–5 plus room sizes 1–32. It covered 18,432 combinations (all bedroom counts, layouts, bedroom 1–4 × 1–4, ensuite 1–2, kitchen 1/2/4, living 1/2/8, with and without existing rooms): 0 problems. Rebuild it the same way if the generator changes; keep it outside the repository.

## 5. Open issues and decisions

- **Generate flat does nothing in a brand-new empty project (not fixed).** The student reports that it only works after they add a first room. The generator runs correctly on an exact copy of the blank design (check passed), so the cause is in the app's Run / Apply path for a new project (`lab/app/session/TransformPanel.tsx`, `lab/app/session/algorithmSession.ts` `applyPreviewV2`, `lab/app/App.tsx` `onApplyPreview`), which an agent must not change. Still missing: the exact symptom (is Run disabled? does a preview appear? what message after Apply?). Ask the student for it; if it is an app bug, help them write a short report for the tutor. Workaround: add one room, Generate flat, then delete the room.
- **`toolkit.ts` must keep exactly that file name.** The student asked twice to rename it to `u150-my-studentaccom.ts`; once it was renamed (probably in Finder) and the check failed with "has no toolkit.ts directly inside it". It was renamed back, and the request was declined with the reason. The README now says so. The course update later required `name: 'u150-my-studentaccom'` inside it, which is done.
- **Shared rooms do not grow with the number of bedrooms.** Living room and Dining kitchen are 1 and 2 cells wide by default (36 m² + 18 m² on the one-side layout) whatever the bedroom count; the student can raise them with the width parameters. Ask before making them grow automatically.
- **Laundry position** (beside the last Hallway cell) was the agent's choice; the student did not specify it.
- Ensuites have a small window (0.1) so they get some daylight but stay private.

## 6. Likely next steps

1. Get the exact empty-project symptom and resolve or report it.
2. The student draws a design in the app (or generates one), exports it, and adds it as `designs/<name>.json` (see `designs/README.md`). After that, `check:toolkit` runs every algorithm on it.
3. Any change: edit only this folder, verify as in section 4, `git add toolkits/u150-my-studentaccom`, `git commit -m "feat(u150-my-studentaccom): …"`, and push only `toolkit/u150-my` when the student asks.
