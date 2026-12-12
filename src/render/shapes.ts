import * as THREE from 'three';

// round 18 ("a voxel/pixel toy"): the walls, rails and rubbers were boxes and 8-sided rods, one per physics segment, each
// face flat-shaded, so the arch read as a picket fence and every rail as a stair. They are now swept: one cross-section
// (a rounded wall, a round rail, an oval rubber) carried along each chain of joined segments, mitred at the joints, with
// smooth normals, so the light runs along a rail the way it does on turned and polished metal.

/** a cross-section point: [offset across the path (+ = the path's left), height, normal across, normal up] */
export type Prof = [number, number, number, number][];

/** a round rail of radius r with its centre at height h */
export function ringProf(r: number, h: number, n = 14): Prof {
  const p: Prof = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; p.push([r * Math.cos(a), h + r * Math.sin(a), Math.cos(a), Math.sin(a)]); } return p;
}
/** an oval (rubber band) w wide and hgt tall, standing on y0 */
export function ovalProf(w: number, hgt: number, y0: number, n = 14): Prof {
  const a2 = w / 2, b2 = hgt / 2, p: Prof = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; p.push([a2 * Math.cos(a), y0 + b2 + b2 * Math.sin(a), Math.cos(a) / a2, Math.sin(a) / b2]); } return p;
}
/** a wall th thick and hgt tall on y0, its top a full round (no hard edge for the pixels to step along) */
export function wallProf(th: number, hgt: number, y0: number, n = 8): Prof {
  const r = th / 2, p: Prof = [[-r, y0, -1, 0], [-r, y0 + hgt - r, -1, 0]];
  for (let i = 1; i < n; i++) { const a = Math.PI - (i / n) * Math.PI; p.push([r * Math.cos(a), y0 + hgt - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  p.push([r, y0 + hgt - r, 1, 0], [r, y0, 1, 0]); return p;
}

type V2 = [number, number];
/** sweep prof along a polyline in table metres (x right, y up the table; the scene's x, height, -y), mitred joints */
export function sweep(pts: V2[], prof: Prof, opt: { caps?: boolean; uScale?: number } = {}): THREE.BufferGeometry {
  const n = pts.length, P = prof.length, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const dir = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let acc = 0; const frames: { mx: number; my: number; k: number; t: V2 }[] = [];
  for (let i = 0; i < n; i++) {
    const d0 = i > 0 ? dir(pts[i - 1], pts[i]) : null, d1 = i < n - 1 ? dir(pts[i], pts[i + 1]) : null;
    const dA = d0 ?? d1!, dB = d1 ?? d0!;
    let mx = -dA[1] - dB[1], my = dA[0] + dB[0]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
    const k = 1 / Math.max(0.35, -mx * dA[1] + my * dA[0]);
    const tx = dA[0] + dB[0], ty = dA[1] + dB[1], tl = Math.hypot(tx, ty) || 1; frames.push({ mx, my, k, t: [tx / tl, ty / tl] });
    if (i > 0) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (let j = 0; j < P; j++) {
      const [o, h, no, nu] = prof[j]; const nl = Math.hypot(no, nu) || 1;
      pos.push(pts[i][0] + mx * o * k, h, -(pts[i][1] + my * o * k)); nor.push(mx * no / nl, nu / nl, -my * no / nl); uv.push(acc / (opt.uScale ?? 1), j / (P - 1));
    }
  }
  const quads: number[] = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < P - 1; j++) { const a = i * P + j, b = a + 1, c = a + P, d = c + 1; quads.push(a, c, b, b, c, d); }
  idx.push(...orient(quads, pos, nor));
  if (opt.caps) for (const [i, sg] of [[0, -1], [n - 1, 1]] as const) {
    const f = frames[i], base = pos.length / 3; let cx = 0, cy = 0, cz = 0;
    for (let j = 0; j < P; j++) { cx += pos[(i * P + j) * 3]; cy += pos[(i * P + j) * 3 + 1]; cz += pos[(i * P + j) * 3 + 2]; }
    const nx = f.t[0] * sg, nz = -f.t[1] * sg; pos.push(cx / P, cy / P, cz / P); nor.push(nx, 0, nz); uv.push(0, 0);
    for (let j = 0; j < P; j++) { pos.push(pos[(i * P + j) * 3], pos[(i * P + j) * 3 + 1], pos[(i * P + j) * 3 + 2]); nor.push(nx, 0, nz); uv.push(0, 0); }
    const fan: number[] = []; for (let j = 0; j < P - 1; j++) fan.push(base, base + 1 + j, base + 2 + j);
    idx.push(...orient(fan, pos, nor));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/** each triangle wound so its face looks the way its vertex normals do (the profiles run either way round) */
function orient(tris: number[], pos: number[], nor: number[]): number[] {
  const out: number[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]];
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const sx = nor[a * 3] + nor[b * 3] + nor[c * 3], sy = nor[a * 3 + 1] + nor[b * 3 + 1] + nor[c * 3 + 1], sz = nor[a * 3 + 2] + nor[b * 3 + 2] + nor[c * 3 + 2];
    if (fx * sx + fy * sy + fz * sz < 0) out.push(a, c, b); else out.push(a, b, c);
  }
  return out;
}

/** join segments that share end points into polylines (each segment used once) */
export function chains<S extends { ax: number; ay: number; bx: number; by: number }>(segs: S[]): V2[][] {
  const key = (x: number, y: number) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4);
  const at = new Map<string, number[]>(); segs.forEach((s, i) => { for (const k of [key(s.ax, s.ay), key(s.bx, s.by)]) { const l = at.get(k) ?? []; l.push(i); at.set(k, l); } });
  const used = new Set<number>(), out: V2[][] = [];
  const walk = (i: number, fromA: boolean): V2[] => {
    const line: V2[] = []; let s = segs[i]; let p: V2 = fromA ? [s.ax, s.ay] : [s.bx, s.by]; line.push(p);
    for (;;) {
      used.add(i); s = segs[i]; const q: V2 = key(s.ax, s.ay) === key(p[0], p[1]) ? [s.bx, s.by] : [s.ax, s.ay]; line.push(q); p = q;
      const nx = (at.get(key(p[0], p[1])) ?? []).filter(j => !used.has(j)); if (nx.length !== 1 || (at.get(key(p[0], p[1]))!.length > 2)) break; i = nx[0];
    }
    return line;
  };
  // start at loose ends first, then whatever is left (loops)
  segs.forEach((s, i) => { if (used.has(i)) return; if ((at.get(key(s.ax, s.ay))?.length ?? 0) === 1) out.push(walk(i, true)); else if ((at.get(key(s.bx, s.by))?.length ?? 0) === 1) out.push(walk(i, false)); });
  segs.forEach((_, i) => { if (!used.has(i)) out.push(walk(i, true)); });
  return out;
}

/** a turned piece from a (radius, height) profile, smooth-shaded */
export function turned(prof: [number, number][], seg = 20): THREE.BufferGeometry {
  return new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), seg);
}
