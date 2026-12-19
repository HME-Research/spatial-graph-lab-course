# Museum verification

From the repository root, run the stress test in its own Node process, then load the regression modules through the course Vite installation. Use the Node version recommended by the course.

```sh
node toolkits/u039-ak-museum/tests/limits.mjs
node --input-type=module -e "import {createServer} from 'vite';import {readdirSync} from 'node:fs';const dir='toolkits/u039-ak-museum/tests/';const s=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});try{for(const f of readdirSync(dir).filter(f=>f.endsWith('.mjs')&&f!=='limits.mjs')){console.log(f);try{await s.ssrLoadModule('/'+dir+f)}catch(e){console.error(e.message);process.exitCode=1}}}finally{await s.close()}"
```

## What the tests cover

- `research.mjs` checks the five registered functions of the toolkit, room defaults, validation, output, ranking and transformation behaviour.
- `network.mjs` compares 02-A against exhaustive edge multiplicities and the independent cycle solver in `cycle-reference.ts`. `change.mjs` also enumerates walks on small graphs. The cycle reference may reach its own limit on dense benchmarks. Its status is printed separately from the active search.
- `exhibitions.mjs` checks counts, group membership, fixed exhibitions, minimum area and the distinction between an incomplete search and zero results. It compares against labelled assignments and the independent two-way enumeration in `split-reference.ts`.
- `walkable.mjs`, `connectivity.mjs` and `doors.mjs` check graph filtering, physical eligibility and door selection. Benchmark layouts are synthetic. Use the report designs for the case studies.

## Search limits

Each circulation evaluation allows 4,000,000 attempted moves and 1,800,000 stored states, including superseded arrivals. The deadline is 10 seconds for 02-A and 20 seconds shared across the baseline and all candidates in 03. The time check runs at the start and every 2,048 queue removals. Timing depends on the device.

Exhibition analysis allows 900,000 trials overall, including up to 300,000 combination trials per count. Each subset tested costs one overall trial. Each group considered or final lookup during combination costs one overall trial and one trial for that count. Adaptability optimisation shares 1,800,000 overall trials across layouts. Ordered viewing is limited to 20,000 patterns per count.

## Why the comparisons work

This is Dijkstra’s search over movement histories. The same room and used connections imply the same galleries visited, since the walk starts at the Entrance and every visited Gallery is an endpoint of a used connection. The gallery set is kept explicitly for quick checks. Future moves therefore add exactly the same costs to either arrival. Keeping only the best arrival is safe. Different used connection sets stay separate.

Every move adds nonnegative costs and one step. Extending a route cannot improve its score, so the first complete return **removed from the queue** is optimal. Repeats equal steps minus distinct connections used. A third crossing adds another repeat. A winning route never needs three crossings of one edge because removing two copies preserves connectivity and even degrees and reduces repeats.
