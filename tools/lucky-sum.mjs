// round P (u28 j1: a blind flipper-masher got two stars and a celebrated ending): per bot and episode, from show-sim runs: the paper grade
// (1 STAND-IN .. 4 STAR), the tier (great/wild = a celebrated ending), shows with no aimed shot (no clean red, no direct hit) and what they got.
// node tools/lucky-sum.mjs flail,blind,judge,lamp,aim [suffix -s3000]
import fs from 'node:fs';
const [BOTS = 'flail,blind,judge,lamp,aim', SUF = '-s3000'] = process.argv.slice(2);
for (const b of BOTS.split(',')) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  const n = R.length, cnt = p => R.filter(p).length, aimN = x => (x.cleanReds || 0) + (x.direct || 0), cel = x => (x.tierP || x.tier) === 'great' || (x.tierP || x.tier) === 'wild';
  // (runs from a build before round P carry no grade (OLDRULE=1): v2-38's rule, from ui.ts then: ON CUE on 4 cues on the mark alone; else round P's gradeOf)
  for (const x of R) if (!x.grade && !process.env.OLDRULE) { const on = (x.clean || 0) - (x.both || 0), aim = x.cleanReds || 0, hit = aim + (x.direct || 0), ok = hit >= (x.catchFlips || 0) * 0.15; x.grade = !hit ? 1 : aim >= 2 && on >= 7 && ok ? 4 : aim >= 1 && on >= 2 && ok ? 3 : on >= 4 ? 2 : 1; }
  for (const x of R) if (!x.grade) { const on = (x.clean || 0) - (x.both || 0), aim = x.cleanReds || 0, ok = (aim + (x.direct || 0)) >= (x.catchFlips || 0) * 0.15; x.grade = aim >= 2 && on >= 7 && ok ? 4 : aim >= 1 && on >= 2 && ok ? 3 : on >= 4 ? 2 : 1; }
  const gh = [1, 2, 3, 4].map(l => cnt(x => (x.grade || 1) === l)).join('/');
  console.log('LUCKY ' + b + '-ep' + e + ' n ' + n + ' | grade 1/2/3/4 ' + gh + ' | celebrated ' + cnt(cel) + ' | no aimed shot ' + cnt(x => aimN(x) === 0) + ' (stars>1 ' + cnt(x => aimN(x) === 0 && (x.grade || 1) > 1) + ', celebrated ' + cnt(x => aimN(x) === 0 && cel(x)) + ', LUCKY paper ' + cnt(x => x.verdict === 'lucky') + ', with a story ' + cnt(x => aimN(x) === 0 && (x.storyToys || []).length > 0) + ') | flail ' + cnt(x => x.flail) + ' | stories med ' + (R.map(x => (x.storyToys || []).length).sort((p, q) => p - q)[n >> 1]) + ' | listeners med ' + (R.map(x => x.listeners || 0).sort((p, q) => p - q)[n >> 1]) + ' | storm ' + cnt(x => (x.storyToys || []).includes('storm')) + ' horse ' + cnt(x => (x.storyToys || []).includes('horse')) + ' cow ' + cnt(x => (x.storyToys || []).includes('cow')) + ' | paperBad ' + cnt(x => (x.paperBad || x.paper || []).length) + (R.some(x => (x.paperBad || x.paper || []).length) ? ' ' + JSON.stringify(R.find(x => (x.paperBad || x.paper || []).length).paperBad).slice(0, 300) : ''));
}
// round P (u28: a first-timer met only the cow in two shows): show 1 = Episode 201's first show, show 2 = Episode 202's first show with last show's cow
// held (show-sim RUNTAG=h2), paired by seed: how many first-timers saw the storm, the horse, both, on the air in their first two shows
for (const b of BOTS.split(',')) { const f1 = 'test-out/runs-' + b + '-ep1' + SUF + '.json', f2 = 'test-out/runs-' + b + '-ep2' + SUF + '-h2.json'; if (!fs.existsSync(f1) || !fs.existsSync(f2)) continue;
  const A = JSON.parse(fs.readFileSync(f1, 'utf8')), Bh = JSON.parse(fs.readFileSync(f2, 'utf8')), n = Math.min(A.length, Bh.length); let st = 0, ho = 0, both = 0, s1 = 0;
  for (let i = 0; i < n; i++) { const t = new Set([...(A[i].storyToys || []), ...(Bh[i].storyToys || [])]); if (t.has('storm')) st++; if (t.has('horse')) ho++; if (t.has('storm') && t.has('horse')) both++; const t1 = new Set(A[i].storyToys || []); if (t1.has('storm') && t1.has('horse')) s1++; }
  console.log('MEET ' + b + ' first two shows n ' + n + ' | storm ' + st + ' horse ' + ho + ' both ' + both + ' | both in show 1 alone ' + s1); }
