// round G: one line per PERFSP record (tools/perf-sp.mjs): page fps / p90 ms and CPU cores for plain play, cow, storm, multiball, all on
import fs from 'node:fs';
const L = fs.readFileSync(0, 'utf8').split('\n').filter(l => l.startsWith('PERFSP '));
for (const l of L) { const r = JSON.parse(l.slice(7)); const s = x => x && x.page ? x.page.fps + '/' + x.page.p90 + (x.table ? ' t' + x.table.fps : '') + ' c' + x.cores + (x.scBuilds != null ? ' b' + x.scBuilds + ' d' + x.scDirect + '/' + x.scPics + ' L' + x.liveAvg : '') : '-';
  console.log(r.build.padEnd(28), r.size, '| plain', s(r.plain), '| cow', s(r.cow), '| storm', s(r.storm), '| fire', s(r.fire), '| all', s(r.allOn), '| finale', s(r.finale), r.finaleToys ? '(' + r.finaleToys.join(',') + ')' : '', r.err || '', (r.errs || []).length ? 'ERRS ' + r.errs.length : '');
  if (r.toyVerts) console.log('   toys', JSON.stringify(r.toyVerts));
  for (const k of ['plain', 'cow', 'storm', 'fire', 'allOn']) if (r[k]) console.log('   ', k, JSON.stringify(r[k].whys), (r[k].liveNames || []).join(' ')); }
