// Round C (v2-18): the backglass diorama. The panels beside the table are a lit backbox: a painted 1936 western backdrop in a deco
// frame (painted once per size), with the cast standing in front of it as flat tin figures (cast.ts). When a wrong sound comes
// true the backbox acts it out large, timed with the table's push-in: the tin cow trots across, the horse gallops in and rears,
// the fire truck rolls through with its lamp flashing, the storm rolls in with rain and lightning. The sprites are painted once
// per size and moved only by Web Animations on transform and opacity (compositor work, no per-frame painting), so the diorama
// costs the table no frames. No words anywhere in it.
type Ctx = CanvasRenderingContext2D;
export interface DioRect { x: number; y: number; w: number; h: number }
export interface DioPanel { panel: DioRect; stage: DioRect | null }
const REDUCED = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : ({ matches: false } as MediaQueryList);
function cnv(w: number, h: number, k: number, opaque = false): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k));
  c.style.width = w.toFixed(1) + 'px'; c.style.height = h.toFixed(1) + 'px'; const g = (opaque ? c.getContext('2d', { alpha: false, willReadFrequently: true }) : c.getContext('2d', { willReadFrequently: true }))!; g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round'; return [c, g];
}
function ell(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, Math.max(1e-4, rx), Math.max(1e-4, ry), rot, 0, Math.PI * 2); g.fill(); }
const INK = '#160e08';
/** the tin look: a dark printed outline round every part and a pale sheen band along the top */
function tinEdge(g: Ctx, w: number) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(); }
/** the backdrop: a deco frame round a dusk sky, three rows of mesas, a sun cut by bands, stars, and on the left the ranger station
 *  and pines, on the right a windmill and telegraph poles; a gold slot rail where the acts run */
function paintBackdrop(w: number, h: number, k: number, side: number, railY: number | null): HTMLCanvasElement {
  const [c, g] = cnv(w, h, k, true); const f = Math.max(5, Math.min(12, w * 0.025)), r = f * 1.4;   // (opaque: the compositor may skip the room behind it)
  g.fillStyle = '#1a0d06'; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.roundRect(f, f, w - 2 * f, h - 2 * f, r); g.clip();
  const hz = h * 0.64; const sk = g.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, '#0f1a2c'); sk.addColorStop(0.45, '#3a2a48'); sk.addColorStop(0.8, '#b0503a'); sk.addColorStop(1, '#e8945a'); g.fillStyle = sk; g.fillRect(0, 0, w, hz + 2);
  // the deco sun, cut by bands, low on the horizon toward the table
  const sx = side < 0 ? w * 0.78 : w * 0.22, sr = Math.min(w, h) * 0.2;
  g.save(); g.translate(sx, hz); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 18); g.fillStyle = i % 2 ? 'rgba(255,200,120,0.10)' : 'rgba(255,230,190,0.03)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-sr * 0.12, -h); g.lineTo(sr * 0.12, -h); g.closePath(); g.fill(); } g.restore();
  g.save(); g.beginPath(); g.arc(sx, hz, sr, Math.PI, 0); g.closePath(); g.clip(); const sg = g.createLinearGradient(0, hz - sr, 0, hz); sg.addColorStop(0, '#ffe09a'); sg.addColorStop(1, '#f08a3a'); g.fillStyle = sg; g.fillRect(sx - sr, hz - sr, sr * 2, sr);
  g.fillStyle = 'rgba(176,80,58,0.85)'; for (let i = 1; i < 5; i++) g.fillRect(sx - sr, hz - sr * (i * 0.2) - sr * 0.03 * i, sr * 2, sr * 0.035 * i); g.restore();
  // stars
  let s = 7 + side * 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * hz * 0.55, a = 0.25 + rnd() * 0.6; g.fillStyle = 'rgba(255,240,210,' + a.toFixed(2) + ')'; g.fillRect(x, y, rnd() < 0.15 ? 2 : 1.2, rnd() < 0.15 ? 2 : 1.2); }
  // three rows of mesas, far to near
  const rows: [string, number, number][] = [['#7a3a3a', 0.06, 0.7], ['#4e2224', 0.1, 0.85], ['#2c1416', 0.13, 1]];
  rows.forEach(([col, hh, kk], ri) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 2); let x = 0; while (x < w) { const top = hz - h * hh * (0.5 + rnd() * 0.6) * kk, wd = w * (0.12 + rnd() * 0.22); const sl = wd * 0.18; g.lineTo(x + sl, top); g.lineTo(x + wd - sl, top); g.lineTo(x + wd, hz - h * 0.01 * ri); x += wd + w * rnd() * 0.08; g.lineTo(x, hz - h * 0.008 * ri); } g.lineTo(w, hz + 2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,170,110,' + (0.18 - ri * 0.05).toFixed(2) + ')'; g.fillRect(0, hz - h * 0.004, w, h * 0.004); });
  // the ground: warm to dark, with a wagon trail
  const gr = g.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, '#5a2e1a'); gr.addColorStop(0.35, '#2e1a10'); gr.addColorStop(1, '#120a06'); g.fillStyle = gr; g.fillRect(0, hz, w, h - hz);
  g.strokeStyle = 'rgba(232,160,96,0.22)'; g.lineWidth = Math.max(1, h * 0.006); g.beginPath(); g.moveTo(side < 0 ? w * 0.95 : w * 0.05, hz + 2); g.quadraticCurveTo(w * 0.5, hz + h * 0.12, side < 0 ? w * 0.1 : w * 0.9, h); g.stroke();
  // silhouettes: the ranger station and pines (left), a windmill and poles (right)
  g.fillStyle = '#140a08';
  if (side < 0) {
    const bx = w * 0.12, by = hz + h * 0.01, bw = Math.min(w * 0.3, h * 0.2), bh = bw * 0.55;
    g.fillRect(bx, by - bh, bw, bh); g.beginPath(); g.moveTo(bx - bw * 0.1, by - bh); g.lineTo(bx + bw * 0.5, by - bh * 1.7); g.lineTo(bx + bw * 1.1, by - bh); g.closePath(); g.fill();
    g.fillRect(bx + bw * 1.2, by - bh * 2.6, Math.max(1.5, bw * 0.04), bh * 2.6); g.fillStyle = '#b8321f'; g.beginPath(); g.moveTo(bx + bw * 1.24, by - bh * 2.6); g.lineTo(bx + bw * 1.55, by - bh * 2.45); g.lineTo(bx + bw * 1.24, by - bh * 2.3); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,214,140,0.9)'; g.fillRect(bx + bw * 0.2, by - bh * 0.6, bw * 0.18, bh * 0.3); g.fillStyle = '#140a08';
    for (let i = 0; i < 5; i++) { const px = w * (0.55 + i * 0.1), ph = h * (0.12 + rnd() * 0.08); g.beginPath(); g.moveTo(px, hz - ph); g.lineTo(px - ph * 0.28, hz + 2); g.lineTo(px + ph * 0.28, hz + 2); g.closePath(); g.fill(); }
  } else {
    const mx = w * 0.72, mh = h * 0.24, my = hz + 2; g.strokeStyle = '#140a08'; g.lineWidth = Math.max(1.5, w * 0.006);
    g.beginPath(); g.moveTo(mx - mh * 0.14, my); g.lineTo(mx, my - mh); g.lineTo(mx + mh * 0.14, my); g.moveTo(mx - mh * 0.1, my - mh * 0.3); g.lineTo(mx + mh * 0.1, my - mh * 0.3); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(mx, my - mh); g.lineTo(mx + Math.cos(a) * mh * 0.22, my - mh + Math.sin(a) * mh * 0.22); g.stroke(); }
    for (let i = 0; i < 3; i++) { const px = w * (0.12 + i * 0.16), ph = h * 0.16 * (1 - i * 0.18); g.fillRect(px, hz - ph, Math.max(1.5, w * 0.008), ph + 2); g.fillRect(px - ph * 0.15, hz - ph * 0.92, ph * 0.3, Math.max(1.2, h * 0.004)); }
    g.beginPath(); g.moveTo(w * 0.12, hz - h * 0.15); g.quadraticCurveTo(w * 0.2, hz - h * 0.12, w * 0.28, hz - h * 0.135); g.quadraticCurveTo(w * 0.36, hz - h * 0.105, w * 0.44, hz - h * 0.11); g.stroke();
  }
  // the rail the acts run on: a gold slot across the backdrop
  if (railY != null) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(f, railY, w - 2 * f, Math.max(3, h * 0.008)); g.fillStyle = '#d8b25a'; g.fillRect(f, railY - 1, w - 2 * f, Math.max(1.5, h * 0.003)); }
  // the glass: a soft sheen across the top corner and a vignette
  const vg = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.2, w / 2, h * 0.5, Math.max(w, h) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  const sh = g.createLinearGradient(0, 0, w, h * 0.5); sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.3, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  g.restore();
  // the deco frame: walnut, a gold rule, bulbs along the top
  g.strokeStyle = '#d8b25a'; g.lineWidth = Math.max(1.5, f * 0.3); g.beginPath(); g.roundRect(f, f, w - 2 * f, h - 2 * f, r); g.stroke();
  g.strokeStyle = 'rgba(255,220,150,0.35)'; g.lineWidth = 1; g.beginPath(); g.roundRect(f * 0.45, f * 0.45, w - f * 0.9, h - f * 0.9, r * 1.2); g.stroke();
  const nb = Math.max(4, Math.floor((w - 4 * f) / (f * 3.2))); for (let i = 0; i <= nb; i++) { const x = 2 * f + (w - 4 * f) * i / nb; ell(g, x, f * 0.5, f * 0.28, f * 0.28, i % 2 ? '#ffd27a' : '#fff2c8'); }
  return c;
}
// ---- the tin sprites (unit: the sprite's height; painted facing right) ----
function legs(g: Ctx, pts: [number, number][], a: number, len: number, wd: number, col: string, hoof: string) {
  for (const [i, [x, y]] of pts.entries()) { const an = (i % 2 ? -a : a); const ex = x + Math.sin(an) * len, ey = y + Math.cos(an) * len;
    g.strokeStyle = INK; g.lineWidth = wd + 0.02; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
    ell(g, ex, ey, wd * 0.62, wd * 0.4, hoof); }
}
function windKey(g: Ctx, x: number, y: number, s: number) { g.strokeStyle = '#d8b25a'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s * 0.7); g.stroke();
  for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * s * 0.34, y - s * 0.85, s * 0.3, s * 0.22, 0, 0, Math.PI * 2); g.stroke(); } }
function paintCow(H: number, k: number, frame: number): HTMLCanvasElement {
  const [c, g] = cnv(1.5 * H, H, k); g.scale(H, H);
  legs(g, [[0.42, 0.6], [0.52, 0.6], [0.98, 0.6], [1.08, 0.6]], frame ? 0.32 : -0.05, 0.3, 0.075, '#efe6d4', '#2a1a10');
  g.strokeStyle = INK; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.33, 0.42); g.quadraticCurveTo(0.2, 0.55, 0.22, 0.7); g.stroke(); ell(g, 0.22, 0.72, 0.035, 0.05, INK);
  g.beginPath(); g.ellipse(0.74, 0.47, 0.43, 0.2, 0, 0, Math.PI * 2); g.fillStyle = '#f6efe0'; g.fill(); tinEdge(g, 0.022);
  g.save(); g.clip(); for (const [x, y, rx, ry] of [[0.52, 0.42, 0.11, 0.08], [0.82, 0.55, 0.12, 0.07], [0.95, 0.38, 0.08, 0.06]]) ell(g, x, y, rx, ry, '#1a130e', 0.3);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(0.3, 0.29, 0.9, 0.035); g.restore();
  ell(g, 0.68, 0.66, 0.06, 0.035, '#e8a0a0');
  // the head, the bell and the key
  g.beginPath(); g.ellipse(1.22, 0.36, 0.14, 0.12, -0.3, 0, Math.PI * 2); g.fillStyle = '#f6efe0'; g.fill(); tinEdge(g, 0.02);
  ell(g, 1.31, 0.44, 0.07, 0.055, '#e8a0a0'); ell(g, 1.33, 0.44, 0.012, 0.01, INK); ell(g, 1.22, 0.32, 0.018, 0.02, INK);
  g.strokeStyle = '#efe0b0'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(1.16, 0.25); g.quadraticCurveTo(1.12, 0.16, 1.18, 0.13); g.moveTo(1.24, 0.24); g.quadraticCurveTo(1.27, 0.15, 1.33, 0.14); g.stroke();
  ell(g, 1.11, 0.28, 0.05, 0.025, '#e8b0a0', -0.6);
  g.strokeStyle = '#b8321f'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(1.08, 0.38); g.quadraticCurveTo(1.1, 0.5, 1.14, 0.52); g.stroke();
  g.beginPath(); g.moveTo(1.1, 0.53); g.lineTo(1.18, 0.53); g.lineTo(1.2, 0.63); g.lineTo(1.08, 0.63); g.closePath(); g.fillStyle = '#e0b84c'; g.fill(); tinEdge(g, 0.012);
  windKey(g, 0.72, 0.28, 0.16);
  return c;
}
function paintHorse(H: number, k: number, frame: number): HTMLCanvasElement {
  const [c, g] = cnv(1.4 * H, H, k); g.scale(H, H); const bd = '#9a5a2c';
  legs(g, [[0.4, 0.58], [0.5, 0.58], [0.92, 0.56], [1.02, 0.56]], frame ? 0.42 : -0.1, 0.36, 0.07, bd, '#1a100a');
  g.strokeStyle = '#3a2214'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(0.34, 0.44); g.quadraticCurveTo(0.18, 0.5, 0.2, 0.74); g.stroke();
  g.beginPath(); g.ellipse(0.7, 0.47, 0.38, 0.16, 0, 0, Math.PI * 2); g.fillStyle = bd; g.fill(); tinEdge(g, 0.022);
  g.save(); g.clip(); g.fillStyle = '#1e4f8a'; g.fillRect(0.55, 0.3, 0.26, 0.34); g.fillStyle = '#d8b25a'; g.fillRect(0.55, 0.3, 0.26, 0.025); g.fillRect(0.55, 0.6, 0.26, 0.025); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0.3, 0.33, 0.8, 0.03); g.restore();
  // neck and head, up
  g.beginPath(); g.moveTo(0.92, 0.4); g.lineTo(1.08, 0.12); g.lineTo(1.2, 0.16); g.lineTo(1.06, 0.5); g.closePath(); g.fillStyle = bd; g.fill(); tinEdge(g, 0.02);
  g.beginPath(); g.ellipse(1.2, 0.17, 0.16, 0.075, 0.45, 0, Math.PI * 2); g.fillStyle = bd; g.fill(); tinEdge(g, 0.02);
  g.strokeStyle = '#2a160c'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(1.06, 0.1); g.quadraticCurveTo(0.98, 0.26, 0.92, 0.42); g.stroke();
  ell(g, 1.17, 0.13, 0.016, 0.016, INK); ell(g, 1.33, 0.24, 0.02, 0.014, '#2a160c'); g.fillStyle = bd; g.beginPath(); g.moveTo(1.1, 0.06); g.lineTo(1.12, 0.0); g.lineTo(1.15, 0.07); g.closePath(); g.fill();
  windKey(g, 0.62, 0.3, 0.15);
  return c;
}
function paintTruck(H: number, k: number): HTMLCanvasElement {
  const [c, g] = cnv(2 * H, H, k); g.scale(H, H);
  // body, cab and ladder
  g.beginPath(); g.roundRect(0.08, 0.36, 1.5, 0.36, 0.04); g.fillStyle = '#c42a1f'; g.fill(); tinEdge(g, 0.022);
  g.beginPath(); g.moveTo(1.5, 0.72); g.lineTo(1.5, 0.22); g.lineTo(1.78, 0.22); g.lineTo(1.92, 0.46); g.lineTo(1.92, 0.72); g.closePath(); g.fillStyle = '#d0301f'; g.fill(); tinEdge(g, 0.022);
  g.beginPath(); g.moveTo(1.58, 0.28); g.lineTo(1.74, 0.28); g.lineTo(1.84, 0.45); g.lineTo(1.58, 0.45); g.closePath(); g.fillStyle = '#bfe0e0'; g.fill(); tinEdge(g, 0.015);
  g.fillStyle = '#d8b25a'; g.fillRect(0.08, 0.5, 1.84, 0.035); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0.12, 0.38, 1.4, 0.025);
  g.strokeStyle = '#e8dcc0'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(0.14, 0.27); g.lineTo(1.42, 0.27); g.moveTo(0.14, 0.33); g.lineTo(1.42, 0.33); for (let x = 0.18; x < 1.42; x += 0.09) { g.moveTo(x, 0.27); g.lineTo(x, 0.33); } g.stroke();
  g.strokeStyle = INK; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.3, 0.33); g.lineTo(0.3, 0.37); g.moveTo(1.3, 0.33); g.lineTo(1.3, 0.37); g.stroke();
  ell(g, 1.66, 0.6, 0.05, 0.05, '#e0b84c'); ell(g, 1.93, 0.62, 0.035, 0.05, '#fff2b0');
  // a fireman in the cab and one on the back step
  ell(g, 1.66, 0.36, 0.045, 0.05, '#e2b08e'); g.fillStyle = '#1a1410'; g.fillRect(1.61, 0.29, 0.1, 0.03);
  windKey(g, 0.9, 0.36, 0.13);
  return c;
}
function paintWheel(D: number, k: number): HTMLCanvasElement { const [c, g] = cnv(D, D, k); const r = D / 2; ell(g, r, r, r * 0.98, r * 0.98, '#141010'); ell(g, r, r, r * 0.6, r * 0.6, '#cfc8b8'); ell(g, r, r, r * 0.2, r * 0.2, '#b8321f');
  g.strokeStyle = '#6a645c'; g.lineWidth = Math.max(1, D * 0.06); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(r - Math.cos(a) * r * 0.58, r - Math.sin(a) * r * 0.58); g.lineTo(r + Math.cos(a) * r * 0.58, r + Math.sin(a) * r * 0.58); g.stroke(); } return c; }
function paintLamp(D: number, k: number): HTMLCanvasElement { const [c, g] = cnv(D, D, k); const rg = g.createRadialGradient(D / 2, D / 2, 0, D / 2, D / 2, D / 2); rg.addColorStop(0, 'rgba(255,240,200,1)'); rg.addColorStop(0.25, 'rgba(255,60,30,0.95)'); rg.addColorStop(1, 'rgba(255,30,10,0)'); g.fillStyle = rg; g.fillRect(0, 0, D, D); return c; }
function paintCloud(W: number, H: number, k: number): HTMLCanvasElement { const [c, g] = cnv(W, H, k);
  for (const [x, y, r] of [[0.18, 0.62, 0.22], [0.38, 0.45, 0.3], [0.62, 0.5, 0.28], [0.82, 0.62, 0.2], [0.5, 0.7, 0.26]]) { g.beginPath(); g.arc(x * W, y * H, r * H * 1.2, 0, Math.PI * 2); g.fillStyle = '#3a3a48'; g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, 'rgba(255,255,255,0.2)'); sg.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = sg; g.fillRect(0, 0, W, H); return c; }
function paintBolt(W: number, H: number, k: number): HTMLCanvasElement { const [c, g] = cnv(W, H, k); g.beginPath(); g.moveTo(W * 0.55, 0); g.lineTo(W * 0.25, H * 0.5); g.lineTo(W * 0.5, H * 0.5); g.lineTo(W * 0.3, H); g.lineTo(W * 0.8, H * 0.38); g.lineTo(W * 0.55, H * 0.38); g.lineTo(W * 0.8, 0); g.closePath();
  g.shadowColor = 'rgba(255,240,160,0.9)'; g.shadowBlur = W * 0.3; g.fillStyle = '#fff3a0'; g.fill(); g.shadowBlur = 0; g.strokeStyle = '#d8a020'; g.lineWidth = Math.max(1, W * 0.03); g.stroke(); return c; }
function paintRainSheet(W: number, H: number, k: number): HTMLCanvasElement { const [c, g] = cnv(W, H, k); let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.strokeStyle = 'rgba(200,220,255,0.55)'; g.lineWidth = Math.max(1, W * 0.004); for (let i = 0; i < W * 0.35; i++) { const x = r() * W, y = r() * H, l = H * (0.04 + r() * 0.05); g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.25, y + l); g.stroke(); } return c; }
function abs(el: HTMLElement, x: number, y: number) { Object.assign(el.style, { position: 'absolute', left: x.toFixed(1) + 'px', top: y.toFixed(1) + 'px' }); return el; }
function div(cls: string) { const d = document.createElement('div'); d.className = cls; return d; }
export type ActKind = 'cow' | 'horse' | 'truck' | 'storm';
export class Diorama {
  private bds: (HTMLCanvasElement | null)[] = [null, null]; private stages: HTMLElement[] = []; private flashEl: HTMLElement;
  private keys = ['', '']; private panels: (DioPanel | null)[] = [null, null]; private k = 1;
  /** acts started this page (tools read it in a test build through the view) */
  acts: [string, number, number][] = [];
  constructor(private root: HTMLElement, before: Node | null) {
    for (let i = 0; i < 2; i++) { const s = div('dstage'); s.setAttribute('aria-hidden', 'true'); this.stages.push(s); }
    this.flashEl = div('dflash');
    for (const s of [...this.stages, this.flashEl]) root.insertBefore(s, before);
  }
  /** panels[0] left, [1] right (null: that side has no room); repainted only when a panel's size moves */
  layout(panels: (DioPanel | null)[], soft: boolean) {
    this.k = Math.min(1.5, window.devicePixelRatio || 1) * (soft ? 0.75 : 1);
    panels.forEach((p, i) => {
      this.panels[i] = p; const st = this.stages[i];
      if (!p) { this.bds[i]?.remove(); this.bds[i] = null; this.keys[i] = ''; st.style.display = 'none'; return; }
      // (the panel follows the cabinet's edge by a pixel or two as the camera settles: the backdrop is repainted only when its size moves by
      // a 16 px step, else moved and stretched; the stage is moved, never emptied, so an act in progress plays on)
      const P = p.panel; const rail = p.stage ? p.stage.y + p.stage.h - P.y : null;
      const key = [P.w, P.h].map(v => Math.round(v / 16)).join(',') + '|' + (rail == null ? -1 : Math.round(rail / 12));
      if (key !== this.keys[i] || !this.bds[i]) { this.keys[i] = key; const bd = paintBackdrop(P.w, P.h, this.k, i ? 1 : -1, rail); bd.className = 'dbd'; this.root.insertBefore(bd, this.root.firstChild); this.bds[i]?.remove(); this.bds[i] = bd; }
      const bd = this.bds[i]!; Object.assign(bd.style, { position: 'absolute', left: P.x.toFixed(1) + 'px', top: P.y.toFixed(1) + 'px', width: P.w.toFixed(1) + 'px', height: P.h.toFixed(1) + 'px' });
      if (p.stage) Object.assign(st.style, { display: '', position: 'absolute', left: p.stage.x + 'px', top: p.stage.y + 'px', width: p.stage.w + 'px', height: p.stage.h + 'px', overflow: 'hidden' });
      else st.style.display = 'none';
    });
    // the lightning flash covers both panels
    const ps = this.panels.filter((p): p is DioPanel => !!p);
    if (ps.length) { const x0 = Math.min(...ps.map(p => p.panel.x)), y0 = Math.min(...ps.map(p => p.panel.y)); Object.assign(this.flashEl.style, { position: 'absolute', left: '0px', top: y0 + 'px', width: '100%', height: (Math.max(...ps.map(p => p.panel.y + p.panel.h)) - y0) + 'px', opacity: '0', pointerEvents: 'none', display: '' }); void x0; }
    else this.flashEl.style.display = 'none';
  }
  private stageFor(kind: ActKind): [HTMLElement, DioRect] | null {
    // the players' side first (left), else the right; a stage under 60 px tall is no stage
    const order = kind === 'truck' ? [0, 1] : kind === 'horse' ? [1, 0] : [0, 1];
    for (const i of order) { const s = this.panels[i]?.stage; if (s && s.h >= 60 && s.w >= 120) return [this.stages[i], s]; }
    return null;
  }
  /** the act for a story that just came true (the table's push-in starts on the same frame) */
  act(kind: ActKind) {
    const slot = this.stageFor(kind); this.acts.push([kind, Math.round(performance.now()), slot ? 1 : 0]);
    // (software GL composites every animated layer on the CPU: there the act keeps its main move and its lamp, not the wheels' spin or the bob)
    const lean = document.documentElement.classList.contains('lean');
    if (kind === 'storm') this.storm();
    if (!slot) return; const [st, R] = slot; const k = this.k, rm = REDUCED.matches;
    const old = st.querySelector('.dact.' + kind); old?.remove();
    const wrap = div('dact ' + kind); st.appendChild(wrap); wrap.style.position = 'absolute'; wrap.style.left = '0'; wrap.style.bottom = '0';
    const done = (a: Animation) => { a.onfinish = () => wrap.remove(); a.oncancel = () => wrap.remove(); };
    if (kind === 'cow') {
      const H = Math.min(R.h * 0.86, R.w * 0.5); const W = H * 1.5; const f0 = paintCow(H, k, 0), f1 = paintCow(H, k, 1); const inner = div('in'); inner.append(f0, f1); f1.style.position = f0.style.position = 'absolute'; f1.style.left = f0.style.left = '0'; f0.style.top = f1.style.top = '0'; inner.style.cssText += ';position:relative;width:' + W + 'px;height:' + H + 'px'; wrap.append(inner);
      done(wrap.animate([{ transform: 'translateX(' + (-W * 0.55) + 'px)' }, { transform: 'translateX(' + (R.w * 0.5 - W * 0.5) + 'px)', offset: 0.4 }, { transform: 'translateX(' + (R.w * 0.5 - W * 0.5) + 'px) translateY(0)', offset: 0.55 }, { transform: 'translateX(' + R.w + 'px)' }], { duration: rm ? 2000 : 3600, easing: 'linear' }));
      if (!rm) { inner.animate([{ transform: 'translateY(0) rotate(0deg)' }, { transform: 'translateY(-7%) rotate(-3deg)' }, { transform: 'translateY(0) rotate(0deg)' }], { duration: 300, iterations: 12 }); f1.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, iterations: 12, direction: 'alternate', easing: 'steps(1, end)' }); }
    } else if (kind === 'horse') {
      const H = Math.min(R.h * 0.8, R.w * 0.55); const W = H * 1.4; const f0 = paintHorse(H, k, 0), f1 = paintHorse(H, k, 1); const inner = div('in'); inner.append(f0, f1); for (const f of [f0, f1]) { f.style.position = 'absolute'; f.style.left = '0'; f.style.top = '0'; }
      inner.style.cssText += ';position:relative;width:' + W + 'px;height:' + H + 'px;transform-origin:30% 95%'; wrap.append(inner);
      // it comes in from the right facing left (the sprite is painted facing right: mirrored)
      wrap.style.transformOrigin = 'center'; const cx = R.w * 0.5 - W * 0.5;
      done(wrap.animate([{ transform: 'translateX(' + (R.w - W * 0.45) + 'px) scaleX(-1)' }, { transform: 'translateX(' + cx + 'px) scaleX(-1)', offset: 0.28 }, { transform: 'translateX(' + cx + 'px) scaleX(-1)', offset: 0.72 }, { transform: 'translateX(' + (-W) + 'px) scaleX(-1)' }], { duration: rm ? 2400 : 3800, easing: 'ease-in-out' }));
      if (!rm) { inner.animate([{ rotate: '0deg' }, { rotate: '0deg', offset: 0.3 }, { rotate: '-32deg', offset: 0.4 }, { rotate: '-22deg', offset: 0.48 }, { rotate: '-34deg', offset: 0.56 }, { rotate: '-6deg', offset: 0.68 }, { rotate: '0deg', offset: 0.72 }, { rotate: '0deg' }], { duration: 3800, easing: 'ease-in-out' });
        f1.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, iterations: 16, direction: 'alternate', easing: 'steps(1, end)' }); }
    } else if (kind === 'truck') {
      const H = Math.min(R.h * 0.62, R.w * 0.36); const W = H * 2; const body = paintTruck(H, k); const inner = div('in'); inner.style.cssText += ';position:relative;width:' + W + 'px;height:' + H + 'px'; inner.append(body);
      const D = H * 0.36; for (const wx of [0.36, 1.6]) { const wh = paintWheel(D, k); abs(wh, wx * H - D / 2, 0.72 * H - D / 2); inner.append(wh); if (!rm && !lean) wh.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 420, iterations: 9 }); }
      const L = H * 0.5; const lamp = paintLamp(L, k); abs(lamp, 1.62 * H - L / 2, 0.2 * H - L / 2); inner.append(lamp); lamp.animate([{ opacity: 1 }, { opacity: 0.1 }], { duration: 220, iterations: 16, direction: 'alternate', easing: 'steps(1, end)' });
      wrap.append(inner);
      done(wrap.animate([{ transform: 'translateX(' + (-W * 0.5) + 'px)' }, { transform: 'translateX(' + (R.w * 0.5 - W * 0.5) + 'px)', offset: 0.4 }, { transform: 'translateX(' + (R.w * 0.5 - W * 0.4) + 'px)', offset: 0.6 }, { transform: 'translateX(' + R.w + 'px)' }], { duration: rm ? 2200 : 3500, easing: 'ease-in-out' }));
      if (!rm && !lean) inner.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-3%)' }, { transform: 'translateY(0)' }], { duration: 180, iterations: 18 });
    }
  }
  private storm() {
    const rm = REDUCED.matches;
    // the flash over both panels (twice), then cloud, bolt and rain on every stage that has room
    if (!rm) this.flashEl.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.06 }, { opacity: 0.1, offset: 0.16 }, { opacity: 0.7, offset: 0.24 }, { opacity: 0, offset: 0.5 }, { opacity: 0.5, offset: 0.62 }, { opacity: 0 }], { duration: 1400 });
    this.panels.forEach((p, i) => { const R = p?.stage; if (!R || R.h < 60) return; const st = this.stages[i]; st.querySelector('.dact.storm')?.remove();
      const wrap = div('dact storm'); wrap.style.cssText = 'position:absolute;inset:0'; st.append(wrap); const k = this.k;
      const cw = R.w * 0.8, ch = Math.min(R.h * 0.42, cw * 0.4); const cloud = paintCloud(cw, ch, k); abs(cloud, (R.w - cw) / 2, 0); wrap.append(cloud);
      const rain = paintRainSheet(R.w, R.h, k); abs(rain, 0, 0); const rain2 = paintRainSheet(R.w, R.h, k); abs(rain2, 0, -R.h); wrap.append(rain, rain2);
      const bw = Math.min(R.w * 0.18, R.h * 0.3), bolt = paintBolt(bw, R.h * 0.75, k); abs(bolt, R.w * (i ? 0.3 : 0.55), ch * 0.6); wrap.append(bolt);
      const a = wrap.animate([{ opacity: 0, transform: 'translateY(-30%)' }, { opacity: 1, transform: 'translateY(0)', offset: 0.12 }, { opacity: 1, transform: 'translateY(0)', offset: 0.85 }, { opacity: 0, transform: 'translateY(-10%)' }], { duration: 3600 }); a.onfinish = () => wrap.remove(); a.oncancel = () => wrap.remove();
      if (!rm) for (const r of [rain, rain2]) r.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + R.h + 'px)' }], { duration: 500, iterations: 8 });
      bolt.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 0, offset: 0.16 }, { opacity: 1, offset: 0.24 }, { opacity: 0, offset: 0.4 }, { opacity: 0 }], { duration: 1400, fill: 'both' }); });
  }
  destroy() { for (const b of this.bds) b?.remove(); for (const s of this.stages) s.remove(); this.flashEl.remove(); }
}
