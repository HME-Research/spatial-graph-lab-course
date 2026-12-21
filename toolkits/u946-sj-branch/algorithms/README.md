# Spatial resilience algorithms

1. **Analyse > Node > Spatial depth (BFS)** counts the fewest connections from the selected room.
2. **Analyse > Network > Critical spaces** measures how many other rooms each single closure cuts off from the entrance.
3. **Transform > Add best bypass** previews the single eligible doorway that reduces total loss the most. Apply adds one Access edge.

The analyses and transformation share the routing functions in `../lib/routes.ts`. Each closure and each possible doorway is evaluated independently.
