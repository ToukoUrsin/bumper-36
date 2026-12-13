// round E: the first story on the air, counted from GO (Space), per bot and episode, from show-sim's runs files
// node tools/first-air.mjs flail,aim [tag]   (after node tools/show-sim.mjs N flail both; ... ; RUNTAG=tag for a tagged set)
import fs from 'node:fs';
const [SK = 'flail,aim', TAG = ''] = process.argv.slice(2); const out = {};
for (const sk of SK.split(',')) for (const e of [1, 2]) {
  const f = 'test-out/runs-' + sk + '-ep' + e + (TAG ? '-' + TAG : '') + '.json'; if (!fs.existsSync(f)) continue;
  const R = JSON.parse(fs.readFileSync(f, 'utf8')); const go = R.map(r => r.storyFirstAt >= 0 ? +(r.airAt + r.storyFirstAt).toFixed(1) : -1);
  const ok = go.filter(x => x >= 0).sort((a, b) => a - b);
  out[sk + '-ep' + e] = { shows: R.length, airStoryIn60sOfGo: go.filter(x => x >= 0 && x <= 60).length, airStoryAtAll: ok.length, medGoToAirStory: ok.length ? ok[ok.length >> 1] : null, airAtMed: [...R.map(r => r.airAt)].sort((a, b) => a - b)[R.length >> 1], rehStory: R.filter(r => (r.storyReh || []).length).length, forgivenShows: R.filter(r => r.forgiven > 0).length };
}
console.log('FIRSTAIR ' + JSON.stringify(out));
