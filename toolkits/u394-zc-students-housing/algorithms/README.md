# algorithms/

`room-network-depth.ts` runs breadth-first search from the room selected in **Analyse �?Node**. It colours each reachable room by its number of connections from the start, highlights the farthest room or rooms, and reports how many rooms are unreachable.

`noise-conflict-map.ts` reads each room's Function and numeric noise rating from 1 to 5. It shows each rating as a node value on the graph, compares the ratings at both ends of every relationship and highlights all connections with the largest difference.

`circulation-bottleneck-map.ts` shows how many remaining room pairs lose their route when each room is removed. It highlights rooms with a non-zero impact and connections that split a connected group when removed.

`functional-adjacency-map.ts` reports a compact Function-to-Function connection matrix. It checks kitchen-to-living connections, bathroom access through bedrooms or circulation, and direct bedroom connections to kitchens or living rooms.

`privacy-gradient-map.ts` displays privacy values on rooms (shared = 1, semi-private = 2, private = 3) and highlights direct room connections that skip a level, such as shared-to-private.

`soften-privacy-transitions.ts` changes each shared room directly connected to a private room to semi-private. This creates a one-level transition in the privacy map without moving rooms or changing their Functions.

`bedroom-area-rebalance.ts` requests a 1.5 m boundary shift into each eligible bathroom that shares a full side with a directly connected bedroom. It keeps bathrooms at least 4.5 m², allows one shift per room, and reports skipped pairs. The app may still report that a requested shift cannot be built when another building condition prevents it.
