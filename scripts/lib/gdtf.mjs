// GDTF-Datei → Library-Artikel und GLB. Reine Umrechnung ohne Netz und ohne Dateizugriff, siehe docs/gdtf-share.md
// Was in der Datei fehlt, bleibt weg. Werte, die nur dem Vorgabewert des Formats entsprechen, stehen in optics.unset.
import { inflateRawSync } from 'node:zlib';

export const VERSION = 2;   // hochzählen, wenn sich das Ergebnis ändert: dann werden alle Geräte neu eingelesen
const MAX_INFLATE = 300e6, MAX_NODES = 5000, MAX_FLOATS = 30e6;

// ---------- ZIP ----------
export function unzip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('keine gültige GDTF-Datei');
  const files = new Map(); let p = b.readUInt32LE(e + 16), left = MAX_INFLATE;
  for (let n = b.readUInt16LE(e + 10); n--;) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('ZIP-Verzeichnis beschädigt');
    const nl = b.readUInt16LE(p + 28), name = b.toString('utf8', p + 46, p + 46 + nl).replace(/\\/g, '/').replace(/^\.\//, '');
    files.set(name.toLowerCase(), { method: b.readUInt16LE(p + 10), size: b.readUInt32LE(p + 20), at: b.readUInt32LE(p + 42) });
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return name => {
    const z = files.get(name.toLowerCase()); if (!z) return null;
    const s = z.at + 30 + b.readUInt16LE(z.at + 26) + b.readUInt16LE(z.at + 28), raw = b.subarray(s, s + z.size);
    if (z.method !== 0 && z.method !== 8) throw new Error('unbekannte ZIP-Kompression');
    if (left <= 0) throw new Error('entpackt zu groß');
    const out = z.method ? inflateRawSync(raw, { maxOutputLength: left }) : raw;
    left -= out.length; return out;
  };
}

// ---------- XML: nur Elemente und Attribute, mehr nutzt GDTF nicht ----------
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const text = s => s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (m, h, d, n) => {
  if (n) return ENT[n] ?? m;
  const c = h ? parseInt(h, 16) : +d; return c <= 0x10FFFF ? String.fromCodePoint(c) : '';
});
export function parseXML(buf) {
  const s = (buf[0] === 0xFF && buf[1] === 0xFE ? buf.toString('utf16le') : buf.toString('utf8')).replace(/^\uFEFF/, '');
  const root = { tag: '', a: {}, k: [] }, stack = [root];
  for (const m of s.matchAll(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[?!][^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g)) {
    if (m[1]) { if (stack.length < 2 || stack.at(-1).tag !== m[1]) throw new Error('description.xml ist nicht lesbar'); stack.pop(); }
    else if (m[2]) {
      const n = { tag: m[2], a: {}, k: [] };
      for (const q of m[3].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) n.a[q[1]] = text(q[2] ?? q[3]);
      stack.at(-1).k.push(n); if (!m[4]) stack.push(n);
    }
  }
  if (stack.length !== 1) throw new Error('description.xml ist nicht lesbar');
  return root;
}
const kids = (n, tag) => n?.k.filter(c => !tag || c.tag === tag) ?? [];
const kid = (n, ...path) => path.reduce((x, t) => x?.k.find(c => c.tag === t), n);
const at = (n, k) => n?.a[k] ?? '';
const num = (n, k) => { const v = parseFloat(at(n, k)); return Number.isFinite(v) ? v : null; };
const all = (n, out = []) => { for (const c of n?.k ?? []) { out.push(c); all(c, out); } return out; };
const r = (v, d = 0) => { const f = 10 ** d; return Math.round(v * f) / f + 0; };
const span = l => l.length ? [Math.min(...l), Math.max(...l)] : null;

// ---------- Lage: 3×4-Matrix, zeilenweise, Verschiebung in der letzten Spalte ----------
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const matrix = s => { const v = (s.match(/[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number); return v.length === 16 && v.every(Number.isFinite) ? v.slice(0, 12) : ID; };
const mul = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let c = 0; c < 4; c++) o.push(a[i * 4] * b[c] + a[i * 4 + 1] * b[4 + c] + a[i * 4 + 2] * b[8 + c] + (c === 3 ? a[i * 4 + 3] : 0)); return o; };
const move = (m, p) => { const o = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) o[i + k] = m[k * 4] * p[i] + m[k * 4 + 1] * p[i + 1] + m[k * 4 + 2] * p[i + 2] + m[k * 4 + 3]; return o; };
const LIB = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0];     // GDTF: z oben, y in die Bühne → Library: y oben, z nach vorn
const point = m => { const q = mul(LIB, m); return [q[3], q[7], q[11]].map(v => r(v * 1000, 1)); };
const dir = (m, c) => { const q = mul(LIB, m), v = [q[c], q[4 + c], q[8 + c]], l = Math.hypot(...v) || 1; return v.map(x => r(x / l, 5)); };

// ---------- Netze ----------
const GREY = [0.42, 0.45, 0.49];
// glTF-Farben sind linear; Schwarz etwas anheben, damit Kanten und Flächen erkennbar bleiben
const tint = c => c ? c.map(v => r(0.32 + 0.68 * Math.max(0, Math.min(1, v)) ** (1 / 2.2), 3)) : GREY;
function read3DS(b) {
  const parts = [];
  const walk = (p, end, obj) => {
    while (p + 6 <= end) {
      const id = b.readUInt16LE(p), len = b.readUInt32LE(p + 2), stop = Math.min(p + len, end); let q = p + 6;
      if (len < 6) return;
      if (id === 0x4D4D || id === 0x3D3D) walk(q, stop);
      else if (id === 0x4000) { while (q < stop && b[q]) q++; walk(q + 1, stop); }
      else if (id === 0x4100) {
        const m = {}; walk(q, stop, m);
        if (m.v && m.f) { const pos = new Float32Array(m.f.length * 3); m.f.forEach((i, k) => pos.set(m.v.subarray(i * 3, i * 3 + 3), k * 3)); parts.push({ pos, color: null }); }
      } else if (id === 0x4110 && obj) { const n = b.readUInt16LE(q) * 3; obj.v = Float32Array.from({ length: n }, (_, i) => b.readFloatLE(q + 2 + i * 4)); }
      else if (id === 0x4120 && obj) { const n = b.readUInt16LE(q); obj.f = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) obj.f.push(b.readUInt16LE(q + 2 + i * 8 + k * 2)); }
      p += len;
    }
  };
  walk(0, b.length); return parts;
}
const TYPES = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 0], 5126: [Float32Array, 0] };
function readGLB(b) {
  if (b.readUInt32LE(0) !== 0x46546C67) throw new Error('kein GLB');
  let json, bin;
  for (let o = 12; o + 8 <= b.length;) { const len = b.readUInt32LE(o), t = b.readUInt32LE(o + 4), c = b.subarray(o + 8, o + 8 + len); if (t === 0x4E4F534A) json = JSON.parse(c.toString('utf8')); else if (t === 0x004E4942) bin = c; o += 8 + len; }
  if (json.extensionsRequired?.some(x => !/KHR_(materials|texture|mesh_quantization)/.test(x))) throw new Error('komprimiertes Netz');
  const acc = i => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], [T, max] = TYPES[a.componentType], n = a.type === 'SCALAR' ? 1 : +a.type.slice(3), es = T.BYTES_PER_ELEMENT;
    const off = (v.byteOffset || 0) + (a.byteOffset || 0), step = v.byteStride || n * es, out = new (a.normalized ? Float32Array : T)(a.count * n);
    const el = new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + (a.count - 1) * step + n * es + (es - ((a.count - 1) * step + n * es) % es) % es));
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = a.normalized ? el[k * step / es + c] / max : el[k * step / es + c];
    return out;
  };
  const trs = n => {
    if (n.matrix) { const m = n.matrix; return [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14]]; }
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, c, d] = n.scale || [1, 1, 1], [t, u, v] = n.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y - z * w) * c, 2 * (x * z + y * w) * d, t, 2 * (x * y + z * w) * a, (1 - 2 * (x * x + z * z)) * c, 2 * (y * z - x * w) * d, u, 2 * (x * z - y * w) * a, 2 * (y * z + x * w) * c, (1 - 2 * (x * x + y * y)) * d, v];
  };
  const parts = [], visit = (i, up, depth) => {
    const n = json.nodes[i], m = mul(up, trs(n)); if (depth > 60) return;
    if (n.mesh !== undefined) for (const q of json.meshes[n.mesh].primitives) {
      if ((q.mode ?? 4) !== 4 || q.attributes.POSITION === undefined) continue;
      const P = acc(q.attributes.POSITION), idx = q.indices !== undefined ? acc(q.indices) : null, cnt = idx ? idx.length : P.length / 3, pos = new Float32Array(cnt * 3);
      for (let k = 0; k < cnt; k++) { const j = (idx ? idx[k] : k) * 3; pos[k * 3] = P[j]; pos[k * 3 + 1] = P[j + 1]; pos[k * 3 + 2] = P[j + 2]; }
      const c = json.materials?.[q.material]?.pbrMetallicRoughness?.baseColorFactor;
      parts.push({ pos: move(m, pos), color: c ? c.slice(0, 3) : null });
    }
    for (const c of n.children || []) visit(c, m, depth + 1);
  };
  for (const i of json.scenes?.[json.scene ?? 0]?.nodes ?? json.nodes.map((_, i) => i)) visit(i, [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0], 0);   // glTF y oben → GDTF z oben
  return parts;
}
// Grundkörper, wenn eine Datei kein lesbares Modell mitbringt
function primitive(type, [l, w, h]) {
  const t = [], quad = (a, b, c, d) => t.push(...a, ...b, ...c, ...a, ...c, ...d);
  if (/cylinder/i.test(type)) for (let i = 0, n = 32; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => [Math.cos(k / n * 2 * Math.PI) * l / 2, Math.sin(k / n * 2 * Math.PI) * w / 2]);
    quad([...a, -h / 2], [...b, -h / 2], [...b, h / 2], [...a, h / 2]);
    t.push(0, 0, h / 2, ...a, h / 2, ...b, h / 2, 0, 0, -h / 2, ...b, -h / 2, ...a, -h / 2);
  } else {
    const v = (x, y, z) => [x * l / 2, y * w / 2, z * h / 2];
    for (const s of [-1, 1]) { const q = s > 0 ? quad : (a, b, c, d) => quad(d, c, b, a); q(v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1)); q(v(1, s, -1), v(-1, s, -1), v(-1, s, 1), v(1, s, 1)); q(v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s)); }
  }
  return [{ pos: new Float32Array(t), color: null }];
}
const bounds = parts => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.pos.length; i++) { const k = i % 3, v = p.pos[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  return [lo, hi];
};
function writeGLB(nodes, joints) {
  const mats = [], bin = [], views = [], accs = [], meshes = []; let off = 0;
  const mesh = parts => {
    const by = new Map(); for (const p of parts) { const k = tint(p.color).join(); if (!by.has(k)) by.set(k, []); by.get(k).push(p.pos); }
    const prims = [...by].map(([k, list]) => {
      let m = mats.indexOf(k); if (m < 0) m = mats.push(k) - 1;
      const pos = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of list) { pos.set(a, o); o += a.length; }
      const [min, max] = bounds([{ pos }]), b = Buffer.from(pos.buffer);
      views.push({ buffer: 0, byteOffset: off, byteLength: b.length, target: 34962 }); bin.push(b); off += b.length;
      return { attributes: { POSITION: accs.push({ bufferView: views.length - 1, componentType: 5126, count: pos.length / 3, type: 'VEC3', min, max }) - 1 }, material: m };
    });
    return meshes.push({ primitives: prims }) - 1;
  };
  const out = [{ name: 'fest' }, ...joints.map(j => ({ name: j.id, extras: { motion: j } }))], idx = id => id ? joints.findIndex(j => j.id === id) + 1 : 0;
  for (const [id, parts] of nodes) if (parts.length) out[idx(id)].mesh = mesh(parts);
  joints.forEach((j, i) => (out[idx(j.parent)].children ??= []).push(i + 1));
  let js = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'Stagecraft Library, aus GDTF' }, scene: 0, scenes: [{ nodes: [0] }], nodes: out, meshes, accessors: accs, bufferViews: views, buffers: [{ byteLength: off }],
    materials: mats.map(k => ({ pbrMetallicRoughness: { baseColorFactor: [...k.split(',').map(Number), 1], metallicFactor: 0, roughnessFactor: 0.7 }, doubleSided: true })) }));
  js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + off, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
  bh.writeUInt32LE(off, 0); bh.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([head, js, bh, ...bin]);
}

// ---------- DMX ----------
// DMX-Wert "Zahl/Bytes" auf das obere Byte gebracht (0–255), so zeigen ihn Pulte und Handbücher
const dmx8 = s => { const [v, n = '1'] = String(s).split('/'); return Math.max(0, Math.min(255, Math.floor((parseFloat(v) || 0) / 256 ** ((parseInt(n) || 1) - 1)))); };
const ranges = (list, last) => list.map((x, i) => ({ ...x, to: Math.max(x.from, (list.slice(i + 1).find(y => y.from > x.from)?.from ?? last + 1) - 1) }));
function dmxModes(type, wheels) {
  const roots = kids(kid(type, 'Geometries')), rootOf = new Map();
  for (const g of roots) for (const n of [g, ...all(g)]) if (n.a.Name) rootOf.set(n.a.Name, g);
  return kids(kid(type, 'DMXModes'), 'DMXMode').map(mode => {
    const main = roots.find(g => g.a.Name === at(mode, 'Geometry')) || roots[0], refs = new Map(), size = new Map();
    for (const g of all(main)) if (g.tag === 'GeometryReference') { const k = at(g, 'Geometry'); if (!refs.has(k)) refs.set(k, []); refs.get(k).push(g); }
    const channels = [];
    for (const c of kids(kid(mode, 'DMXChannels'), 'DMXChannel')) {
      const off = at(c, 'Offset').split(',').map(Number).filter(n => n > 0), brk = at(c, 'DMXBreak') || '1', root = rootOf.get(at(c, 'Geometry'));
      const logical = kids(c, 'LogicalChannel'), attrs = [...new Set(logical.map(l => at(l, 'Attribute')).filter(Boolean))];
      const functions = logical.flatMap(l => {
        const groups = new Map();   // Funktionen, die von einem anderen Kanal umgeschaltet werden, belegen denselben Bereich mehrfach
        const list = kids(l, 'ChannelFunction');
        for (const f of list.length ? list : [{ a: {}, k: [] }]) { const k = [at(f, 'ModeMaster'), at(f, 'ModeFrom')].join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ f, from: dmx8(at(f, 'DMXFrom') || '0/1') }); }
        return [...groups.values()].flatMap(g => ranges(g, 255)).map(({ f, from, to }) => {
          const w = wheels.find(x => x.name === at(f, 'Wheel').split('.')[0]), lo = num(f, 'PhysicalFrom'), hi = num(f, 'PhysicalTo');
          const sets = ranges(kids(f, 'ChannelSet').map(s => ({ name: at(s, 'Name'), from: dmx8(at(s, 'DMXFrom') || '0/1'), slot: num(s, 'WheelSlotIndex') || 0 })), to)
            .filter(s => s.name || s.slot > 0).map(s => ({ name: s.name || w?.slots[s.slot - 1]?.name || `Platz ${s.slot}`, from: s.from, to: s.to, ...(w && s.slot > 0 && { slot: s.slot }) }));
          return { attr: at(f, 'Attribute') || at(l, 'Attribute'), ...(at(f, 'OriginalAttribute') && { name: at(f, 'OriginalAttribute') }), from, to, ...((lo !== null || hi !== null) && { phys: [r(lo ?? 0, 3), r(hi ?? 1, 3)] }), ...(w && { wheel: w.name }), ...(at(f, 'ModeMaster') && { when: at(f, 'ModeMaster') }), ...(sets.length && { sets }) };
        });
      });
      const uses = root && root !== main ? refs.get(root.a.Name) || [] : [null];   // Vorlagen wie Pixel: je Vorkommen
      for (const u of uses) {
        const bs = kids(u, 'Break'), b = brk === 'Overwrite' ? bs.at(-1) : bs.find(x => (at(x, 'DMXBreak') || '1') === brk), add = b ? (num(b, 'DMXOffset') || 1) - 1 : 0;
        const no = +(brk === 'Overwrite' ? at(b, 'DMXBreak') || 1 : brk) || 1;
        for (const n of off) size.set(no, Math.max(size.get(no) || 0, n + add));
        channels.push({ ...(no > 1 && { break: no }), at: off.map(n => n + add), attr: attrs.join(', '), part: u ? at(u, 'Name') : at(c, 'Geometry'), ...(at(c, 'Default') && { default: dmx8(at(c, 'Default')) }), ...(/\d/.test(at(c, 'Highlight')) && { highlight: dmx8(at(c, 'Highlight')) }), functions });
      }
    }
    channels.sort((a, b) => (a.break || 1) - (b.break || 1) || (a.at[0] ?? 1e9) - (b.at[0] ?? 1e9));
    return { name: at(mode, 'Name') || 'ohne Namen', ...(at(mode, 'Description') && { description: at(mode, 'Description') }), footprint: [...size.values()].reduce((a, b) => a + b, 0), channels };
  });
}

// ---------- Farben ----------
// CIE xyY → sRGB; die Helligkeit ist auf den hellsten Kanal gebracht, es geht nur um den Farbton
export function cie(s) {
  const [x, y] = s.split(',').map(parseFloat); if (!(x >= 0) || !(y > 0)) return null;
  const X = x / y, Z = (1 - x - y) / y, c = [3.2406 * X - 1.5372 - .4986 * Z, -.9689 * X + 1.8758 + .0415 * Z, .0557 * X - .204 + 1.057 * Z].map(v => Math.max(0, v)), m = Math.max(...c) || 1;
  return '#' + c.map(v => { const q = v / m; return Math.round(255 * (q <= .0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - .055)).toString(16).padStart(2, '0'); }).join('');
}

// ---------- Gemeinsames Lampenformat (docs/scheinwerfer.md) ----------
const DROP = 80;   // mm von der Rohrmitte bis zur Grundplatte, wie bei den eigenen Lampen angenommen
const HAND = 'von Hand, Grenzen angenommen';
/**
 * Bringt eine Lampe mit einem Kopf auf beam mit den Gelenken drehung und neigung: Ursprung in der Rohrmitte, gezeichnet waagerecht nach vorn.
 * Alles andere (mehrere Köpfe, kein Kipppunkt, Rundumlicht) bleibt bei optics.beams mit pan und tilt.
 * @param {object} a  Artikel mit optics.beams und motion in GDTF-Lage: hängend, Licht nach unten
 * @returns {{ article: object, pivot: number[]|null }}  pivot: Kipppunkt in mm in GDTF-Lage, null = unverändert
 */
export function lampFormat(a, { hand } = {}) {
  const o = a.optics, same = { article: a, pivot: null }, m = a.motion ?? [], pans = m.filter(j => /^pan/.test(j.id)), tilts = m.filter(j => /^tilt/.test(j.id));
  if (!o?.beams?.length || /^(None|Glow)$/.test(o.beamType) || !(o.zoom[0] > 0) || !(o.zoom[1] < 180) || pans.length > 1 || tilts.length > 1 || o.beams.some(b => b.axis[1] > -.9)) return same;
  const pan = pans[0], tilt = tilts[0] ?? (hand && { origin: hand, axis: [1, 0, 0], min: -135, max: 90, note: HAND });
  if (!tilt || (tilts.length && o.beams.some(b => b.part !== tilt.id)) || Math.abs(tilt.axis[0]) < .99 || (pan && (Math.abs(pan.axis[1]) < .99 || (tilts.length && tilt.parent !== pan.id)))) return same;
  const lim = (j, sign) => sign < 0 ? [-j.max + 0, -j.min + 0] : [j.min, j.max], [lo, hi] = lim(tilt, tilt.axis[0]).map(v => r(v + 90, 1)), turn = pan ? lim(pan, pan.axis[1]) : [-180, 180];
  if (lo > 0 || hi < 0 || lo === hi) return same;   // kommt nie in die Waagerechte
  const p = tilt.origin, down = ([x, y, z]) => [x, y - DROP, z].map(v => r(v, 1)), aim = ([x, y, z]) => down([x, p[1] + z - p[2], p[2] - (y - p[1])]);   // Kopf um 90° nach vorn gekippt
  const src = o.beams, many = src.length > 1, used = new Set(), cells = many ? src.map((b, i) => { let id = b.name || `licht_${i + 1}`; while (used.has(id)) id += '_'; used.add(id); return { id, origin: aim(b.origin), size: [r(b.radius * 2, 1), r(b.radius * 2, 1)], part: 'neigung' }; }) : null;
  const mid = [0, 1, 2].map(k => r(src.reduce((n, b) => n + aim(b.origin)[k], 0) / src.length, 1)), axis = b => { const [x, y, z] = b.axis; return [x, z, -y].map(v => v + 0); };
  // Dieselben Namen wie in motion und cells; alles andere gilt für die ganze Lampe
  const partOf = c => (c.functions.some(f => /^Pan(Rotate)?$/.test(f.attr)) && 'drehung') || (c.functions.some(f => /^Tilt(Rotate)?$/.test(f.attr)) && 'neigung') || (used.has(c.part) ? c.part : null);
  const { lm, zoom, edge, kelvin, beams, pan: _p, tilt: _t, beam, ...skills } = o, un = o.unset ?? [];
  const assumed = [...(un.includes('beam') ? ['angle'] : []), ...(un.includes('lm') ? ['lumens'] : []), ...(un.includes('kelvin') ? ['kelvin'] : [])], source = { LED: 'led', Discharge: 'discharge', Halogen: 'halogen', Tungsten: 'halogen' }[o.lamp];
  const note = (t, q) => [t, q].filter(Boolean).join(', '), out = {
    ...a, mount: { fits: ['tube-50'] },
    motion: [{ id: 'drehung', name: pan ? 'Drehung (Pan)' : 'Drehung', type: 'hinge', origin: pan ? down(pan.origin) : [0, 0, 0], axis: [0, 1, 0], min: turn[0], max: turn[1], ...((pan ? pan.note : true) && { note: pan ? pan.note : HAND }) },
      { id: 'neigung', name: tilts.length ? 'Neigung (Tilt)' : 'Neigung', type: 'hinge', parent: 'drehung', origin: down(p), axis: [1, 0, 0], min: lo, max: hi, note: note('0° waagerecht, 90° nach unten', tilt.note) }],
    beam: { part: 'neigung', lens: { origin: mid, axis: axis(src[0]), d: r(2 * Math.min(Math.sqrt(src.reduce((n, b) => n + b.radius ** 2, 0)), Math.max(...src.map(b => Math.hypot(...aim(b.origin).map((v, k) => v - mid[k])) + b.radius))), 1) || 1 }, edge: edge === 'hart' ? 'hard' : 'soft', angle: zoom, ...(lm > 0 && { lumens: lm }), kelvin, ...(source && { source }), ...(assumed.length && { assumed }) },
    clamps: [{ id: 'klammer', system: 'tube-50', origin: [0, 0, 0], along: [1, 0, 0] }],
    optics: { ...skills, ...(cells && { cells }) },
  };
  if (a.dmx) out.dmx = { modes: a.dmx.modes.map(q => ({ ...q, channels: q.channels.map(({ part, functions, ...c }) => { const id = partOf({ part, functions }); return { ...c, ...(id && { part: id }), functions }; }) })) };
  if (a.media?.model) out.media = { ...a.media, model: { ...a.media.model, note: [a.media.model.note, `Der Abstand von ${DROP} mm zum Rohr ist angenommen, die Klammer nicht gezeichnet.`].filter(Boolean).join(' ') } };
  return { article: out, pivot: p };
}

// ---------- Anschlüsse ----------
const CONNECTOR = [[/^xlr3/i, 'xlr', 'xlrf'], [/^xlr5/i, 'xlr5', 'xlr5f'], [/ethercon/i, 'ethercon'], [/^rj45/i, 'rj45'], [/powercon|true1/i, 'powercon'], [/iec.*c13|iec.*c14|iec 60320/i, 'iec'], [/cee 7\/|schuko/i, 'schuko'], [/^bnc/i, 'bnc'], [/^usb/i, 'usb'], [/^hdmi/i, 'hdmi'], [/^nl4/i, 'nl4'], [/^din/i, 'din'], [/^db9/i, 'db9'], [/^(sc|st|lc)(dup)?$/i, 'opt']];

/**
 * @param {Buffer} buf  Inhalt der .gdtf-Datei
 * @param {{id: string, name?: string, manufacturer?: string, mesh?: boolean}} o  mesh: false = GLB weglassen
 * @returns {{ article: object, temperature: number[]|null, glb: Buffer|null }}
 */
export function convert(buf, { id, name, manufacturer, mesh = true }) {
  const read = unzip(buf), xml = read('description.xml'); if (!xml) throw new Error('description.xml fehlt');
  const type = kid(parseXML(xml), 'GDTF', 'FixtureType'); if (!type) throw new Error('description.xml ist nicht lesbar');
  const phys = kid(type, 'PhysicalDescriptions'), props = kid(phys, 'Properties');

  const filters = new Map(kids(kid(phys, 'Filters'), 'Filter').map(f => [at(f, 'Name'), at(f, 'Color')]));
  const wheels = kids(kid(type, 'Wheels'), 'Wheel').map(w => ({ name: at(w, 'Name'), slots: kids(w, 'Slot').map(s => {
    const c = at(s, 'Color') || filters.get(at(s, 'Filter').split('.').at(-1)), color = c && cie(c), facets = kids(s, 'Facet').length || kids(s, 'PrismFacet').length, media = at(s, 'MediaFileName');
    return { name: at(s, 'Name'), ...(color && { color }), ...(media && { image: media }), ...(facets && { facets }) };
  }) }));
  const modes = dmxModes(type, wheels), fns = modes.flatMap(m => m.channels.flatMap(c => c.functions.map(f => ({ ...f, part: c.part }))));
  // Namen in Vorlagen: part ist dort der Verweis, für Gelenke zählt die Geometrie im Kanal
  const axes = new Map();
  for (const c of all(kid(type, 'DMXModes')).filter(n => n.tag === 'DMXChannel')) for (const l of kids(c, 'LogicalChannel')) for (const f of [l, ...kids(l, 'ChannelFunction')]) {
    const m = at(f, 'Attribute').match(/^(Pan|Tilt)(Rotate)?$/); if (!m) continue;
    const key = at(c, 'Geometry'), e = axes.get(key) ?? {}; axes.set(key, e); const q = e[m[1]] ??= { v: [], endless: false };
    if (m[2]) q.endless = true; else if (f.tag === 'ChannelFunction') { const a = num(f, 'PhysicalFrom'), b = num(f, 'PhysicalTo'); if (a !== null && b !== null && Math.abs(b - a) > 2) q.v.push(a, b); }
  }

  // Geometriebaum: Teile, Gelenke und Lichtaustritte in der gezeichneten Lage
  const defs = new Map(kids(kid(type, 'Models'), 'Model').map(m => [at(m, 'Name'), m])), roots = kids(kid(type, 'Geometries')), byName = new Map(roots.map(g => [at(g, 'Name'), g]));
  const cache = new Map(), nodes = new Map([['', []]]), motion = [], beams = []; let simple = 0, visited = 0, floats = 0;
  const load = n => {
    if (cache.has(n)) return cache.get(n);
    let parts = null; const m = defs.get(n);
    if (m) {
      const file = at(m, 'File'), dim = ['Length', 'Width', 'Height'].map(k => num(m, k) || 0);
      if (file) for (const [p, f] of [[`models/gltf/${file}.glb`, readGLB], [`models/3ds/${file}.3ds`, read3DS]]) {
        try { const b = read(p); if (b) parts = f(b); } catch { /* nicht lesbar: nächstes Format, sonst Grundkörper */ }
        if (parts?.some(q => q.pos.length)) break;
      }
      if (parts?.some(q => q.pos.length)) {
        const [lo, hi] = bounds(parts), ext = hi.map((v, k) => v - lo[k]), s = dim.map((d, k) => d && ext[k] > 1e-9 ? d / ext[k] : 0), any = s.find(Boolean) || (Math.max(...ext) > 20 ? .001 : 1);   // ohne Maße: große Zahlen sind mm
        const [x, y, z] = s.map(v => v || any);
        parts = parts.map(q => ({ ...q, pos: move([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0], q.pos) }));
      } else if (dim.every(Boolean)) { parts = primitive(at(m, 'PrimitiveType'), dim); simple++; } else parts = null;
    }
    cache.set(n, parts ?? []); return parts ?? [];
  };
  const NAMES = { Pan: 'Schwenken (Pan)', Tilt: 'Neigen (Tilt)' }, count = {};
  const walk = (g, up, joint, depth, over, hinge) => {
    if (depth > 40 || ++visited > MAX_NODES) return;
    const ref = g.tag === 'GeometryReference' ? byName.get(at(g, 'Geometry')) : null; if (g.tag === 'GeometryReference' && !ref) return;
    const here = mul(up, over ? ID : matrix(at(g, 'Position'))), src = ref ?? g;
    for (const [kind, q] of Object.entries(axes.get(at(src, 'Name')) ?? axes.get(at(g, 'Name')) ?? {})) {
      const lim = span(q.v) ?? (q.endless ? [-180, 180] : null); if (!lim || lim[0] > 0 || lim[1] < 0) continue;
      const n = count[kind] = (count[kind] ?? 0) + 1, jid = kind.toLowerCase() + (n > 1 ? n : '');
      motion.push({ id: jid, name: NAMES[kind] + (n > 1 ? ` ${n}` : ''), type: 'hinge', ...(joint && { parent: joint }), origin: point(here), axis: dir(here, kind === 'Pan' ? 2 : 0), min: r(lim[0], 1), max: r(lim[1], 1), ...(q.endless && { note: q.v.length ? 'dreht auch endlos' : 'dreht endlos, gezeigt ist eine Umdrehung' }) });
      nodes.set(joint = jid, []);
    }
    for (const p of load(at(g, 'Model') || at(src, 'Model'))) { floats += p.pos.length; if (floats > MAX_FLOATS) throw new Error('3D-Modell ist zu groß'); nodes.get(joint).push({ pos: move(mul(LIB, here), p.pos), color: p.color, hinge: !!hinge || (src.tag === 'Axis' && !axes.has(at(src, 'Name'))) }); }
    if (src.tag === 'Axis' && !axes.has(at(src, 'Name'))) hinge = point(here);   // Bügel ohne DMX: von Hand gekippt
    if (src.tag === 'Beam') beams.push({ g: src, name: at(g, 'Name'), hinge, origin: point(here), axis: dir(here, 2).map(v => -v + 0), part: joint });
    for (const c of kids(src)) if (c.a.Name !== undefined && c.tag !== 'Break') walk(c, here, joint, depth + 1, false, hinge);
  };
  const mode0 = kid(type, 'DMXModes', 'DMXMode'), root = byName.get(at(mode0, 'Geometry')) || roots[0];
  if (root) walk(root, ID, '', 0);
  const parts = [...nodes.values()].flat(), solid = parts.some(p => p.pos.length), [lo, hi] = solid ? bounds(parts) : [];
  const size = solid ? hi.map((v, k) => Math.max(1, r((v - lo[k]) * 1000))) : null;

  // Licht
  const has = re => fns.some(f => re.test(f.attr)), physOf = (re, ok) => span(fns.filter(f => re.test(f.attr) && f.phys && f.phys.every(ok)).flatMap(f => f.phys));
  const lights = beams.filter(b => !/^(None|Glow)$/.test(at(b.g, 'BeamType'))), use = lights.length ? lights : beams, first = use[0]?.g;
  let optics = null;
  if (use.length) {
    // Haben nur einzelne Lichtaustritte gepflegte Werte, zählen nur diese: Die übrigen tragen den Vorgabewert
    const flux = use.map(b => num(b.g, 'LuminousFlux') ?? 10000), set = flux.filter(v => v !== 10000);
    const val = (k, def) => { const v = num(first, k); return v > 0 ? v : def; }, unset = [];
    const FORMAT = { LuminousFlux: 10000, BeamAngle: 25, FieldAngle: 25, ColorTemperature: 6000 };   // Vorgabewerte des Formats
    if (Object.entries(FORMAT).every(([k, v]) => (num(first, k) ?? v) === v)) unset.push('lm', 'beam', 'field', 'kelvin');
    else for (const [k, n] of [['LuminousFlux', 'lm'], ['BeamAngle', 'beam'], ['FieldAngle', 'field'], ['ColorTemperature', 'kelvin']]) if (num(first, k) === null) unset.push(n);
    const angle = val('BeamAngle', 25), zoom = physOf(/^Zoom\d*$/, v => v > 1 && v < 180), cct = physOf(/^(CTO|CTC|CTB)\d*$/, v => v >= 1000 && v <= 25000), bt = at(first, 'BeamType') || 'Wash';
    const half = k => { const l = span([...axes.values()].flatMap(e => e[k]?.v ?? [])); return l ? r((l[1] - l[0]) / 2, 1) : [...axes.values()].some(e => e[k]?.endless) ? 180 : 0; };
    const gobo = [...new Set(fns.map(f => f.attr.match(/^(Gobo\d+)$/)?.[1]).filter(Boolean))], turns = g => has(new RegExp(`^${g}(Pos|SelectSpin)`));
    optics = {
      lm: r((set.length ? set : flux).reduce((n, v) => n + v, 0)), beam: r(angle, 1), field: r(val('FieldAngle', 25), 1), zoom: zoom && zoom[0] < zoom[1] ? zoom.map(v => r(v, 1)) : [r(angle, 1), r(angle, 1)],
      edge: /^(Spot|Rectangle)$/.test(bt) ? 'hart' : 'weich', beamType: bt, pan: half('Pan'), tilt: half('Tilt'),
      kelvin: r(val('ColorTemperature', 6000)), ...(num(first, 'ColorRenderingIndex') > 0 && { cri: num(first, 'ColorRenderingIndex') }), ...(cct && cct[0] < cct[1] && { cct: cct.map(v => r(v)) }), ...(at(first, 'LampType') && { lamp: at(first, 'LampType') }), ...(/Tungsten|Halogen/.test(at(first, 'LampType')) && { tungsten: true }),
      ...(has(/^(ColorAdd_[RGB]|ColorSub_[CMY]|ColorRGB_|HSB_Hue|CIE_X)/) && { mix: true }), ...(has(/^Color\d+$/) && { wheel: true }), ...(gobo.some(turns) && { gobos: true }), ...(gobo.some(g => !turns(g)) && { statics: true }),
      ...(has(/^Prism\d*/) && { prism: true }), ...(has(/^Iris$/) && { iris: true }), ...(has(/^Frost\d*$/) && { frost: true }), ...(has(/Strobe/) && { strobe: true }), ...(has(/^(Blade|Shaper)/) && { shaper: true }), ...(has(/^AnimationWheel/) && { animation: true }),
      ...(unset.length && { unset }),
      beams: use.map(b => ({ name: b.name, origin: b.origin, axis: b.axis, radius: r((num(b.g, 'BeamRadius') ?? .05) * 1000, 1), ...(b.part && { part: b.part }) })),
      ...(wheels.length && { wheels }),
    };
    const em = kids(kid(phys, 'Emitters'), 'Emitter').map(e => ({ name: at(e, 'Name'), ...(at(e, 'Color') && cie(at(e, 'Color')) && { color: cie(at(e, 'Color')) }), ...(num(e, 'DominantWaveLength') && { nm: r(num(e, 'DominantWaveLength')) }) }));
    if (em.length) optics.emitters = em;
  }

  // Strom und Anschlüsse
  const wires = all(root).filter(n => n.tag === 'WiringObject'), sum = l => l.reduce((n, v) => n + (v || 0), 0), beamW = use.map(b => num(b.g, 'PowerConsumption')).filter(v => v !== 1000);   // 1000 W ist der Vorgabewert des Formats
  const watt = sum(wires.filter(w => at(w, 'ComponentType') === 'Consumer').map(w => num(w, 'ElectricalPayLoad'))) || sum(kids(props, 'PowerConsumption').map(p => num(p, 'Value')));
  const ports = new Map();
  for (const [t, label, fem] of [...wires.filter(w => at(w, 'ConnectorType')).map(w => [at(w, 'ConnectorType'), at(w, 'Name'), /Output/.test(at(w, 'ComponentType'))]), ...kids(kid(phys, 'Connectors'), 'Connector').map(c => [at(c, 'Type'), at(c, 'Name'), num(c, 'Gender') > 0])]) {
    const m = CONNECTOR.find(([re]) => re.test(t)); if (!m) continue;
    const k = fem && m[2] || m[1], e = ports.get(k) ?? { type: k, count: 0, names: new Set() }; e.count++; if (label) e.names.add(label); ports.set(k, e);
  }
  const fp = span(modes.map(m => m.footprint).filter(Boolean)), kg = num(kid(props, 'Weight'), 'Value'), temp = kid(props, 'OperatingTemperature');
  const long = at(type, 'LongName') || at(type, 'Name'), thumb = at(type, 'Thumbnail');
  const article = {
    id, name: name || long || id, ...(at(type, 'ShortName') && { shortName: at(type, 'ShortName') }), category: 'licht/scheinwerfer', kind: 'light', manufacturer: manufacturer || at(type, 'Manufacturer'),
    ...((at(type, 'Description') || (long && long !== name)) && { description: [long !== name && long, at(type, 'Description')].filter(Boolean).filter((v, i, l) => l.indexOf(v) === i).join(' · ') }),
    ...(size && { dimensions: { w: size[0], h: size[1], d: size[2] } }), ...(kg > 0 && { weightKg: r(kg, 2) }),
    ...(ports.size && { io: { rear: [...ports.values()].map(p => ({ type: p.type, count: p.count, label: [...p.names].join(', ') })) } }),
    specs: { ...((watt || beamW.some(Boolean)) && { powerW: r(watt || sum(beamW)) }), ...(fp && { dmxChannels: fp[0] === fp[1] ? String(fp[0]) : `${fp[0]}–${fp[1]}` }) },
    ...(solid || thumb ? { media: { ...(thumb && read(`${thumb}.png`) && { image: { file: `${id}/${thumb}.png` } }), ...(solid && { model: { file: `${id}.glb`, format: 'glb', note: simple ? `${simple === 1 ? 'Ein Teil ist' : `${simple} Teile sind`} nur als Grundkörper dargestellt.` : undefined } }) } } : {}),
    ...(motion.length && { motion }), ...(optics && { optics }), ...(modes.length && { dmx: { modes } }),
  };
  if (article.media?.model) { if (!article.media.model.note) delete article.media.model.note; article.model3d = 'file'; }
  // Feste Lampe mit Bügel: Was am Bügel hängt, kippt mit
  const hinges = new Set(use.map(b => b.hinge?.join())), hand = !motion.some(j => /^tilt/.test(j.id)) && hinges.size === 1 && use[0].hinge;
  const lamp = lampFormat(article, { hand }); let joints = motion, bodies = nodes;
  if (lamp.pivot && mesh) {
    const m = v => v / 1000, [, y, z] = lamp.pivot.map(m), low = m(DROP), fwd = [1, 0, 0, 0, 0, 0, 1, y - z - low, 0, -1, 0, z + y], drop = [1, 0, 0, 0, 0, 1, 0, -low, 0, 0, 1, 0];
    const put = (l, q) => l.map(p => ({ ...p, pos: move(q, p.pos) })), tilted = p => p.hinge || p.joint?.startsWith('tilt');
    const list = [...nodes].flatMap(([joint, l]) => l.map(p => ({ ...p, joint })));
    joints = lamp.article.motion;
    bodies = new Map([['', motion.some(j => j.id === 'pan') ? put(list.filter(p => !p.joint && !tilted(p)), drop) : []], ['drehung', put(list.filter(p => (p.joint || !motion.some(j => j.id === 'pan')) && !tilted(p)), drop)], ['neigung', put(list.filter(tilted), fwd)]]);
  }
  for (const b of lamp.article.optics?.beams ?? []) delete b.name;
  return { article: lamp.article, temperature: temp ? [num(temp, 'Low') ?? 0, num(temp, 'High') ?? 40] : null, glb: mesh && solid ? writeGLB(bodies, joints) : null };
}
/** Bild aus der Datei: Vorschaubild oder Gobo. Nur PNG, nur aus der obersten Ebene oder wheels/ */
export function image(buf, name) {
  if (!/^[^/\\]+$/.test(name)) return null;
  const read = unzip(buf), b = read(`wheels/${name}.png`) ?? read(`${name}.png`);
  return b && b.length > 8 && b.readUInt32BE(0) === 0x89504E47 ? b : null;
}
/** Kurzfassung für die Liste aller Geräte: ohne Kanaltabelle, Räder und einzelne Lichtaustritte */
export function brief(a) {
  const b = { ...a };
  if (a.dmx) b.dmx = { modes: a.dmx.modes.map(({ name, footprint }) => ({ name, footprint })) };
  if (a.optics) { b.optics = { ...a.optics }; delete b.optics.wheels; delete b.optics.emitters; delete b.optics.cells; if (b.optics.beams?.length > 4) delete b.optics.beams; }
  return b;
}
