// round N: the first show's dares and the second night's by-ear calls, from show-sim runs files.
// node tools/dare-sum.mjs bots suffix   e.g. lamp,judge,flail -s3000   (reads test-out/runs-<bot>-ep<1|2><suffix>.json)
import fs from 'node:fs';
const [BOTS = 'lamp,judge,flail', SUF = '-s3000'] = process.argv.slice(2);
const med = a => { const s = a.filter(x => x != null).sort((p, q) => p - q); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; };
const out = {};
for (const b of BOTS.split(',')) for (const e of [1, 2]) {
  const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8')); const n = R.length;
  const has = (x, t) => (x.storyToys || []).includes(t) || (x.flags || 0) && false;
  const firstAt = (x, p) => { const d = (x.dareStarts || []).find(y => y[0] === p); return d ? d[1] : null; };
  const o = { n, storm: R.filter(x => (x.storyToys || []).includes('storm')).length, horse: R.filter(x => (x.storyToys || []).includes('horse')).length, cow: R.filter(x => (x.storyToys || []).includes('cow')).length,
    thunderDared: R.filter(x => firstAt(x, 'thunder') != null).length, medThunderAt: med(R.map(x => firstAt(x, 'thunder'))), hoovesDared: R.filter(x => firstAt(x, 'coconuts') != null).length, medHoovesAt: med(R.map(x => firstAt(x, 'coconuts'))),
    bothIn60: R.filter(x => { const a = firstAt(x, 'thunder'), c = firstAt(x, 'coconuts'), w = firstAt(x, 'cowbell'); return [a, c, w].filter(v => v != null && v < 60).length >= 2; }).length,
    noStory: R.filter(x => !(x.storyToys || []).length).length, medFirstStory: med(R.map(x => x.storyFirstAt)), dares: med(R.map(x => (x.dareStarts || []).length)),
    grade: (() => { const g = (x, nw, acc) => { const on = (x.clean || 0) - (x.both || 0), aim = x.cleanReds || 0, ok = !acc || ((x.cleanReds || 0) + (x.direct || 0)) >= (x.catchFlips || 0) * 0.15; return aim >= 2 && on >= 7 && ok ? 4 : aim >= 1 && (!nw || on >= 2) && ok ? 3 : on >= 4 ? 2 : 1; }; const h = (nw, acc) => [1, 2, 3, 4].map(l => R.filter(x => g(x, nw, acc) === l).length).join('/'); return { now: h(true, true), roundN: h(true, false), roundM: h(false, false) }; })(),   /* (round O: 'now' needs 15 % of caught shots on target) */
    voice: ['lines', 'overlaps', 'cutsStub', 'cutsGame', 'cutsSent', 'cutsWord', 'cutsMid', 'calls', 'doubled', 'dupSkipped'].reduce((m, k) => (m[k] = R.reduce((s, x) => s + (x.voice?.[k] || 0), 0), m), {}),
    earWhy: R.reduce((m, x) => { for (const [k, v] of Object.entries(x.earWhy || {})) m[k] = (m[k] || 0) + v; return m; }, {}),
    teach: { hold: R.filter(x => (x.teach || []).some(t => t[0] === 'hold')).length, now: R.filter(x => (x.teach || []).some(t => t[0] === 'now')).length },
    earCalls: R.reduce((s, x) => s + (x.earCalls || 0), 0), earHits: R.reduce((s, x) => s + (x.earHits || 0), 0), clean: med(R.map(x => x.clean)), listeners: med(R.map(x => x.listeners)), tiers: R.reduce((m, x) => (m[x.tier] = (m[x.tier] || 0) + 1, m), {}) };
  out[b + '-ep' + e] = o;
}
for (const [k, v] of Object.entries(out)) console.log('DARESUM', k, JSON.stringify(v));
if (process.env.VOICE_DETAIL) for (const b of BOTS.split(',')) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  console.log('VDETAIL', b + '-ep' + e, JSON.stringify({ ovl: R.flatMap(x => x.voice?.ovl || []).slice(0, 8), cut: R.flatMap(x => x.voice?.cutLog || []).slice(0, 8), dbl: R.flatMap(x => x.voice?.dbl || []).slice(0, 8) })); }
