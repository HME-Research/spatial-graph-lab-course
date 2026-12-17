import { museum, removeConnection } from './lib/graph.ts';
import { closures } from './lib/closures.ts';
import { partitions, multi } from './lib/partitions.ts';
import { tour } from './lib/tours.ts';
import { circulation } from './lib/circulation.ts';
import { transitions } from './lib/transitions.ts';
import { criticality } from './lib/criticality.ts';
import { diagram, html, sheet } from './lib/sheets.mjs';

// Read an exported project or design from standard input. Never write to it.
let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input.replace(/^\uFEFF/, ''));
const [scenario, status, format = 'json', page = '1', filter = 'all'] = process.argv.slice(2);
const selected = file.scenarios?.[Number(scenario) - 1];
const design = file.scenarios ? selected?.design : file;
if (!design?.nodes || !design.edges || !status) {
  throw new Error('Supply a valid scenario number and either none or comma-separated unresolved edge IDs.');
}

// Only numeric IDs from the project can appear as SVG attributes.
const ids = new Set(design.nodes.map(n => n.id));
if (ids.size !== design.nodes.length || design.nodes.some(n => !Number.isSafeInteger(n.id)) ||
    design.edges.some(e => !Number.isSafeInteger(e.id) || !ids.has(e.source) || !ids.has(e.target))) {
  throw new Error('Check the room and relationship IDs in your export.');
}

// Exported designs omit computed resolution. Ask for unresolved IDs explicitly.
const excluded = status === 'none' ? [] : status.split(',').map(Number);
if (excluded.some(id => !design.edges.some(edge => edge.id === id))) {
  throw new Error('An unresolved edge ID is missing from this scenario.');
}
const m = museum(design, id => excluded.includes(id) ? 'unresolved' : 'direct');
if (typeof m === 'string') throw new Error(m);

// The visual exports reuse the same sorted assignments and skip unrelated analyses.
const potential = multi(m);
if (format === 'html' || format === 'svg') {
  const model = diagram(design, m, potential);
  if (format === 'html') console.log(html(model));
  else {
    if (!['all','2','3','4'].includes(filter)) throw new Error('Choose all, 2, 3 or 4 exhibitions.');
    const patterns = model.patterns.filter(p => filter === 'all' || p.k === Number(filter));
    const first = (Number(page) - 1) * 15;
    if (!Number.isInteger(Number(page)) || first < 0 || (first && first >= patterns.length)) {
      throw new Error('Select a valid SVG page starting at 1.');
    }
    const title = patterns.length ? 'Patterns ' + (first+1) + '–' + Math.min(first+15,patterns.length) +
      ' of ' + patterns.length : 'No patterns to display';
    console.log(sheet(model, patterns.slice(first, first+15), title));
  }
} else if (format === 'json') {
  // Include the original two-group summary and complete routes alongside the new analyses.
  const sequence = m.unreachable.length ? { count: 0 } : circulation(m.graph, m.galleries, m.entrance);
  const effort = tour(m, 'steps');
  console.log(JSON.stringify({
    scenario: selected?.name, excluded, galleries: m.galleries, depths: Object.fromEntries(m.baseline),
    validSequences: sequence.count ?? 'incomplete', example: sequence.example,
    effort, revisits: tour(m, 'revisits'),
    closures: closures(m), partitions: partitions(m),
    multi: potential, transitions: transitions(potential),
    criticality: criticality(m, { removeConnection, multi, tour }, potential, undefined, effort),
  }, null, 2));
} else throw new Error('Choose json, html or svg.');
