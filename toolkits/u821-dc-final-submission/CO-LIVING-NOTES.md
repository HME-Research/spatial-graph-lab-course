# Co-living report notes — Design B

## Transformation X: two-storey limitation

The current Collective Circulation Optimisation requires bedrooms to connect through their local hallway. It can add missing hallway access doors and reposition rooms while preserving existing edges, room areas and floors. It does not yet search for new stair-to-living-room connections.

On Design B, the original upper-floor route to the ground-floor communal living room is: bedroom → upper hallway (#18) → upper stair (#12) → ground stair (#11) → ground hallway (#9) → living room (#2). This is five graph steps, even when the geometry is improved.

Proposed extension: test a direct Access edge between ground stair hall #11 and living room #2 when a shared wall can be achieved. Re-evaluate BFS depth, metric distance and privacy before accepting the change. This could reduce upper-floor routes to four steps. This extension is proposed, not yet implemented or verified.

## Observed invalid edge after repositioning

The Design B screenshot shows an unresolved Access edge between hallway #9 and bedroom #5. Collective Accessibility correctly excludes unresolved links, so that bedroom may have no permitted route.

Although the rooms appear to share a wall, the app can retain a previously selected door face that is no longer available after room repositioning. The actual cause should be verified using the edge's resolution message or an exported project containing facePreferences. The Student API does not expose these stored preferences for editing.

For a valid after-design, inspect the error, re-create the Access edge on a valid shared wall if needed, then rerun the analysis. Record manual corrections separately from the transformation operations. Do not use an unresolved after-design as final verification.
