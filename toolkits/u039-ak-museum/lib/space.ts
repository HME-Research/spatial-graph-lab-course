import type { DesignAnalysisContext, SpatialAlgorithmContext } from '@student-api';

export const minimumInput = { kind: 'number', label: 'Minimum m² per exhibition', min: 0, default: 0 } as const;

// Each room contributes its built plan once, even for a double-height space.
export function space(ctx: DesignAnalysisContext | SpatialAlgorithmContext, minimum = 0) {
  const areas = new Map<number, number>();
  const rooms = ctx.design.nodes;
  for (const room of rooms) {
    const area = ctx.metrics.value('actual-area', room.id);
    if (typeof area === 'number' && Number.isFinite(area) && area >= 0) areas.set(room.id, area);
  }

  // Never silently treat an unavailable measurement as zero.
  function sum(ids: number[]) {
    return ids.every(id => areas.has(id)) ? ids.reduce((s, id) => s + areas.get(id)!, 0) : undefined;
  }
  const gallery = sum(rooms.filter(r => r.function === 'gallery').map(r => r.id));
  const total = sum(rooms.map(r => r.id));
  const ratio = total && gallery !== undefined ? (100 * gallery / total).toFixed(1) + '%' : 'N/A';
  return {
    text: `Gallery ${gallery ?? 'N/A'} / all rooms ${total ?? 'N/A'} m² (${ratio}). Net walls N/A.`,
    missing: minimum > 0 && gallery === undefined,
    accepts: (ids: number[]) => minimum === 0 || (sum(ids) ?? -1) >= minimum,
    label: (ids: number[]) => (sum(ids) ?? 'N/A') + ' m²',
  };
}
