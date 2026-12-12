// Round 21: a compact read of show-sim runs files: node tools/runs-sum.mjs test-out/runs-*.json
import fs from 'node:fs';
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const hist = a => a.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
const DETAIL = process.argv.includes('--detail');
for (const f of process.argv.slice(2).filter(a => a !== '--detail')) {
  let R; try { R = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { console.log(f, 'unreadable'); continue; }
  const air = R.map(r => (r.storyToys || []).length), gl = R.flatMap(r => r.guideLog || []);
  const onAir = R.map(r => (r.storyToys || []).length);
  console.log(f.replace(/.*runs-/, ''), JSON.stringify({ n: R.length, secsMed: med(R.map(r => Math.round(r.secs))), airAtMed: med(R.map(r => r.airAt)), demoAtMed: med(R.map(r => r.demoAt)), demoAtMax: Math.max(...R.map(r => r.demoAt ?? -1)), demoRung: R.filter(r => r.demoRung).length, nagMax16: Math.max(0, ...R.map(r => { const L = r.dirLog || []; let m = 0; for (const [t, x] of L) m = Math.max(m, L.filter(([u, y]) => y === x && u >= t && u - t < 16).length); return m; })), dirPerMin: med(R.map(r => +((r.dirLog || []).length / Math.max(1, r.secs / 60)).toFixed(1))), own90: R.filter(r => (r.ownRed || []).some(x => x[0] < 90 && x[1])).length, zone: R.reduce((s, r) => s + (r.zoneHits || 0), 0), demoAssists: R.reduce((s, r) => s + (r.demoAssists || 0), 0), onAir: hist(onAir), onAirMed: med(onAir), cleanReds: hist(R.map(r => r.cleanReds || 0)), celebrated: R.filter(r => r.tier === 'great' || r.tier === 'wild').length, tiers: hist(R.map(r => r.tier)), story: hist(R.map(r => r.story)), storyMed: med(R.map(r => r.story)), reh: R.filter(r => (r.storyReh || []).length).length,
    air: hist(air), airAny: air.filter(x => x > 0).length, drainsMed: med(R.map(r => r.airDrains)), rough: R.filter(r => /rough/i.test(r.ending || '') || r.tier === 'flop').length,
    dareN: med(R.map(r => r.dareN || 0)), mbFire: R.filter(r => r.story - (r.storyReh || []).length - (r.storyToys || []).length > 0).length, mag: R.reduce((s, r) => s + (r.magnetN || 0), 0), magFlips: R.reduce((s, r) => s + (r.magnetFlips || 0), 0), early: R.reduce((s, r) => s + (r.markEarly || 0), 0), guide: hist(gl.map(x => x[1] + x[2])) }));
}
if (DETAIL) for (const f of process.argv.slice(2).filter(a => a !== '--detail')) { const R = JSON.parse(fs.readFileSync(f, 'utf8')); console.log('--', f); for (const r of R) console.log(JSON.stringify({ s: r.story, reh: r.storyReh, toys: r.storyToys, at: r.storyAt, dl: r.storyDareLog, rh: (r.redHits || []).filter(h => h[4] === 1).map(h => h[1] + '@' + h[0]), tier: r.tier })); }
