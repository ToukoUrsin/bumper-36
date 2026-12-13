// round C: perfnums on several builds in turn on one host (drun hosts differ by 2x run to run, so builds are compared only on the same host).
// node tools/perf-ab.mjs siteA,siteB,...  (numbers.json "perf" keeps the last run: put the build being shipped last)
import { spawnSync } from 'node:child_process'; import fs from 'node:fs';
const sites = (process.argv[2] || 'site').split(','); const out = [];
for (const s of sites) {
  const r = spawnSync('node', ['tools/perfnums.mjs', s, '1366x768', '8'], { encoding: 'utf8', timeout: 240000 });
  const m = /PERF (.*)/.exec(r.stdout || ''); const p = m ? JSON.parse(m[1]) : null;
  const pick = k => p?.[k] ? { p50: p[k].p50, p10: p[k].p10, mean: p[k].mean, half: p[k].half } : null;
  out.push({ site: s, title: pick('title'), play: pick('play'), air: pick('air'), multiball: pick('multiball'), errs: /ERRS (.*) CONSOLE/.exec(r.stdout || '')?.[1] });
  console.log('AB ' + JSON.stringify(out.at(-1)));
}
fs.mkdirSync('test-out', { recursive: true }); fs.writeFileSync('test-out/perf-ab.json', JSON.stringify(out, null, 1));
