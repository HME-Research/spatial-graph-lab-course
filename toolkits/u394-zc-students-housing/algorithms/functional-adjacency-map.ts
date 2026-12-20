import { defineDesignAnalysis } from '@student-api';

// Compare the design's direct room connections with simple housing rules.
export default defineDesignAnalysis({
  id: 'functional-adjacency-map',
  label: 'Functional adjacency map',
  description: 'Shows a Function-to-Function connection matrix and highlights room relationships that break the housing rules.',
  inputs: [],
  uses: {
    functions: ['entrance', 'corridor', 'circulation', 'bedroom', 'shared-kitchen', 'shared-lounge', 'living', 'kitchen', 'study-roon', 'bathroom', 'stair'],
  },
  run(ctx) {
    // List the room Functions used in this design.
    const functionIds = [...new Set(ctx.design.nodes.map((room) => room.function))].sort();
    const functionIndex = new Map(functionIds.map((id, index) => [id, index]));
    const functionLabels = new Map(ctx.functions.map((fn) => [fn.id, fn.label]));
    const roomById = new Map(ctx.design.nodes.map((room) => [room.id, room]));

    // Count each direct connection in a symmetric Function adjacency matrix.
    const matrix = functionIds.map(() => functionIds.map(() => 0));
    const neighbours = new Map(ctx.design.nodes.map((room) => [room.id, new Set<number>()]));
    for (const edge of ctx.design.edges) {
      const source = roomById.get(edge.source);
      const target = roomById.get(edge.target);
      if (source === undefined || target === undefined) continue;
      const sourceIndex = functionIndex.get(source.function);
      const targetIndex = functionIndex.get(target.function);
      if (sourceIndex === undefined || targetIndex === undefined) continue;
      matrix[sourceIndex]![targetIndex]! += 1;
      if (sourceIndex !== targetIndex) matrix[targetIndex]![sourceIndex]! += 1;
      neighbours.get(source.id)?.add(target.id);
      neighbours.get(target.id)?.add(source.id);
    }

    // Check that every kitchen has a direct connection to a shared living room.
    const kitchens = ctx.design.nodes.filter((room) => room.function === 'kitchen');
    const livingRooms = ctx.design.nodes.filter((room) => room.function === 'living');
    const missingKitchenLiving = kitchens.filter((room) =>
      ![...(neighbours.get(room.id) ?? [])].some((id) => roomById.get(id)?.function === 'living'),
    );

    // Check that each bathroom connects directly to a bedroom or circulation room.
    const bathrooms = ctx.design.nodes.filter((room) => room.function === 'bathroom');
    const inaccessibleBathrooms = bathrooms.filter((room) =>
      ![...(neighbours.get(room.id) ?? [])].some((id) => {
        const neighbour = roomById.get(id);
        return neighbour?.function === 'bedroom' || neighbour?.function === 'circulation' || neighbour?.function === 'corridor';
      }),
    );

    // Find bedrooms connected directly to higher-activity kitchen or living rooms.
    const conflicts = ctx.design.edges.filter((edge) => {
      const sourceFunction = roomById.get(edge.source)?.function;
      const targetFunction = roomById.get(edge.target)?.function;
      return (sourceFunction === 'bedroom' && (targetFunction === 'kitchen' || targetFunction === 'living'))
        || (targetFunction === 'bedroom' && (sourceFunction === 'kitchen' || sourceFunction === 'living'));
    });

    // Use short stable codes so the matrix fits in the analysis result.
    const codeByFunction: Record<string, string> = {
      bathroom: 'Ba', bedroom: 'Be', circulation: 'Ci', corridor: 'Co', entrance: 'En',
      kitchen: 'Ki', living: 'Li', 'shared-kitchen': 'SK', 'shared-lounge': 'SL', stair: 'St', 'study-roon': 'Su',
    };
    const codes = functionIds.map((id) => codeByFunction[id] ?? id.slice(0, 2).toUpperCase());
    const matrixText = matrix.map((row, index) => `${codes[index]}:${row.join(',')}`).join('|');

    // Mark the rooms involved in missing or unwanted relationships.
    const markedRooms = new Set<number>(inaccessibleBathrooms.map((room) => room.id));
    for (const kitchen of missingKitchenLiving) {
      markedRooms.add(kitchen.id);
      for (const living of livingRooms) markedRooms.add(living.id);
    }
    for (const edge of conflicts) {
      markedRooms.add(edge.source);
      markedRooms.add(edge.target);
    }

    // Name up to three unwanted bedroom-public connections in the result text.
    const conflictPairs = conflicts.slice(0, 3).map((edge) => {
      const source = roomById.get(edge.source)!;
      const target = roomById.get(edge.target)!;
      const sourceLabel = functionLabels.get(source.function) ?? 'Room';
      const targetLabel = functionLabels.get(target.function) ?? 'Room';
      return `#${edge.source}-${sourceLabel}/#${edge.target}-${targetLabel}`;
    }).join(', ');
    const otherConflictCount = conflicts.length - Math.min(conflicts.length, 3);
    const conflictText = otherConflictCount > 0 ? `${conflictPairs}, +${otherConflictCount} more` : (conflictPairs || 'none');

    // Report the matrix and the three rule results.
    const text = `Matrix [${codes.join(',')}]: ${matrixText}. Kitchen-living missing: ${missingKitchenLiving.length}; bathroom access: ${bathrooms.length - inaccessibleBathrooms.length}/${bathrooms.length}; bedroom-public conflicts: ${conflictText}.`;
    return {
      kind: 'analysis',
      text,
      highlightNodes: [...markedRooms],
      highlightEdges: conflicts.map((edge) => edge.id),
    };
  },
});
