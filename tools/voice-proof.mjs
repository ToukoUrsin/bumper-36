// The voices, measured on the recordings themselves (no network, no API calls): Chromium decodes every spoken line the way the game does,
// then (1) where each line's first audible sample is (the game plays a line from its speech start, so this is how soon a cover is heard)
// and (2) how far the lit caption word is from the word being said. The reference for "the word being said" is ElevenLabs Scribe's
// word times for the same files (script/stt_scribe.json, transcribed when the lines were made); the lit word comes from the ElevenLabs
// character timestamps in src/data/align.json; the baseline spreads the words evenly over the clip, as a game without timestamps would.
// node tools/voice-proof.mjs   (needs playwright)  -> test-out/voice-proof.json
import fs from 'node:fs';
import { chromium } from 'playwright';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const ALIGN = J('src/data/align.json'); const STT = fs.existsSync('script/stt_scribe.json') ? J('script/stt_scribe.json') : {};
const DIR = 'public/audio/lines'; const files = fs.readdirSync(DIR).filter(f => f.endsWith('.mp3')).sort();
const browser = await chromium.launch(); const page = await browser.newPage();
await page.route('http://proof.local/**', r => { const u = new URL(r.request().url()); if (u.pathname === '/') return r.fulfill({ body: '<!doctype html><title>proof</title>', contentType: 'text/html' }); return r.fulfill({ body: fs.readFileSync(DIR + '/' + decodeURIComponent(u.pathname.slice(1))), contentType: 'audio/mpeg' }); });
await page.goto('http://proof.local/');
const T0 = Object.fromEntries(Object.entries(ALIGN).map(([k, v]) => [k, v.t0 || 0]));
const dec = await page.evaluate(async ({ files, T0 }) => {
  const ctx = new OfflineAudioContext(1, 44100, 44100); const out = {};
  for (const f of files) {
    const buf = await ctx.decodeAudioData(await (await fetch('/' + encodeURIComponent(f))).arrayBuffer()); const d = buf.getChannelData(0), sr = buf.sampleRate;
    const onset = from => { const i0 = Math.floor(from * sr); for (let i = i0; i < d.length; i++) if (d[i] > 0.02 || d[i] < -0.02) return (i - i0) / sr; return null; };
    // round E: speech bounds off the loudness envelope (as Live from Studio B's legacy/tools/make_numbers.py read them): 10 ms RMS frames,
    // start where the level first crosses peak - 35 dB, end at the last frame within each of seven thresholds (20..50 dB) of the peak
    const F = Math.round(sr * 0.01), db = []; for (let i = 0; i + F <= d.length; i += F) { let s = 0; for (let j = i; j < i + F; j++) s += d[j] * d[j]; db.push(10 * Math.log10(s / F + 1e-12)); }
    const pk = Math.max(...db); let s0 = 0; while (s0 < db.length && db[s0] <= pk - 35) s0++;
    const ends = {}; for (const th of [20, 25, 30, 35, 40, 45, 50]) { let e = db.length - 1; while (e > 0 && db[e] <= pk - th) e--; ends[th] = (e + 1) * 0.01; }
    const id = f.slice(0, -4); out[id] = { dur: buf.duration, onset0: onset(0), onsetT0: onset(T0[id] || 0), s0: s0 * 0.01, ends };
  }
  return out;
}, { files, T0 });
await browser.close();
const q = a => { const s = [...a].sort((x, y) => x - y); const at = p => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(3) : null; return { n: s.length, med: at(0.5), p90: at(0.9), p95: at(0.95), mean: s.length ? +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3) : null }; };
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const errTs = [], errEven = [], errOld = [], signTs = [], firstWave = [], sttWave = []; let lines = 0; const WL = [];
for (const id of Object.keys(dec)) {
  const a = ALIGN[id], s = STT[id], d = dec[id]; if (!a?.w || !s?.words?.length) continue;
  const raw = fs.existsSync('script/align/' + id + '.json') ? J('script/align/' + id + '.json') : null; if (!raw) continue;
  const wa = a.w.map(w => norm(raw.chars.slice(w[2], w[3]).join(''))), ws = s.words.map(w => norm(w[0]));
  if (d.onset0 != null) firstWave.push(Math.abs(a.t0 + a.w[0][0] - d.onset0));
  if (wa.length !== ws.length || wa.some((x, i) => x !== ws[i])) continue;   // only lines where both agree on every word
  lines++; if (d.onset0 != null) sttWave.push(Math.abs(s.words[0][1] - d.onset0));
  WL.push({ id, words: a.w.map((w, i) => ({ said: s.words[i][1], c: w[2] })), c0: a.w[0][2], c1: a.w.at(-1)[3], s0: d.s0, ends: d.ends });
  a.w.forEach((w, i) => {
    const said = s.words[i][1];
    errTs.push(Math.abs(a.t0 + w[0] - said)); signTs.push(a.t0 + w[0] - said);   // lit from the speech start, as the game plays it
    errOld.push(Math.abs(w[0] - said));                                       // round 3: played from 0 with the same word times
    errEven.push(Math.abs(i * d.dur / a.w.length - said));                    // no timestamps: words spread evenly over the clip
  });
}
// round E: the strongest baseline without timestamps (Live from Studio B's): each word placed by its character position over the speech span read
// off the waveform (start at peak - 35 dB, end at the trailing-silence threshold), plus one constant offset fitted on the other lines (leave-one-out);
// the threshold is the best of seven (20..50 dB) chosen on these same lines, which favours the baseline
const waveFor = th => { const pred = WL.map(L => L.words.map(w => L.s0 + (L.ends[th] - L.s0) * (w.c - L.c0) / Math.max(1, L.c1 - L.c0)));
  let sAll = 0, nAll = 0; const sL = WL.map((L, k) => { let s = 0; L.words.forEach((w, i) => { s += w.said - pred[k][i]; }); sAll += s; nAll += L.words.length; return s; });
  const err = []; WL.forEach((L, k) => { const b = (sAll - sL[k]) / Math.max(1, nAll - L.words.length); L.words.forEach((w, i) => err.push(Math.abs(pred[k][i] + b - w.said))); }); return err; };
const waveBy = Object.fromEntries([20, 25, 30, 35, 40, 45, 50].map(th => [th, waveFor(th)]));
const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const bestTh = +Object.keys(waveBy).sort((x, y) => mean(waveBy[x]) - mean(waveBy[y]))[0];
const medMs = a => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? +((n % 2 ? s[(n - 1) >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) * 1000).toFixed(1) : null; };
const ids = Object.keys(dec); const branch = ids.filter(id => /^(W|G)_/.test(id) || /_(cow|horse|storm)/.test(id));
const out = {
  lines: { total: ids.length, branch: branch.length, altTakes: ids.filter(id => !/^(W|G)_/.test(id) && /_(cow|horse|storm)/.test(id)).length, covers: ids.filter(id => /^(W|G)_/.test(id)).length },
  onsets: Object.fromEntries(ids.map(id => [id, [d3(dec[id].onset0), d3(dec[id].onsetT0)]])),
  leadFromSpeechStart: q(ids.map(id => dec[id].onsetT0).filter(x => x != null)), leadFromZero: q(ids.map(id => dec[id].onset0).filter(x => x != null)),
  highlight: { lines, words: errTs.length, timestamps: q(errTs), timestampsSigned: q(signTs), even: q(errEven), timestampsPlayedFromZero: q(errOld),
    waveform: { what: 'no timestamps: each word by its character position over the speech span read off the waveform (start at peak - 35 dB, end at the trailing-silence threshold), plus one constant offset fitted on the other lines (leave-one-out); threshold the best of seven (20-50 dB) chosen on these same lines', thresholdDb: bestTh, meanMsByThreshold: Object.fromEntries(Object.entries(waveBy).map(([k, v]) => [k, +(mean(v) * 1000).toFixed(1)])), ...q(waveBy[bestTh]) },
    // exact medians in ms (the mean of the two middle values; q() above takes the upper one), for the text
    medianMs: { timestamps: medMs(errTs), waveform: medMs(waveBy[bestTh]), even: medMs(errEven) } },
  waveformCheck: { firstWordVsFirstSample: q(firstWave), scribeFirstWordVsFirstSample: q(sttWave) },
};
function d3(x) { return x == null ? null : +x.toFixed(3); }
fs.mkdirSync('test-out', { recursive: true }); fs.writeFileSync('test-out/voice-proof.json', JSON.stringify(out));
console.log(JSON.stringify({ ...out, onsets: undefined }));
