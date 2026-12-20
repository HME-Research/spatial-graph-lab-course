import { bfs, type RoomGraph } from './bfs';

// Pass resolved room attributes for either the existing or a proposed layout.
type PrivacyGraph = {
  nodes: readonly { id: number; function: string; custom: Readonly<Record<string, unknown>> }[];
  edges: RoomGraph['edges'];
};

// Keep the calculation independent of the app's labels and colours.
export function checkPrivacy(design: PrivacyGraph) {
  const entrances = design.nodes.filter(room => room.function === 'entrance');
  if (entrances.length !== 1) return { entranceCount: entrances.length } as const;
  const start = entrances[0]!.id;

  // Separate missing connections from routes that depend on private rooms.
  const baseline = bfs(design, start);
  const unreachable = new Set<number>();
  const destinations = new Set<number>();
  const privateRooms = new Set<number>();
  for (const { id, custom } of design.nodes) {
    if (id === start) continue;
    if (!baseline.has(id)) unreachable.add(id);
    else if (custom.requiresIndependentAccess === true) destinations.add(id);
    if (custom.isPrivate === true) privateRooms.add(id);
  }

  // A private destination may be entered, but no other private room may be crossed.
  const affected = new Set<number>();
  for (const target of destinations) {
    const blocked = new Set(privateRooms);
    blocked.delete(target);
    if (!bfs(design, start, blocked).has(target)) affected.add(target);
  }

  // Removing one room identifies exactly which destinations depend on that room.
  const transit = new Map<number, number[]>();
  for (const room of privateRooms) {
    const remaining = bfs(design, start, room);
    const lost = [...destinations].filter(id => id !== room && !remaining.has(id));
    if (lost.length) transit.set(room, lost);
  }

  // Some destinations require private transit but have several alternative routes.
  const explained = new Set([...transit.values()].flat());
  const alternatives = [...affected].filter(id => !explained.has(id));
  return { entranceCount: 1, affected, transit, alternatives, unreachable } as const;
}
