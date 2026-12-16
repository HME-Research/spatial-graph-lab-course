import type { AttributeValue } from '@student-api';

export interface Connection {
  source: number;
  target: number;
}

export interface Room {
  id: number;
  function: string;
  custom: { readonly noiselevel?: AttributeValue };
}

// Read every connection in both directions and visit lower room IDs first.
export function adjacency(rooms: readonly { id: number }[], edges: readonly Connection[]) {
  const links = new Map(rooms.map(room => [room.id, [] as number[]]));
  for (const edge of edges) {
    links.get(edge.source)!.push(edge.target);
    links.get(edge.target)!.push(edge.source);
  }
  for (const neighbours of links.values()) neighbours.sort((a, b) => a - b);
  return links;
}

export function breadthFirst(links: Map<number, number[]>, start: number) {
  // Give the start room zero steps and put it first in the queue.
  const distance = new Map([[start, 0]]);
  const parent = new Map<number, number>();
  const queue = [start];

  // Read the queue in order and add each newly numbered neighbour once.
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head]!;
    for (const next of links.get(here)!) {
      if (distance.has(next)) continue;
      distance.set(next, distance.get(here)! + 1);
      parent.set(next, here);
      queue.push(next);
    }
  }
  return { distance, parent };
}

export function quietRoomCheck(rooms: readonly Room[], edges: readonly Connection[]) {
  // Sort once so equally near Loud rooms and failed Quiet rooms use the lowest ID.
  const ordered = [...rooms].sort((a, b) => a.id - b.id);
  // The school records levels as 1, 2 and 3. Other projects use the words Quiet, Moderate and Loud.
  const loud = ordered.filter(room => ['3', 'loud'].includes(String(room.custom.noiselevel).trim().toLowerCase()));
  const checkedRooms = ordered.filter(room => room.function !== 'garden'
    && ['1', 'quiet', '2', 'moderate'].includes(String(room.custom.noiselevel).trim().toLowerCase()));
  const links = adjacency(rooms, edges);

  // Check all indoor Quiet or Moderate rooms, including rooms in disconnected components.
  return checkedRooms.map(room => {
    const { distance, parent } = breadthFirst(links, room.id);
    let steps = Infinity;
    let nearest: number | undefined;
    for (const target of loud) {
      const d = distance.get(target.id);
      if (d !== undefined && d < steps) {
        steps = d;
        nearest = target.id;
      }
    }

    // For a failure, trace its shortest route backwards and put it in travel order.
    const route: number[] = [];
    const pass = steps >= 2;
    if (!pass && nearest !== undefined) {
      for (let id = nearest; id !== room.id; id = parent.get(id)!) route.push(id);
      route.push(room.id);
      route.reverse();
    }
    return { id: room.id, steps, nearest, route, pass };
  });
}
