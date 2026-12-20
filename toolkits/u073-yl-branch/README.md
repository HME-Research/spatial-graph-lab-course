# Student Flat | Privacy and circulation

Can residents reach shared rooms from the entrance without crossing a private room?

Use one public entrance. Hall, kitchen and living room default to shared. Bedrooms and bathrooms default to private. Each Access or Open edge is one bidirectional step. These are circulation assumptions, not measures of visibility or acoustic privacy.

1. Select the entrance and run BFS - Room depth. Record all tied maximum depths and any unreachable rooms.
2. Run Privacy conflict check under Network. A highlighted shared destination is reachable normally but unreachable when private rooms are excluded. Disconnected destinations are reported separately.
3. Run Add privacy bypass. Preview and compare each suggested door with the plan before applying. Targets and then sources are considered by ascending ID. Only same-floor rooms sharing a face qualify. Each proposal is checked before looking for another. This greedy rule does not guarantee a minimum door count or structural feasibility.
4. Apply, rerun both analyses and compare the same views. The original private route can remain available. Export each original project before applying changes.

## Additional exercises

The toolkit also includes Count beds, Assign two beds and Shared seating check. The report focuses on the three routing algorithms above.
