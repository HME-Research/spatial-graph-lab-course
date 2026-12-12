import { defineToolkit } from '@student-api';

// These are the fields available in Properties for every space and connection.
export default defineToolkit({
  name: 'u606-ah-branch',
  custom: {
    nodes: {
      windowWalls: { kind: 'text', label: 'Openable windows by wall', description: 'One entry per window, e.g. N, N, S. Enter none for zero windows.' },
      occupancy: { kind: 'number', min: 0, label: 'Occupancy (people)', default: 0 },
      openableWindows: { kind: 'number', min: 0, label: 'Earlier window count' },
      windowOrientations: { kind: 'text', label: 'Earlier window orientations' },
      hasOpenableWindow: { kind: 'boolean', label: 'Earlier bathroom window' },
      windowOrientation: { kind: 'enum', values: ['Unknown', 'N', 'E', 'S', 'W'], label: 'Earlier bathroom window orientation' },
      mechanicalVentilation: { kind: 'boolean', label: 'Has mechanical ventilation', default: false },
      width: { kind: 'number', min: 0, label: 'Circulation width (m)', default: 0 },
      length: { kind: 'number', min: 0, label: 'Circulation length (m)', default: 0 },
      allowsAirflow: { kind: 'boolean', label: 'Allows airflow through this space', default: true },
      orientation: { kind: 'enum', values: ['Unknown', 'N', 'E', 'S', 'W'], label: 'Outdoor orientation', default: 'Unknown' },
      exposed: { kind: 'boolean', label: 'Exposed to exterior air', default: true },
    },
    edges: {
      airflow: {
        kind: 'enum', values: ['By relationship', 'Passes air', 'Blocked'], default: 'By relationship',
        label: 'Airflow across connection',
      },
    },
  },
});
