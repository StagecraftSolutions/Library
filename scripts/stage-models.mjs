#!/usr/bin/env node
// Erzeugt die 3D-Modelle der Bühnenteile (Platten, Füße, Verbinder, Geländer, Treppen), Traversen, Stative, Gelenkarme, Kettenzüge, Adapter, Lautsprecher, Scheinwerfer und LED-Module aus den Artikeldaten nach data/media/<id>.glb.
//   node scripts/stage-models.mjs           schreibt alle Modelle
//   node scripts/stage-models.mjs --check   prüft nur, ob die Dateien zu den Daten passen
// Eigene, vereinfachte Formen – keine Herstellerdateien. Maße in mm, geschrieben wird glTF in Metern, y nach oben.
// Ursprung: Platte = Mitte, y 0 ist die Oberkante des Belags. Fuß = Achse, y 0 ist die Standfläche. Verbinder = Mitte.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadAll, DATA } from './lib/articles.mjs';
import { trussModel, trussRails, stageExtra } from './lib/truss.mjs';
import { AUDIO } from './lib/audio.mjs';
import { LAMPS } from './lib/lamps.mjs';
import { ADAPTER } from './lib/adapter.mjs';
import { LEDWALL } from './lib/ledwall.mjs';
import { MATERIALS } from './lib/speakers.mjs';
import { slingModel, slingHitch } from './lib/sling.mjs';
import { PEOPLE } from './lib/people.mjs';
import { TREES } from './lib/trees.mjs';
import { BACKLINE } from './lib/instruments.mjs';
import { SITE } from './lib/site.mjs';

const COLOR = {
  alu: [.72, .74, .77], aluDark: [.5, .53, .57], steel: [.6, .63, .66], zinc: [.8, .82, .84], blue: [.09, .32, .68], black: [.13, .14, .16],
  brown: [.022, .019, .017], birch: [.79, .63, .43], beech: [.84, .69, .49], film: [.32, .22, .17], hole: [.07, .07, .08], bild: [.016, .017, .02],
};
// ---------- Grundkörper: Dreiecke je Farbe ----------
class Mesh {
  constructor() { this.p = {}; this.parts = { basis: this.p }; }
  part(id) { this.p = this.parts[id] ??= {}; }   // ab hier gehört alles zum beweglichen Teil id (motion im Artikel)
  tri(m, ...v) { (this.p[m] ??= []).push(...v[0], ...v[1], ...v[2]); }
  quad(m, a, b, c, d) { this.tri(m, a, b, c); this.tri(m, a, c, d); }
  box(m, x0, y0, z0, x1, y1, z1) {
    const P = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
    this.quad(m, P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)); this.quad(m, P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0));
    this.quad(m, P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1)); this.quad(m, P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0));
    this.quad(m, P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)); this.quad(m, P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1));
  }
  // Drehkörper um eine Achse durch c, von a bis b; ri = Innenradius (Rohr), n = Ecken
  cyl(m, axis, c, a, b, r, { ri = 0, n = 28, r2 = r, turn = 0 } = {}) {
    const at = (rad, i, t) => { const w = turn + i / n * 2 * Math.PI, u = rad * Math.cos(w), v = rad * Math.sin(w); return axis === 'y' ? [c[0] + v, t, c[1] + u] : axis === 'x' ? [t, c[0] + u, c[1] + v] : [c[0] + u, c[1] + v, t]; };
    for (let i = 0; i < n; i++) {
      this.quad(m, at(r, i, a), at(r, i + 1, a), at(r2, i + 1, b), at(r2, i, b));
      if (ri) {
        this.quad(m, at(ri, i + 1, a), at(ri, i, a), at(ri, i, b), at(ri, i + 1, b));
        this.quad(m, at(ri, i, a), at(ri, i + 1, a), at(r, i + 1, a), at(r, i, a)); this.quad(m, at(r2, i, b), at(r2, i + 1, b), at(ri, i + 1, b), at(ri, i, b));
      } else {
        const A = axis === 'y' ? [c[0], a, c[1]] : axis === 'x' ? [a, c[0], c[1]] : [c[0], c[1], a], B = axis === 'y' ? [c[0], b, c[1]] : axis === 'x' ? [b, c[0], c[1]] : [c[0], c[1], b];
        this.tri(m, A, at(r, i + 1, a), at(r, i, a)); this.tri(m, B, at(r2, i, b), at(r2, i + 1, b));
      }
    }
  }
  // Rundstab zwischen zwei Punkten
  rod(m, A, B, r, n = 14) {
    const d = B.map((v, i) => v - A[i]), l = Math.hypot(...d), a = d.map(v => v / l), h = Math.abs(a[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = x(a, h), ul = Math.hypot(...u0), u = u0.map(v => v / ul), w = x(a, u);
    const at = (P, i) => P.map((v, k) => v + r * (Math.cos(i / n * 2 * Math.PI) * u[k] + Math.sin(i / n * 2 * Math.PI) * w[k]));
    for (let i = 0; i < n; i++) { this.quad(m, at(A, i), at(A, i + 1), at(B, i + 1), at(B, i)); this.tri(m, A, at(A, i + 1), at(A, i)); this.tri(m, B, at(B, i), at(B, i + 1)); }
  }
  ball(m, [cx, cy, cz], r, n = 18) {
    const P = (i, j) => { const f = i / (n / 2) * Math.PI, g = j / n * 2 * Math.PI; return [cx + r * Math.sin(f) * Math.cos(g), cy - r * Math.cos(f), cz + r * Math.sin(f) * Math.sin(g)]; };
    for (let i = 0; i < n / 2; i++) for (let j = 0; j < n; j++) this.quad(m, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
  }
  // Rechteckrohr stehend (y), Außenmaß s, Wand w
  sq(m, x, z, y0, y1, s, w) {
    const h = s / 2;
    this.box(m, x - h, y0, z - h, x + h, y1, z - h + w); this.box(m, x - h, y0, z + h - w, x + h, y1, z + h);
    this.box(m, x - h, y0, z - h + w, x - h + w, y1, z + h - w); this.box(m, x + h - w, y0, z - h + w, x + h, y1, z + h - w);
  }
  size() { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const v of Object.values(this.parts).flatMap(Object.values)) for (let i = 0; i < v.length; i++) { a[i % 3] = Math.min(a[i % 3], v[i]); b[i % 3] = Math.max(b[i % 3], v[i]); } return b.map((x, i) => x - a[i]); }
  // Dreiecke mit Normalen und Texturlage (lib/solid.mjs): gleiche Ecken nur einmal, dazu Indizes
  indexed(m, id, view, acc) {
    const p = this.parts[id][m], { n, t } = this.x[m].get(this.parts[id]), seen = new Map(), idx = [], P = [], N = [], T = [], r = (v, k) => Math.round(v * k) / k + 0;
    for (let i = 0; i < p.length / 3; i++) {
      const v = [0, 1, 2].map(k => r(p[i * 3 + k], 100) / 1000), q = [0, 1, 2].map(k => r(n[i * 3 + k], 1000)), u = [r(t[i * 2], 1e4), r(t[i * 2 + 1], 1e4)], key = [v, q, u].join();
      if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...v); N.push(...q); T.push(...u); } idx.push(seen.get(key));
    }
    const add = (data, type, more) => { acc.push({ bufferView: view(data), componentType: data instanceof Float32Array ? 5126 : data instanceof Uint16Array ? 5123 : 5125, count: data.length / { SCALAR: 1, VEC2: 2, VEC3: 3 }[type], type, ...more }); return acc.length - 1; };
    const F = new Float32Array(P), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; F.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
    return { attributes: { POSITION: add(F, 'VEC3', { min: lo, max: hi }), NORMAL: add(new Float32Array(N), 'VEC3'), TEXCOORD_0: add(new Float32Array(T), 'VEC2') }, indices: add(P.length / 3 < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), 'SCALAR') };
  }
  glb(name, motion, hitches) {
    const ids = Object.keys(this.parts).filter(k => Object.keys(this.parts[k]).length), mats = [...new Set(ids.flatMap(k => Object.keys(this.parts[k])))], prims = ids.map(() => []), bufs = [], views = [], acc = []; let off = 0;
    for (const [k, id] of ids.entries()) for (const m of Object.keys(this.parts[id])) {
      if (this.x?.[m]) { prims[k].push({ ...this.indexed(m, id, d => { const pad = (4 - d.byteLength % 4) % 4; bufs.push(Buffer.from(d.buffer), Buffer.alloc(pad)); views.push({ buffer: 0, byteOffset: off, byteLength: d.byteLength, target: d.BYTES_PER_ELEMENT < 4 || d instanceof Uint32Array ? 34963 : 34962 }); off += d.byteLength + pad; return views.length - 1; }, acc), material: mats.indexOf(m) }); continue; }
      prims[k].push({ attributes: { POSITION: acc.length }, material: mats.indexOf(m) });
      const f = new Float32Array(this.parts[id][m].map(v => Math.round(v * 100) / 100 / 1000)), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      f.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
      bufs.push(Buffer.from(f.buffer)); views.push({ buffer: 0, byteOffset: off, byteLength: f.byteLength, target: 34962 });
      acc.push({ bufferView: views.length - 1, componentType: 5126, count: f.length / 3, type: 'VEC3', min: lo, max: hi }); off += f.byteLength;
    }
    // Texturen aus data/textures, jede Datei einmal
    const files = [], tex = f => { if (!files.includes(f)) files.push(f); return { index: files.indexOf(f) }; }, rich = m => { const x = MATERIALS[m]; return { name: m, doubleSided: true, pbrMetallicRoughness: { ...((x.color || x.alpha) && { baseColorFactor: [...(x.color || [1, 1, 1]), x.alpha || 1] }), ...(x.map && { baseColorTexture: tex(x.map) }), metallicFactor: x.metal || 0, roughnessFactor: x.rough }, ...(x.normal && { normalTexture: tex(x.normal) }), ...(x.mask && { alphaMode: 'MASK', alphaCutoff: .5 }), ...(x.alpha && { alphaMode: 'BLEND' }) }; };
    const materials = mats.map(m => this.x?.[m] ? rich(m) : { name: m, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [...COLOR[m], 1], metallicFactor: 0, roughnessFactor: .7 } });
    const images = files.map(f => { const b = readFileSync(join(DATA, 'textures', f)), pad = (4 - b.length % 4) % 4; bufs.push(b, Buffer.alloc(pad)); views.push({ buffer: 0, byteOffset: off, byteLength: b.length }); off += b.length + pad; return { name: f, mimeType: f.endsWith('.png') ? 'image/png' : 'image/jpeg', bufferView: views.length - 1 }; });
    const kids = id => { const c = ids.flatMap((x, k) => motion?.find(j => j.id === x)?.parent === id ? [k + 1] : []); return c.length ? { children: c } : {}; };
    const doc = { asset: { version: '2.0', generator: 'StageCraft Library stage-models' }, scene: 0, scenes: [{ nodes: [0] }], nodes: ids.length < 2 ? [{ mesh: 0, name }]   // bewegliche Teile hängen als Kinder an ihrem Elternteil
      : [{ name, children: ids.flatMap((id, k) => motion?.find(j => j.id === id)?.parent ? [] : [k + 1]) }, ...ids.map((id, k) => ({ mesh: k, name: id, ...kids(id), ...(motion?.find(j => j.id === id) && { extras: { motion: motion.find(j => j.id === id) } }), ...(hitches?.some(j => j.id === id) && { extras: { hitch: id } }) }))],
      meshes: ids.map((id, k) => ({ name: ids.length < 2 ? name : id, primitives: prims[k] })),
      materials, ...(images.length && { images, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }], textures: images.map((_, i) => ({ source: i, sampler: 0 })) }),
      accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
    let j = Buffer.from(JSON.stringify(doc)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
    const bin = Buffer.concat(bufs), h = Buffer.alloc(12), c = (len, t) => { const x = Buffer.alloc(8); x.writeUInt32LE(len, 0); x.writeUInt32LE(t, 4); return x; };
    h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8);
    return Buffer.concat([h, c(j.length, 0x4E4F534A), j, c(bin.length, 0x004E4942), bin]);
  }
}

// ---------- Platten ----------
function deck(a) {
  const M = new Mesh(), { w, h, d } = a.dimensions, X = w / 2, Z = d / 2, s = a.specs, niv = s.system === 'Nivtec', pt = s.panelThickness, top = niv ? 'brown' : /Siebdruck/.test(s.panel) && !/Buche/.test(s.panel) ? 'film' : 'beech';
  const lip = niv ? 6 : 5, web = 6, fl = 32, in_ = 14;   // Profil vereinfacht: Steg außen, Flansche nach innen
  for (const [x0, x1, z0, z1, sx, sz] of [[-X, X, Z - web, Z, 0, -1], [-X, X, -Z, -Z + web, 0, 1], [-X, -X + web, -Z + web, Z - web, 1, 0], [X - web, X, -Z + web, Z - web, -1, 0]]) {
    M.box('alu', x0, -h, z0, x1, 0, z1);
    const F = (y0, y1, f) => M.box('alu', sx > 0 ? x1 : sx < 0 ? x0 - f : x0 + web, y0, sz > 0 ? z1 : sz < 0 ? z0 - f : z0, sx > 0 ? x1 + f : sx < 0 ? x0 : x1 - web, y1, sz > 0 ? z1 + f : sz < 0 ? z0 : z1);
    F(-h, -h + 5, fl); F(-pt - 5, -pt, fl); if (!niv) F(-h + 34, -h + 38, in_);
  }
  M.box(top, -X + lip, -pt, -Z + lip, X - lip, 0 - (niv ? .5 : .5), Z - lip);
  // Nut (vorn/links) und Feder (hinten/rechts) als Farbband in der Außenfläche; bei Eco/Flexibel äußerer Nutenkanal rundum
  const band = (m, y0, y1, sides) => { const t = .6; if (sides.includes('f')) M.box(m, -X + 30, y0, Z - t, X - 30, y1, Z + .01); if (sides.includes('b')) M.box(m, -X + 30, y0, -Z - .01, X - 30, y1, -Z + t); if (sides.includes('l')) M.box(m, -X - .01, y0, -Z + 30, -X + t, y1, Z - 30); if (sides.includes('r')) M.box(m, X - t, y0, -Z + 30, X + .01, y1, Z - 30); };
  if (niv) { band('hole', -46, -30, 'fl'); band('aluDark', -46, -30, 'br'); } else if (/Eco|Flexibel/.test(s.series)) band('hole', -h + 30, -h + 44, 'fblr');
  // Beinaufnahmen
  const ins = Math.min(s.legInset ?? 60, d / 2 - 45);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (X - (s.legInset ?? 60)), z = sz * (Z - ins);
    if (niv) {
      M.cyl('aluDark', 'y', [x, z], -h + 2, -pt - 5, 33, { ri: 24.6 }); M.box('blue', x - sx * 34 - (sx > 0 ? 62 : 0), -h + 12, z - 7, x - sx * 34 + (sx > 0 ? 0 : 62), -h + 26, z + 7);
      M.cyl('hole', 'y', [x, z], -.5, -.02, 17);
    } else {
      const p = (u, v, y0, y1, b, c, m) => M.box(m, Math.min(sx * (X - u), sx * (X - u - b)), y0, Math.min(sz * (Z - v), sz * (Z - v - c)), Math.max(sx * (X - u), sx * (X - u - b)), y1, Math.max(sz * (Z - v), sz * (Z - v - c)));
      p(6, 6, -h + 1, -pt - 6, 100, 20, 'zinc'); p(6, 26, -h + 1, -pt - 6, 20, 80, 'zinc'); p(94, 94, -h + 14, -pt - 14, 12, 12, 'zinc');
      M.cyl('steel', 'x', [-h + 34, z], Math.min(sx * (X - 88), sx * (X - 128)), Math.max(sx * (X - 88), sx * (X - 128)), 5, { n: 12 });
      M.cyl('blue', 'x', [-h + 34, z], Math.min(sx * (X - 128), sx * (X - 146)), Math.max(sx * (X - 128), sx * (X - 146)), 24, { n: 16 });
    }
  }
  if (niv && w >= 1500) M.box('alu', -20, -h + 8, -Z + 38, 20, -pt - 5, Z - 38);   // Mittelstrebe
  if (!niv) for (let x = -X + 500; x < X - 100; x += 500) M.box('alu', x - 20, -h + 10, -Z + 38, x + 20, -pt - 5, Z - 38);
  return M;
}
// ---------- Füße ----------
function leg(a) {
  const M = new Mesh(), s = a.specs, niv = s.system === 'Nivtec', R = s.profileSize / 2, hs = (s.stageHeight ?? s.stageHeightMin) * 10, len = hs - (niv ? 12 : 25), run = a.motion?.[0].max ?? 0;
  if (niv) {
    const spin = s.legType !== 'fest', y0 = spin ? 62 : 14;
    if (spin) { M.cyl('blue', 'y', [0, 0], 0, 16, 45, { n: 6 }); M.cyl('steel', 'y', [0, 0], 16, y0 + 20, 12, { n: 18 }); M.cyl('steel', 'y', [0, 0], y0 - 22, y0 - 8, 19, { n: 6 }); }
    else M.box('blue', -30, 0, -30, 30, y0, 30);
    if (s.legType === 'teleskop') { const mid = Math.max(y0 + 60, Math.min(len * .38, len - 60 - run)); M.cyl('alu', 'y', [0, 0], y0, len - 20, s.profileInner / 2, { ri: s.profileInner / 2 - 4 }); for (let y = y0 + 20; y < len - 30; y += 50) M.cyl('hole', 'z', [0, y], s.profileInner / 2 - .5, s.profileInner / 2 + .3, 5, { n: 12 }); M.part('oberteil'); M.cyl('blue', 'y', [0, 0], mid, mid + 34, R + 5); M.cyl('alu', 'y', [0, 0], mid + 34, len, R, { ri: R - 4 }); }
    else M.cyl('alu', 'y', [0, 0], y0, len, R, { ri: R - s.wall });
    M.cyl('zinc', 'y', [0, 0], len - 14, len + .5, R + .4, { ri: 13 });
  } else {
    const wall = 3; M.box('black', -R, 0, -R, R, 8, R);
    if (s.legType === 'teleskop') { const mid = Math.max(60, Math.min(len * .3, len - 60 - run)), r = s.profileInner / 2; M.box('black', -r, 0, -r, r, 8, r); M.sq('alu', 0, 0, 8, len - 20, s.profileInner, wall); for (let y = 24; y < len - 30; y += 25) M.cyl('hole', 'z', [0, y], r - .5, r + .3, 4, { n: 10 }); M.part('oberteil'); M.sq('alu', 0, 0, mid, len, s.profileSize, 2.4); M.cyl('steel', 'z', [0, mid + 22], R, R + 14, 7, { n: 12 }); M.box('black', -20, mid + 17, R + 14, 20, mid + 27, R + 22); }
    else M.sq('alu', 0, 0, 8, len, s.profileSize, wall);
  }
  return M;
}
// ---------- Verbinder (Formen nach Abbildung, Maße angenommen) ----------
const wing = (M, x, y, z) => { M.box('black', x - 26, y - 4, z, x + 26, y + 4, z + 14); M.cyl('black', 'z', [x, y], z - 6, z + 14, 10, { n: 16 }); };
function coupler(M, r2, turn) {   // zwei Schellen Rücken an Rücken
  const R = 24.15, half = (axis, c, r) => { M.cyl('zinc', axis, c, -25, 25, r + 7, { ri: r }); };
  half('x', [0, -R - 9], R);
  if (turn) half('x', [0, r2 + 9], r2); else M.cyl('zinc', 'y', [0, r2 + 9], -25, 25, r2 + 7, { ri: r2 });
  M.cyl('steel', 'z', [0, 0], -9, 9, 17, { n: 20 });
  for (const z of [-R - 9, r2 + 9]) M.cyl('steel', z < 0 || turn ? 'y' : 'z', z < 0 ? [0, z - 36] : turn ? [0, z + (r2 + 12)] : [38, 0], z < 0 || turn ? -30 : z - 30, z < 0 || turn ? 34 : z + 30, 7, { n: 12 });
}
const legClamp = (n, s) => M => {
  const g = 8, p = s + g, L = s * 2 + g + 70, t = 6;
  for (const z of n === 4 ? [-(p / 2 + s / 2 + t), p / 2 + s / 2] : [-(s / 2 + t), s / 2]) { M.box('zinc', -L / 2, -22, z, L / 2, 22, z + t); for (const y of [-22, 16]) M.box('zinc', -L / 2, y, z < 0 ? z - 8 : z + t, L / 2, y + 6, z < 0 ? z : z + t + 8); }
  const Z = n === 4 ? p / 2 + s / 2 + t : s / 2 + t; M.cyl('steel', 'z', [0, 0], -Z - 12, Z + 12, 5, { n: 12 }); M.cyl('steel', 'z', [0, 0], -Z - 16, -Z, 10, { n: 6 }); wing(M, 0, 0, Z + 8);
  if (n === 4) M.box('zinc', -L / 2, -18, -3, L / 2, 18, 3);
};
const plateClamp = (m, t) => M => {
  M.box(m, -45, -30, -34, 45, -30 + t, 34); M.box(m, -45, -30, -34, 45, 34, -34 + t); M.box(m, -45, -30, 34 - t, 45, 34, 34);
  M.box(m, -45, 28, -34, 45, 34, -20); M.box(m, -45, 28, 20, 45, 34, 34); M.box('aluDark', -45, -30 + t + 1, -4, 45, -30 + t + 7, 4);
  M.cyl('steel', 'z', [0, 2], -44, 46, 5, { n: 12 }); M.cyl('steel', 'z', [0, 2], -46, -34, 9, { n: 6 }); wing(M, 0, 2, 44);
};
const stone = m => M => { M.box(m, -30, -22, -22, 30, -8, 22); M.box(m, -30, 8, -22, 30, 22, 22); M.box(m, -30, -8, -8, 30, 8, 8); M.cyl('steel', 'y', [0, 0], 22, 30, 9, { n: 6 }); };
const linkBar = w => M => { for (const x of [-w / 2, w / 2]) { M.cyl('zinc', 'y', [x, 0], -18, 18, 31, { ri: 24.15 }); } M.box('zinc', -w / 2 + 28, -14, -5, w / 2 - 28, 14, 5); for (const x of [-w / 2, w / 2]) M.cyl('steel', 'z', [x, 0], 28, 46, 6, { n: 12 }); };
const railLink = (w, strong) => M => {   // Geländerpfosten Ø 33,7 mm im Abstand w
  for (const x of [-w / 2, w / 2]) { M.cyl('zinc', 'y', [x, 0], -20, 20, 22, { ri: 17.2, n: 24 }); M.cyl('steel', 'z', [x, 0], 20, 36, 5, { n: 12 }); M.cyl('steel', 'z', [x, 0], 30, 38, 8, { n: 6 }); }
  for (const y of strong ? [-13, 13] : [0]) M.box('zinc', -w / 2 + 20, y - 6, -5, w / 2 - 20, y + 6, 5);
};
const spindle = L => M => { M.box('zinc', -75, 0, -75, 75, 6, 75); M.cyl('steel', 'y', [0, 0], 6, L, 19, { ri: 15 }); for (let y = 30; y < L - 90; y += 12) M.cyl('zinc', 'y', [0, 0], y, y + 5, 20.5, { n: 20 }); M.cyl('zinc', 'y', [0, 0], L * .45, L * .45 + 32, 29); M.box('zinc', -95, L * .45 + 10, -9, 95, L * .45 + 22, 9); };
const rosette = M => { for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4; M.cyl('zinc', 'y', [Math.sin(w) * 50, Math.cos(w) * 50], -4.5, 4.5, 15, { ri: 8, n: 14 }); } M.cyl('zinc', 'y', [0, 0], -4.5, 4.5, 42, { ri: 25 }); };
const pad = (w, h) => M => { M.cyl('blue', 'y', [0, 0], 0, h, w, { n: 36 }); M.cyl('blue', 'y', [0, 0], h, h + 9, w, { ri: w - 6, n: 36 }); };
const SHAPE = {
  nivtec_plattenverbinder: M => { M.box('alu', -60, -5, -16, 60, 5, 16); for (const x of [-38, 38]) M.cyl('steel', 'y', [x, 0], -34, 12, 9, { n: 18 }); },
  nivtec_beinverbinder_110: linkBar(110), nivtec_beinverbinder_150: linkBar(150),
  nivtec_nf_verbinder: M => { M.cyl('zinc', 'y', [-55, 0], -18, 18, 31, { ri: 24.15 }); M.box('zinc', -27, -14, -5, 42, 14, 5); M.box('zinc', 42, -26, -28, 50, 26, 28); M.box('zinc', 50, 18, -28, 66, 26, 28); M.cyl('steel', 'z', [-55, 0], 28, 46, 6, { n: 12 }); },
  // Geländer: y 0 ist die Oberkante des Podests, Verbinder haben ihre Mitte zwischen den Pfosten
  nivtec_adapter_48: M => { M.cyl('alu', 'y', [0, 0], -120, -14, 24.15, { ri: 20.15 }); M.cyl('zinc', 'y', [0, 0], -16, -2, 24.4, { ri: 8 }); },
  nivtec_gelaenderbolzen: M => { M.cyl('zinc', 'y', [0, 0], -34, 0, 8); M.cyl('zinc', 'y', [0, 0], 0, 8, 40, { n: 40 }); M.cyl('zinc', 'y', [0, 0], 8, 18, 15, { n: 6 }); M.cyl('zinc', 'y', [0, 0], 18, 160, 13, { n: 24 }); M.cyl('zinc', 'y', [0, 0], 160, 168, 13, { r2: 9, n: 24 }); },
  nivtec_gelaenderverbinder_150: railLink(150, true), nivtec_gelaenderverbinder_110: railLink(110), nivtec_eck_gelaenderverbinder: M => {
    for (const x of [-22.5, 22.5]) M.cyl('zinc', 'y', [x, 0], -15, 15, 21.5, { ri: 17.2, n: 24 });
    M.box('zinc', -5, -15, -20, 5, 15, 20); M.cyl('steel', 'z', [0, 0], 18, 40, 5, { n: 12 }); M.cyl('steel', 'z', [0, 0], 34, 42, 9, { n: 6 }); },
  nivtec_auflagebolzen_39: M => { M.cyl('zinc', 'y', [0, 0], -90, 0, 19.5); M.cyl('zinc', 'y', [0, 0], 0, 8, 32); M.cyl('zinc', 'y', [0, 0], 8, 60, 13); },
  nivtec_stufenfuss_20: M => { M.cyl('alu', 'y', [0, 0], 0, 200, 24.15, { ri: 20.15 }); M.cyl('zinc', 'y', [0, 0], 186, 200.5, 24.5, { ri: 13 }); },
  nivtec_bodenschoner_fuss: pad(40, 4), nivtec_bodenschoner_grundplatte: pad(55, 4), nivtec_bodenschoner_spindel: M => { M.box('blue', -85, 0, -85, 85, 5, 85); for (const s of [-1, 1]) { M.box('blue', -85, 5, s * 82 - 3, 85, 14, s * 82 + 3); M.box('blue', s * 82 - 3, 5, -79, s * 82 + 3, 14, 79); } },
  layher_spindel_60: spindle(600), layher_spindel_80: spindle(800),
  layher_anfangsstueck: M => { M.cyl('zinc', 'y', [0, 0], -90, 90, 28, { ri: 24.5 }); rosette(M); }, layher_rosette: M => { rosette(M); M.cyl('zinc', 'y', [0, 0], -26, 26, 31, { ri: 24.5 }); M.cyl('steel', 'x', [0, 38], -26, 26, 6, { n: 12 }); },
  layher_drehkupplung: M => coupler(M, 24.15, 1), layher_normalkupplung: M => coupler(M, 24.15, 0), altrad_drehkupplung_48_38: M => coupler(M, 19, 1),
  buetec_klammer_kunststoff: plateClamp('black', 9), buetec_klammer_zink: plateClamp('zinc', 7), buetec_klemmstein_eco: stone('black'), buetec_klemmstein_flexibel: M => { stone('black')(M); M.cyl('steel', 'z', [0, 0], 8, 34, 7, { n: 6 }); },
};
function connector(a) {
  const M = new Mesh(), s = a.specs;
  if (/^nivtec_rohr_/.test(a.id)) M.cyl('alu', 'x', [0, 0], -s.length / 2, s.length / 2, s.profileSize / 2, { ri: s.profileSize / 2 - s.wall, n: 36 });
  else if (/^nivtec_adapterleiste/.test(a.id)) { const L = s.length / 2; M.box('alu', -L, -4, -25, L, 0, 25); M.box('alu', -L, 0, -25, L, 30, -21); M.box('alu', -L, -30, 21, L, -4, 25); }
  else if (/^buetec_beinklammer/.test(a.id)) legClamp(s.legs, s.profileSize)(M);
  else if (SHAPE[a.id]) SHAPE[a.id](M);
  else return null;
  return M;
}

// ---------- Stative und Arme mit Gelenken (Formen nach Abbildung, nicht belegte Maße angenommen) ----------
const gooseneck = a => {
  const M = new Mesh(), L = a.dimensions.h, R = a.dimensions.w / 2, [f] = a.motion, y0 = f.origin[1], y1 = y0 + f.length, n = Math.round(f.length / 9), h = f.length / n, seg = 12;
  M.cyl('steel', 'y', [0, 0], 0, 10, 4.7, { n: 16 }); M.cyl('black', 'y', [0, 0], 10, y0, R, { n: 24 });   // Außengewinde 3/8″
  M.part(f.id);
  const ring = (y, r, i) => [r * Math.sin(i / seg * 2 * Math.PI), y, r * Math.cos(i / seg * 2 * Math.PI)];
  for (let k = 0; k < n; k++) for (const [a0, a1, r0, r1] of [[0, .5, R - 1, R], [.5, 1, R, R - 1]]) for (let i = 0; i < seg; i++) M.quad('black', ring(y0 + (k + a0) * h, r0, i), ring(y0 + (k + a0) * h, r0, i + 1), ring(y0 + (k + a1) * h, r1, i + 1), ring(y0 + (k + a1) * h, r1, i));
  M.cyl('black', 'y', [0, 0], y1, L, R, { ri: 4.8, n: 24 });
  return M;
};
// Mikrofonstativ: Standrohr mit Spannmuffe, darin das Auszugrohr
const micTube = (M, H, y0) => { M.cyl('black', 'y', [0, 0], y0, H - 80, 10.5, { ri: 9 }); M.cyl('black', 'y', [0, 0], H - 170, H - 78, 14.5); M.part('hoehe'); M.cyl('black', 'y', [0, 0], y0 + 5, H - 28, 8); };
const boom = (M, a, H) => {   // Schwenkarm, Drehpunkt auf Höhe H
  const L = a.motion.find(j => j.id === 'ausleger').zero, R = (m, p, q, r) => M.rod(m, [p[0], H + p[1], p[2]], [q[0], H + q[1], q[2]], r);
  M.part('drehung'); M.cyl('black', 'y', [0, 0], H - 38, H - 16, 12); M.box('black', -9, H - 20, -17, 9, H + 12, -11); M.box('black', -9, H - 20, 11, 9, H + 12, 17); M.box('black', -9, H - 22, -17, 9, H - 16, 17);
  M.part('neigung'); M.cyl('black', 'z', [0, H], -11, 11, 15); R('steel', [0, 0, 17], [0, 0, 30], 5); R('black', [0, 5, 34], [0, -38, 40], 5);
  R('black', [-230, 0, 0], [240, 0, 0], 7.5); R('black', [-235, 0, 0], [-160, 0, 0], 12); R('black', [215, 0, 0], [245, 0, 0], 11); R('black', [230, 0, 8], [230, 0, 26], 5);
  M.part('ausleger'); R('black', [-120, 0, 0], [L - 15, 0, 0], 5.5); R('black', [L - 27, 0, 0], [L - 11, 0, 0], 9); R('steel', [L - 11, 0, 0], [L, 0, 0], 4.7);
  return M;
};
// Tellerstativ. d Sockeldurchmesser, h Sockelhöhe, tube = Lautsprecherrohr statt Mikrofongewinde
const plate = ({ d, h, tube }) => a => {
  const M = new Mesh(), H = a.specs.minHeight, R = d / 2;
  M.cyl('black', 'y', [0, 0], 0, 5, R - 4, { n: 64 }); M.cyl('black', 'y', [0, 0], 5, h * .6, R, { n: 64 }); M.cyl('black', 'y', [0, 0], h * .6, h, R, { r2: R * .82, n: 64 }); M.cyl('black', 'y', [0, 0], h, h + 26, 19, { r2: 13 });
  if (tube) {
    M.cyl('black', 'y', [0, 0], h, H - 260, 20, { ri: 18 }); M.cyl('black', 'y', [0, 0], H - 330, H - 255, 26); M.rod('black', [0, H - 295, 20], [0, H - 295, 62], 6); M.rod('black', [-24, H - 295, 62], [24, H - 295, 62], 7);
    M.part('hoehe'); M.cyl('black', 'y', [0, 0], h + 30, H, tube / 2); return M;
  }
  micTube(M, H, h); if (a.motion.length > 1) return boom(M, a, H);
  M.cyl('black', 'y', [0, 0], H - 28, H - 11, 10); M.cyl('steel', 'y', [0, 0], H - 11, H, 4.7);
  return M;
};
// Dreibein mit Streben. d Standfläche, tubes Rohrdurchmesser von außen nach innen, leg Fußrohr, stud = Zapfen 16 mm, crank = Kurbel
const tripod = ({ d, tubes, leg = 22, stud, crank }) => a => {
  const M = new Mesh(), H = a.specs.minHeight, n = tubes.length, y0 = 90, end = stud ? H - 42 : H, top = k => k === n - 1 ? end : end - (stud ? 0 : 170) - (n - 1 - k) * 45;
  const hub = H * .5, low = H * .2, R = d / 2, r0 = tubes[0] / 2;
  const tube = k => { M.cyl('black', 'y', [0, 0], y0 + k * 4, top(k), tubes[k] / 2); if (k < n - 1) { M.cyl('black', 'y', [0, 0], top(k) - 62, top(k) + 4, tubes[k] / 2 + 6); M.rod('steel', [0, top(k) - 30, tubes[k] / 2 + 4], [0, top(k) - 30, tubes[k] / 2 + 24], 5); M.rod('black', [-22, top(k) - 30, tubes[k] / 2 + 28], [22, top(k) - 30, tubes[k] / 2 + 28], 6); } };
  tube(0); for (const y of [hub, low]) M.cyl('black', 'y', [0, 0], y - 28, y + 28, r0 + 9);
  for (let k = 0; k < 3; k++) {
    const w = k * 2 * Math.PI / 3 + Math.PI / 2, P = (r, y, s = 0) => [r * Math.cos(w) - s * Math.sin(w), y, r * Math.sin(w) + s * Math.cos(w)], at = f => [r0 + 14 + (R - 20 - r0 - 14) * f, hub + (18 - hub) * f];
    M.rod('black', P(r0 + 4, hub), P(r0 + 16, hub), 12); M.rod('black', P(...at(0)), P(...at(1)), leg / 2); M.rod('black', P(...at(.96)), P(R, 14), leg / 2 + 5); M.ball('black', P(R - 12, 16), 16, 12);
    for (const s of [-1, 1]) M.rod('black', P(r0 + 4, low, s * 9), P(...at(.55), s * 13), 6);
  }
  if (crank) { const y = top(0) - 130; M.box('black', -34, y - 45, -r0 - 58, 34, y + 45, -r0 + 4); M.rod('steel', [34, y, -r0 - 28], [70, y, -r0 - 28], 7); M.rod('steel', [66, y, -r0 - 28], [66, y - 120, -r0 - 28], 7); M.rod('black', [66, y - 120, -r0 - 28], [150, y - 120, -r0 - 28], 13); }
  for (let k = 1; k < n; k++) { M.part(n > 2 ? `auszug${k}` : 'hoehe'); tube(k); }
  if (stud) { M.cyl('black', 'y', [0, 0], end - 70, end, tubes[n - 1] / 2 + 4); M.cyl('steel', 'y', [0, 0], end, H, 8); M.cyl('steel', 'y', [0, 0], end + 16, end + 22, 6.5); M.rod('black', [0, end - 34, tubes[n - 1] / 2], [0, end - 34, tubes[n - 1] / 2 + 34], 8); }
  return M;
};
// Gabellift: fünf Profile hintereinander, vorn der Schlitten mit den Gabeln (z nach vorn)
const forklift = a => {
  const M = new Mesh(), H = a.specs.minHeight, D = 48, W = 75, z0 = -140, Z = k => z0 + k * D, F = a.motion[0].zero, X = 900, top = H - 10;
  const bar = (m, A, B, s) => M.rod(m, A, B, s, 4);
  const profile = k => { M.box('black', -W, 150 + k * 6, Z(k), W, top - k * 4, Z(k) + D - 3); M.cyl('zinc', 'x', [top - 45, Z(k) + D / 2], -W - 6, W + 6, 11); M.box('blue', W, top - 260, Z(k) + 14, W + 12, top - 205, Z(k) + 32); };
  for (const x of [-1, 1]) M.box('black', x * 215 - 35, 125, -330, x * 215 + 35, 195, 230);
  M.box('black', -215, 125, -300, 215, 195, -230); M.box('black', -215, 125, z0, 215, 150, z0 + 5 * D);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const c = [x * 215, z < 0 ? -290 : 190], f = [x * X, z * 1000]; const at = (t, y) => [c[0] + (f[0] - c[0]) * t, y, c[1] + (f[1] - c[1]) * t];
    M.rod('black', at(0, 160), at(1, 160), 40, 4); M.rod('zinc', at(.965, 20), at(.965, 330), 11); M.cyl('zinc', 'y', [at(.965, 0)[0], at(.965, 0)[2]], 0, 16, 50); M.rod('zinc', at(.965, 325), [at(.965, 0)[0] - x * 90, 325, at(.965, 0)[2]], 8); M.ball('black', [at(.965, 0)[0] - x * 90, 350, at(.965, 0)[2]], 20, 12);
    M.rod('black', at(.86, 200), [x * (W + 12), top - 110, z0 + 20], z > 0 ? 22 : 12);
    M.cyl('zinc', 'x', [62, z < 0 ? -300 : 200], x * 215 - 18, x * 215 + 18, 60); M.box('zinc', x * 215 - 26, 60, (z < 0 ? -300 : 200) - 22, x * 215 + 26, 128, (z < 0 ? -300 : 200) + 22);
  }
  M.cyl('zinc', 'x', [H * .72, z0 - 95], -45, 45, 85); M.box('black', 45, H * .72 - 100, z0 - 160, 125, H * .72 + 70, z0 - 4); M.rod('steel', [125, H * .72 - 40, z0 - 80], [160, H * .72 - 40, z0 - 80], 9); M.rod('steel', [156, H * .72 - 40, z0 - 80], [156, H * .72 - 300, z0 - 80], 9); M.rod('black', [156, H * .72 - 300, z0 - 80], [280, H * .72 - 300, z0 - 80], 16);
  M.rod('steel', [0, H * .72 + 80, z0 - 90], [0, top - 40, z0 - 12], 3); profile(0);
  for (let k = 1; k < 5; k++) { M.part(`profil${k + 1}`); profile(k); }
  M.part('gabel'); const zf = Z(5); M.box('black', -W - 6, F - 760, zf, W + 6, F - 20, zf + 55); M.box('black', -185, F - 75, zf + 20, 185, F, zf + 85);
  for (const x of [-1, 1]) M.box('black', x * 155 - 30, F - 60, zf + 85, x * 155 + 30, F, zf + 85 + 745);
  M.part('auflage'); for (const x of [-1, 1]) for (const z of [-1, 1]) M.box('zinc', x * 155 - 28, F, 437 + z * 32 - 4, x * 155 + 28, F + 22, 437 + z * 32 + 4);   // Anschläge vor und hinter dem Rohr
  return M;
};
// Haken mit Auflage im Ursprung (dir 1: Aufhängehaken, -1: Lasthaken nach unten), s Größe
const hook = (M, s, y0 = 0, dir = 1) => {
  const n = 20, R = 23 * s, d = 7.5 * s, P = (x, y) => [x, y0 + dir * y, 0], at = k => { const w = (-60 + k / n * 270) * Math.PI / 180; return P(R * Math.cos(w), -16 * s + R * Math.sin(w)); };
  for (let i = 0; i < n; i++) M.rod('steel', at(i), at(i + 1), d, 10);
  M.rod('steel', P(R * Math.cos(-Math.PI / 3), -16 * s - R * Math.sin(Math.PI / 3)), P(0, -62 * s), d, 10); M.rod('zinc', P(-20 * s, -26 * s), P(-3 * s, -52 * s), 3 * s, 8);
};
// Kettenzug als Kletterzug: Haken oben am Festpunkt (Ursprung = Auflage im Haken), Körper hängt an der Kette, unten die Öse für die Last.
// l/r Körper links und rechts der Kette, cl/cr davon Hauben, v/h davor und dahinter, g/m Kettenführung und Gehäuse, e Oberkante bis Mitte Öse,
// eye [Lochradius, Außenradius, Dicke], T Länge des Hakengeschirrs, s Hakengröße, o Überstand des Kettenspeichers, bag [Breite, Tiefe, Höhe]
const hoist = ({ l, r, cl = 124, cr = 25, v, h, g = 20, m = 127, e = 171.5, eye = [18.5, 36, 16], T = 204, s = 1, o = 50, bag }) => a => {
  const M = new Mesh(), Z = a.motion[0].zero, top = -Z + e, end = 14.5 * s - T, mid = -84 * s + (end + 84 * s) * .54, k = s > 1.3 ? 33 : 27.5;
  hook(M, s); M.cyl('steel', 'y', [0, 0], -84 * s, -58 * s, 11 * s); M.cyl('black', 'y', [0, 0], mid, -84 * s, k); M.cyl('black', 'y', [0, 0], end, mid, k - 4.5);
  M.part('koerper');
  const b = top - g - m;
  M.box('black', -40, top - g, -40, 40, top, 40); M.cyl('hole', 'y', [0, 0], top, top + .5, 11);
  M.box('black', -l + cl, b, -h + 8, r - cr, top - g, v); M.box('aluDark', -l + cl - 4, b + 4, -h + 12, -l + cl, top - g - 4, v - 4);
  if (cr > 25) M.box('aluDark', r - cr, b + 4, -h + 12, r - cr + 4, top - g - 4, v - 4);
  M.box('black', -l, b + 7, -h + 14, -l + cl - 4, top - g - 7, v - 6); M.box('black', r - cr + (cr > 25 ? 4 : 0), b + 7, -h + 14, r, top - g - 7, v - 6);   // Hauben: Motor links, Bremse oder Schützsteuerung rechts
  for (const x of [-l + 60, cr > 25 ? r - 60 : r - 12]) { M.rod('black', [x, top - g - 10, v - 20], [x, top + 18, v - 20], 6); M.rod('black', [x, top + 18, v - 20], [x, top + 18, -h + 30], 6); M.rod('black', [x, top + 18, -h + 30], [x, top - g - 10, -h + 30], 6); }
  const [ri, ra, t] = eye;
  M.box('steel', -t / 2, -Z + ri, -40, t / 2, b + 8, 40);   // Einlochöse: Lasche und Ring um die Lastachse
  for (let i = 0; i < 24; i++) { const at = (k, q) => { const w = k / 24 * 2 * Math.PI; return [0, -Z + q * Math.sin(w), q * Math.cos(w)]; }; for (const x of [-t / 2, t / 2]) { const P = (k, q) => { const p = at(k, q); return [x, p[1], p[2]]; }; M.quad('steel', P(i, ri), P(i + 1, ri), P(i + 1, ra), P(i, ra)); } for (const q of [ri, ra]) { const p = at(i, q), c = at(i + 1, q); M.quad('steel', [-t / 2, p[1], p[2]], [-t / 2, c[1], c[2]], [t / 2, c[1], c[2]], [t / 2, p[1], p[2]]); } }
  const [bw, bd, bh] = bag, bz = -h - o + bd / 2, by = Math.min(-Z - 6, b - 20);
  M.box('hole', -bw / 2, by - bh, bz - bd / 2, bw / 2, by, bz + bd / 2); M.box('black', -bw / 2 - 1, by - 34, bz - bd / 2 - 1, bw / 2 + 1, by - 8, bz + bd / 2 + 1);
  for (const x of [-60, 60]) M.rod('steel', [x, by, bz], [x, b + 7, -h + 30], 4);
  return M;
};
// Handkettenzug: Gehäuse fest am oberen Haken, der Lasthaken fährt. Vorn das Rad mit der Bedienkette.
const handhoist = ({ l, r, c, f, back, y, x: [x0, x1], z }) => a => {
  const M = new Mesh(), Z = a.motion[0].zero, cx = (r - l) / 2, cy = -y - c / 2;
  hook(M, 1.3); M.cyl('steel', 'y', [0, 0], -y, -70, 13);
  M.box('black', -l + 6, -y - c, -24, r - 6, -y, 24); M.cyl('aluDark', 'z', [cx, cy], 24, f, c / 2 - 4); M.cyl('black', 'z', [cx, cy], f, f + .6, c / 2 - 28); M.cyl('aluDark', 'z', [cx, cy], -back, -24, c / 2 - 16);
  for (const X of [-l + 16, r - 16]) for (const Y of [-y - 10, -y - c + 10]) M.cyl('zinc', 'z', [X, Y], -28, 28, 6);
  for (const X of [x0, x1]) M.box('black', X - 12, -y - c + 2, z - 12, X + 12, -y - c + 40, z + 12);   // Führung der Bedienkette
  M.part('lasthaken');
  hook(M, 1.3, -Z, -1); M.cyl('steel', 'y', [0, 0], -Z + 70, -Z + 92, 13); M.cyl('black', 'y', [0, 0], -Z + 88, -Z + 117, 21);
  const R = (x1 - x0) / 2, n = 12, at = i => { const w = Math.PI + i / n * Math.PI; return [(x0 + x1) / 2 + R * Math.cos(w), -Z + 60 + R * Math.sin(w), z]; };
  for (let i = 0; i < n; i++) M.rod('zinc', at(i), at(i + 1), 4, 8);   // unterer Bogen der Bedienkette
  return M;
};
const HOIST = {   // Maßblätter der Hersteller, mm
  cm250: { l: 208, r: 101, v: 116, h: 104, bag: [170, 130, 480] }, mk250: { l: 205, r: 101, v: 117, h: 103, bag: [168, 143, 480] },
  sk500: { l: 228, r: 127, v: 127, h: 131, g: 28, m: 132, e: 218.5, eye: [18.5, 42.5, 18], T: 227, s: 1.2, o: 79, bag: [190, 190, 500] },
  sk1000: { l: 250, r: 167, cl: 132, cr: 35, v: 164, h: 153, g: 30, m: 165, e: 260.5, eye: [23.5, 47.5, 22], T: 240, s: 1.43, o: 73, bag: [190, 190, 600] },
};
const ARTICLE = {
  chainmaster_d8plus_ultra_250_18: hoist(HOIST.cm250), chainmaster_d8plus_250_18: hoist({ ...HOIST.cm250, r: 235, cr: 124 }), moveket_plusx_250_18: hoist(HOIST.mk250),
  chainmaster_d8plus_ultra_500_18: hoist(HOIST.sk500), chainmaster_d8plus_500_18: hoist({ ...HOIST.sk500, l: 251, cl: 147, r: 254, cr: 115 }), moveket_prostage_500_18: hoist({ ...HOIST.sk500, l: 225, r: 126 }),
  chainmaster_d8plus_ultra_1000_18: hoist(HOIST.sk1000), chainmaster_d8plus_1000_18: hoist({ ...HOIST.sk1000, r: 310, cr: 132 }), moveket_prostage_1000_18: hoist({ ...HOIST.sk1000, l: 249, v: 162, h: 154 }),
  fos_handkettenzug_1000_9: handhoist({ l: 58, r: 94, c: 152, f: 79, back: 66, y: 90, x: [-26, 67], z: 55 }),
  km_260: plate({ d: 250, h: 34 }), km_260_1: plate({ d: 250, h: 18 }), km_26085: plate({ d: 250, h: 18 }), km_26020: plate({ d: 250, h: 34 }), km_26050: plate({ d: 275, h: 20 }), km_26125: plate({ d: 275, h: 20 }), km_26735: plate({ d: 450, h: 24, tube: 35 }),
  km_21436: tripod({ d: 1150, tubes: [40, 35], leg: 25 }), km_213: tripod({ d: 1320, tubes: [40, 35], leg: 25, crank: true }), km_24640: tripod({ d: 1300, tubes: [40, 35, 30], leg: 25 }), km_24740: tripod({ d: 2000, tubes: [45, 40, 35], leg: 30, crank: true }),
  manfrotto_126bsu: tripod({ d: 1200, tubes: [40, 35, 30], leg: 22, stud: true }), manfrotto_087nwb: tripod({ d: 1500, tubes: [55, 45, 38], leg: 30, stud: true, crank: true }),
  vmb_tl_a300: forklift,
  km_210_9: a => {
    const M = new Mesh(), H = a.specs.minHeight;
    M.cyl('black', 'y', [0, 0], 48, 118, 27, { r2: 17 });
    for (let k = 0; k < 3; k++) { const w = k * 2 * Math.PI / 3 + Math.PI / 6, P = (r, y) => [r * Math.cos(w), y, r * Math.sin(w)]; M.rod('black', P(20, 72), P(300, 17), 8); M.rod('black', P(272, 22.5), P(318, 13.5), 13); }
    micTube(M, H, 100); return boom(M, a, H);
  },
  manfrotto_244n: () => {
    const M = new Mesh(), stud = (y0, y1) => { M.cyl('steel', 'y', [0, 0], y0, y1, 7.9, { n: 24 }); };
    stud(0, 28); M.cyl('steel', 'y', [0, 0], 10, 15, 6.8); M.ball('steel', [0, 38, 0], 12);
    M.part('kugel_unten'); M.cyl('black', 'y', [0, 0], 40, 72, 17, { r2: 14 }); M.cyl('black', 'y', [0, 0], 72, 240, 13); M.cyl('black', 'z', [0, 265], -17, -1, 27);
    M.box('black', -12, 235, -16, 12, 262, -1);
    M.part('ellenbogen'); M.cyl('black', 'z', [0, 265], 1, 17, 27); M.box('black', -12, 268, 1, 12, 295, 16); M.cyl('black', 'y', [0, 0], 290, 458, 13); M.cyl('black', 'y', [0, 0], 458, 490, 14, { r2: 17 });
    M.cyl('steel', 'z', [0, 265], 17, 26, 9); M.cyl('black', 'z', [0, 265], 26, 44, 24, { n: 10 });
    M.part('kugel_oben'); M.ball('steel', [0, 492, 0], 12); stud(502, 530);
    return M;
  },
  ...Object.fromEntries(Object.entries({ ...AUDIO, ...LAMPS, ...ADAPTER, ...LEDWALL, ...PEOPLE, ...TREES, ...BACKLINE, ...SITE }).map(([id, f]) => [id, a => f(a, new Mesh())])),
  km_22270: gooseneck, km_22280: gooseneck, km_22290: gooseneck,
};

const { articles, mountSystems } = loadAll(), trussSys = a => mountSystems[a.specs.system]?.truss;
const BUILD = { stage_deck: deck, stage_leg: leg, stage_connector: connector, truss: a => trussModel(a, trussSys(a), new Mesh()), stage_extra: a => stageExtra(a, new Mesh()), sling: a => slingModel(a, new Mesh()) };
const check = process.argv.includes('--check'), errs = [];
let n = 0, bytes = 0;
for (const { data: a } of articles) {
  if (!BUILD[a.kind] && !ARTICLE[a.id]) continue;
  if (a.kind === 'truss' && JSON.stringify(a.rails || []) !== JSON.stringify(trussRails(a, trussSys(a)))) { errs.push(`${a.id}: rails passt nicht zu dock (soll: ${JSON.stringify(trussRails(a, trussSys(a)))})`); continue; }
  const M = ARTICLE[a.id] ? ARTICLE[a.id](a) : a.kind === 'stage_leg' && a.specs.profileSize ? leg(a) : a.kind === 'stage_leg' ? null : BUILD[a.kind](a);
  if (!M) { errs.push(`${a.id}: keine Form in scripts/stage-models.mjs`); continue; }
  if (a.media?.model?.file !== `${a.id}.glb`) { errs.push(`${a.id}: media.model.file sollte ${a.id}.glb sein`); continue; }
  const [w, h, d] = M.size(), D = a.dimensions || {};   // belegte Maße müssen im Modell stimmen
  if (!a.media.model.schematic) for (const [k, v] of [['w', w], ['h', h], ['d', d]]) if (D[k] != null && Math.abs(D[k] - v) > (a.kind === 'truss' ? 1.2 : .5)) errs.push(`${a.id}: Modell ${k} = ${v.toFixed(1)} mm, Artikel ${D[k]} mm`);
  if (a.kind === 'sling') { const bad = a.hitches.find(({ clamps, hang, id }) => JSON.stringify({ ...(clamps && { clamps }), hang }) !== JSON.stringify(slingHitch(a, id))); if (bad) { errs.push(`${a.id}: hitches „${bad.id}“ passt nicht zur Nutzlänge (soll: ${JSON.stringify(slingHitch(a, bad.id))})`); continue; } }
  const moved = Object.keys(M.parts).slice(1).filter(id => !a.hitches?.some(j => j.id === id) && !(a.beam && id === 'klammer'));   // Klemme der Lampe: eigener Knoten ohne Bewegung
  if (moved.length !== (a.motion?.length || 0) || a.motion?.some(j => !moved.includes(j.id))) { errs.push(`${a.id}: motion im Artikel (${a.motion?.map(j => j.id) || '–'}) passt nicht zu den beweglichen Teilen im Modell (${moved.join() || '–'})`); continue; }
  const buf = M.glb(a.id, a.motion, a.hitches), file = join(DATA, 'media', `${a.id}.glb`);
  n++; bytes += buf.length;
  if (!check) writeFileSync(file, buf); else if (!existsSync(file) || !readFileSync(file).equals(buf)) errs.push(`${a.id}.glb passt nicht zu den Daten – node scripts/stage-models.mjs ausführen`);
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log(`${n} Modelle ${check ? 'geprüft' : 'geschrieben'} (${Math.round(bytes / 1024)} kB)`);
