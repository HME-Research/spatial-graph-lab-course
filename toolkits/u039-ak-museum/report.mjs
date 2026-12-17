import { museum } from './lib/graph.ts';
import { closures } from './lib/closures.ts';
import { partitions } from './lib/partitions.ts';
import { tour } from './lib/tours.ts';
import { circulation } from './lib/circulation.ts';

// Read an exported project or design from standard input. Never write to it.
let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input.replace(/^\uFEFF/, ''));
const [scenario, status] = process.argv.slice(2);
const selected = file.scenarios?.[Number(scenario) - 1];
const design = file.scenarios ? selected?.design : file;
if (!design?.nodes || !design.edges || !status) {
  throw new Error('Supply a valid scenario number and either none or comma-separated unresolved edge IDs.');
}

// Exported designs omit computed resolution. Ask for unresolved IDs explicitly.
const excluded = status === 'none' ? [] : status.split(',').map(Number);
if (excluded.some(id => !design.edges.some(edge => edge.id === id))) {
  throw new Error('An unresolved edge ID is missing from this scenario.');
}
const m = museum(design, id => excluded.includes(id) ? 'unresolved' : 'direct');
if (typeof m === 'string') throw new Error(m);

// Include full routes, every closure size and both partition histograms.
const sequence = m.unreachable.length ? { count: 0 } : circulation(m.graph, m.galleries, m.entrance);
console.log(JSON.stringify({
  scenario: selected?.name, excluded, galleries: m.galleries, depths: Object.fromEntries(m.baseline),
  validSequences: sequence.count ?? 'incomplete', example: sequence.example,
  effort: tour(m, 'steps'), revisits: tour(m, 'revisits'),
  closures: closures(m), partitions: partitions(m),
}, null, 2));
