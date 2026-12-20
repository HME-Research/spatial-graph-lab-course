import { connections, distances } from './distances';
import { flowNetwork } from './flow';

// Both the analysis and the transform supply resolved custom values.
type Room = { id: number; function: string; custom: Readonly<Record<string, unknown>> };
type Edge = { source: number; target: number };

// Count whole people only. Missing or invalid values contribute zero.
function count(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

export function prepare(nodes: readonly Room[], edges: readonly Edge[], limit: number) {
  // Sort by numeric ID so changing the input order cannot change a tie.
  const rooms = [...nodes].sort((a, b) => a.id - b.id);
  const links = connections({ nodes, edges });
  const homes = rooms.filter(n => n.function === 'residential').map(n => ({
    id: n.id, people: count(n.custom.residentCount), steps: distances(links, n.id),
  }));
  const residents = homes.reduce((sum, home) => sum + home.people, 0);

  // Active hubs supply places once. Only inactive, convertible hubs can be proposed.
  const shelters: { id: number; places: number; candidate: boolean }[] = [];
  for (const { id, function: role, custom } of rooms) {
    if (role === 'emergency-shelter') {
      shelters.push({ id, places: count(custom.shelterCapacity), candidate: false });
    }
    if (role === 'resource-hub' && (custom.shelterActive === true || custom.canConvert === true)) {
      shelters.push({ id, places: count(custom.temporaryCapacity), candidate: custom.shelterActive !== true });
    }
  }

  // Reuse distances but start each simulation with a fresh allocation.
  function assess(activate?: number) {
    const network = flowNetwork();
    const source = -1;
    const sink = -2;
    const demand = homes.map(home => network.connect(source, home.id, home.people));
    let capacity = 0;
    for (const shelter of shelters) {
      if (shelter.candidate && shelter.id !== activate) continue;
      capacity += shelter.places;
      network.connect(shelter.id, sink, shelter.places);
      for (const home of homes) {
        const steps = home.steps.get(shelter.id);
        if (steps !== undefined && steps <= limit) network.connect(home.id, shelter.id, home.people);
      }
    }

    // Unused demand identifies the homes that still need places.
    const served = network.maximum(source, sink);
    const unmet = homes.filter((_, i) => demand[i]!.remaining > 0).map(home => home.id);
    const coverage = residents ? (100 * served / residents).toFixed(1) + '%' : 'N/A (no residents)';
    return { residents, capacity, served, unmet, coverage };
  }
  return { assess, candidates: shelters.filter(s => s.candidate) };
}
