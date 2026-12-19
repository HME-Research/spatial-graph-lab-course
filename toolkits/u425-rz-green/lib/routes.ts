type Room = { id: number, function: string };
type Link = { source: number, target: number, metres: unknown, stairs: unknown };
export type Platform = { id: number, usable: number, capacity: number };
export type Route = { home: number, distance: Map<number, number> };

export function survey(rooms: readonly Room[], links: Link[], stepFree: boolean) {
  const homes = rooms.filter(room => room.function === 'home').map(room => room.id);
  const routes: Route[] = [];
  // Each landing represents a measured junction. Homes are endpoints.
  const network = new Map(rooms.map(room => [room.id, new Map<number, number>()]));
  for (const link of links) {
    if (stepFree && typeof link.stairs !== 'boolean') return 'Record stair status for each link.';
    if (stepFree && link.stairs) continue;
    const length = link.metres;
    if (typeof length !== 'number' || length <= 0) return 'Enter positive lengths for all included links.';
    for (const [a,b] of [[link.source, link.target], [link.target, link.source]] as const) {
      const adjacent = network.get(a)!;
      adjacent.set(b, Math.min(length, adjacent.get(b) ?? Infinity));
    }
  }
  // Dijkstra settles the closest remaining junction first.
  for (const home of homes) {
    const distance = new Map([[home, 0]]);
    const pending = new Set(network.keys());
    while (pending.size) {
      let current: number | undefined;
      let best = Infinity;
      for (const id of pending) {
        const candidate = distance.get(id) ?? Infinity;
        if (candidate < best) { best = candidate; current = id; }
      }
      if (current === undefined) break;
      pending.delete(current);
      if (current !== home && homes.includes(current)) continue;
      for (const [next, length] of network.get(current)!) {
        if (best + length < (distance.get(next) ?? Infinity)) distance.set(next, best + length);
      }
    }
    routes.push({ home, distance });
  }
  return routes.length ? routes : 'Add a dwelling.';
}

export function assess(routes: Route[], gardens: Platform[], limit: number) {
  return routes.map(({ home, distance }) => {
    let nearest = Infinity;
    let area = 0;
    for (const garden of gardens) {
      if (!garden.usable) continue;
      const length = distance.get(garden.id) ?? Infinity;
      nearest = Math.min(nearest, length);
      if (length <= limit + 1e-8) area += garden.usable;
    }
    return { home, nearest, area: +area.toFixed(6) };
  });
}

export function platforms(rooms: readonly Room[], read: (id: number, key: string) => unknown) {
  const gardens: Platform[] = [];
  for (const room of rooms) {
    if (room.function !== 'garden') continue;
    const usable = read(room.id, 'usable');
    const capacity = read(room.id, 'capacity');
    if (typeof usable !== 'number' || typeof capacity !== 'number' || usable > capacity)
      return 'Check usable area and capacity at garden ' + room.id;
    gardens.push({ id: room.id, usable, capacity });
  }
  return gardens.length ? gardens : 'Add a garden platform.';
}
