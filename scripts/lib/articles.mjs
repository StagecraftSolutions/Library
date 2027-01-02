// Gemeinsame Funktionen für Artikeldaten: Laden, kanonische Feldreihenfolge, Validierung.
// Keine Abhängigkeiten außer Node.js (>= 20).
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA = join(ROOT, 'data');
export const ARTICLES = join(DATA, 'articles');
export const VIEWS = join(DATA, 'views');
export const SCHEMA_REF = '../../../../schema/article.schema.json';   // data/articles/<bereich>/<unterkategorie>/<id>.json

export const readJSON = p => JSON.parse(readFileSync(p, 'utf8'));
export const writeJSON = (p, obj) => writeFileSync(p, JSON.stringify(obj, null, 2) + '\n');

// ---------- Feldreihenfolge ----------
// Jede Artikeldatei wird in dieser Reihenfolge geschrieben, damit Diffs in Git ruhig bleiben.
const ORDER = {
  article: ['$schema', 'id', 'name', 'shortName', 'category', 'kind', 'area', 'group', 'manufacturer', 'partNumber',
    'connectorType', 'connector', 'cable', 'description', 'url', 'rack', 'dimensions', 'mount', 'cutout', 'body3d', 'weightKg', 'price', 'io', 'specs',
    'sources', 'media', 'motion', 'beam', 'sound', 'screen', 'dock', 'rails', 'clamps', 'hang', 'loads', 'strands', 'hitches', 'optics', 'dmx', 'variants', 'status', 'notes', 'inventory', 'rackmanufaktur'],
  dimensions: ['w', 'h', 'd'],
  mount: ['fits', 'provides'],
  provide: ['system', 'side', 'fastener', 'optional'],
  media: ['image', 'front', 'rear', 'model'],
  mediaRef: ['url', 'file', 'format', 'up', 'schematic', 'note'],
  source: ['for', 'ref', 'url'],
  joint: ['id', 'name', 'type', 'parent', 'origin', 'axis', 'min', 'max', 'step', 'drive', 'zero', 'label', 'length', 'minRadius', 'note'],
  dock: ['id', 'system', 'gender', 'part', 'origin', 'axis', 'up', 'turns'],
  beam: ['part', 'lens', 'edge', 'angle', 'lumens', 'kelvin', 'source', 'doors', 'assumed'],
  sound: ['coverage', 'rotatable', 'crossover', 'range', 'height', 'coupling', 'compensation', 'assumed'],
  beamLens: ['origin', 'axis', 'd'],
  beamDoors: ['part', 'offset', 'leaves'],
  beamLeaf: ['side', 'part', 'length'],
  clamp: ['id', 'system', 'part', 'origin', 'along'],
  rail: ['id', 'system', 'from', 'to'],
  hang: ['id', 'role', 'part', 'origin', 'along'],
  load: ['at', 'use', 'held', 'kg', 'overPeopleKg', 'minKg', 'curve', 'note'],
  loadCurve: ['by', 'joint', 'origin', 'axis', 'points'],
  strand: ['id', 'kind', 'd', 'pitch', 'length', 'from', 'to'],
  strandEnd: ['part', 'origin'],
  hitch: ['id', 'name', 'loadKg', 'note', 'clamps', 'hang'],
  rack: ['mount', 'units', 'fraction', 'width', 'height', 'depth'],
  price: ['eur', 'source', 'note'],
  status: ['unchecked', 'placeholder'],
  io: ['front', 'rear'],
  port: ['type', 'count', 'label', 'dir', 'ports'],
  portDetail: ['label', 'face', 'gender', 'dir'],
  cable: ['kind', 'a', 'b', 'lengths', 'spec'],
  variant: ['units', 'depth', 'partNumber', 'price', 'weightKg', 'dimensions', 'usableDepth'],
  inventory: ['qty', 'location', 'note'],
  cutout: ['w', 'h', 'cut'],
  body3d: ['mount', 'front', 'body', 'rear', 'panel', 'src', 'note', 'chk'],
  body3dPart: ['height', 'flange', 'depth', 'd', 'w', 'h'],
  body3dPanel: ['min', 'max'],
  connector: ['form', 'front', 'rear'],
  side: ['face', 'gender', 'term', 'note'],
  rackmanufaktur: ['key', 'order', 'extra', 'shelf'],
};

// Reihenfolge der Eigenschaften je Elementtyp (aus data/meta/kinds.json)
let KIND_PROPS = {};
export const setKinds = kinds => { KIND_PROPS = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.props.map(p => p.k)])); };

// 3D-Modelle: stl, obj und glb/gltf zeigt die Katalogseite als Vorschau, step/3mf nur als Download
export const MODEL_FORMATS = ['stl', 'obj', 'glb', 'gltf', 'step', '3mf'];
export const modelFormat = name => { const x = name.split(/[?#]/)[0].split('.').pop().toLowerCase(); return x === 'stp' ? 'step' : x; };

function ordered(obj, order) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const out = {};
  for (const k of order) if (k in obj) out[k] = obj[k];
  for (const k of Object.keys(obj)) if (!(k in out)) out[k] = obj[k];
  return out;
}

export function canon(a) {
  const x = ordered({ ...a, $schema: SCHEMA_REF }, ORDER.article);
  if (x.rack) x.rack = ordered(x.rack, ORDER.rack);
  if (x.dimensions) x.dimensions = ordered(x.dimensions, ORDER.dimensions);
  if (x.mount) { x.mount = ordered(x.mount, ORDER.mount); if (x.mount.provides) x.mount.provides = x.mount.provides.map(p => ordered(p, ORDER.provide)); }
  if (x.media) { x.media = ordered(x.media, ORDER.media); for (const k of ORDER.media) if (x.media[k]) x.media[k] = ordered(x.media[k], ORDER.mediaRef); }
  if (x.specs && x.kind && KIND_PROPS[x.kind]) x.specs = ordered(x.specs, KIND_PROPS[x.kind]);
  if (x.sources) x.sources = x.sources.map(q => ordered(q, ORDER.source));
  if (Array.isArray(x.motion)) x.motion = x.motion.map(j => ordered(j, ORDER.joint));
  if (x.beam) { x.beam = ordered(x.beam, ORDER.beam); x.beam.lens = ordered(x.beam.lens, ORDER.beamLens); if (x.beam.doors) { x.beam.doors = ordered(x.beam.doors, ORDER.beamDoors); x.beam.doors.leaves = x.beam.doors.leaves?.map(l => ordered(l, ORDER.beamLeaf)); } }
  if (x.sound) x.sound = ordered(x.sound, ORDER.sound);
  if (Array.isArray(x.dock)) x.dock = x.dock.map(j => ordered(j, ORDER.dock));
  if (Array.isArray(x.clamps)) x.clamps = x.clamps.map(j => ordered(j, ORDER.clamp));
  if (Array.isArray(x.rails)) x.rails = x.rails.map(j => ordered(j, ORDER.rail));
  if (Array.isArray(x.hang)) x.hang = x.hang.map(h => ordered(h, ORDER.hang));
  if (Array.isArray(x.loads)) x.loads = x.loads.map(l => { const o = ordered(l, ORDER.load); if (o.curve) o.curve = ordered(o.curve, ORDER.loadCurve); return o; });
  if (Array.isArray(x.strands)) x.strands = x.strands.map(s => { const o = ordered(s, ORDER.strand); for (const k of ['from', 'to']) if (o[k]) o[k] = ordered(o[k], ORDER.strandEnd); return o; });
  if (Array.isArray(x.hitches)) x.hitches = x.hitches.map(h => { const o = ordered(h, ORDER.hitch); if (Array.isArray(o.clamps)) o.clamps = o.clamps.map(j => ordered(j, ORDER.clamp)); if (Array.isArray(o.hang)) o.hang = o.hang.map(j => ordered(j, ORDER.hang)); return o; });
  if (x.price) x.price = ordered(x.price, ORDER.price);
  if (x.status) x.status = ordered(x.status, ORDER.status);
  if (x.inventory) x.inventory = ordered(x.inventory, ORDER.inventory);
  if (x.cutout) x.cutout = ordered(x.cutout, ORDER.cutout);
  if (x.body3d) {
    x.body3d = ordered(x.body3d, ORDER.body3d);
    for (const k of ['front', 'body', 'rear']) if (x.body3d[k]) x.body3d[k] = ordered(x.body3d[k], ORDER.body3dPart);
    if (x.body3d.panel) x.body3d.panel = ordered(x.body3d.panel, ORDER.body3dPanel);
  }
  if (x.cable) {
    x.cable = ordered(x.cable, ORDER.cable);
    for (const s of ['a', 'b']) if (x.cable[s]) x.cable[s] = ordered(x.cable[s], ORDER.side);
  }
  if (x.connector) {
    x.connector = ordered(x.connector, ORDER.connector);
    for (const s of ['front', 'rear']) if (x.connector[s]) x.connector[s] = ordered(x.connector[s], ORDER.side);
  }
  if (x.rackmanufaktur) x.rackmanufaktur = ordered(x.rackmanufaktur, ORDER.rackmanufaktur);
  if (x.io) {
    x.io = ordered(x.io, ORDER.io);
    for (const s of ['front', 'rear']) if (x.io[s]) x.io[s] = x.io[s].map(p => {
      const o = ordered(p, ORDER.port);
      if (o.ports) o.ports = o.ports.map(d => ordered(d, ORDER.portDetail));
      return o;
    });
  }
  if (x.variants) x.variants = x.variants.map(v => {
    const o = ordered(v, ORDER.variant);
    if (o.price) o.price = ordered(o.price, ORDER.price);
    return o;
  });
  return x;
}

// Kompakte JSON-Ausgabe: Ports, Varianten, DMX-Kanäle und kleine Objekte in eine Zeile, Rest eingerückt.
export function formatArticle(a) {
  const inline = v => JSON.stringify(v);
  const small = v => v && typeof v === 'object' && inline(v).length <= 100;
  const fmt = (v, ind) => {
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      if (small(v) && v.every(x => typeof x !== 'object')) return inline(v);
      return '[\n' + v.map(x => ind + '  ' + (small(x) ? inline(x).replace(/,"/g, ', "').replace(/":/g, '": ') : fmt(x, ind + '  '))).join(',\n') + '\n' + ind + ']';
    }
    if (v && typeof v === 'object') {
      const ks = Object.keys(v);
      if (!ks.length) return '{}';
      if (ind.length >= 4 && inline(v).length <= 70) return inline(v).replace(/,"/g, ', "').replace(/":/g, '": ');
      const lines = l => '[\n' + l.map(x => ind + '    ' + inline(x).replace(/,"/g, ', "').replace(/":/g, '": ')).join(',\n') + '\n' + ind + '  ]';
      return '{\n' + ks.map(k => `${ind}  ${JSON.stringify(k)}: ${k === 'channels' && Array.isArray(v[k]) && v[k].length ? lines(v[k]) : fmt(v[k], ind + '  ')}`).join(',\n') + '\n' + ind + '}';
    }
    return inline(v);
  };
  return fmt(canon(a), '') + '\n';
}

// ---------- Laden ----------
export function articleFiles(dir = ARTICLES) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...articleFiles(p));
    else if (name.endsWith('.json')) out.push(p);
  }
  return out;
}

// Kategoriebaum → Liste der Pfade ("audio/endstufen") mit Namen
export function flattenTaxonomy(tree, base = '', names = []) {
  const out = [];
  for (const n of tree) {
    const path = base ? `${base}/${n.id}` : n.id, nm = [...names, n.name];
    out.push({ path, id: n.id, name: n.name, description: n.description, icon: n.icon, names: nm, leaf: !n.children?.length });
    if (n.children?.length) out.push(...flattenTaxonomy(n.children, path, nm));
  }
  return out;
}

export function loadAll() {
  const taxonomy = readJSON(join(DATA, 'taxonomy.json'));
  const categories = flattenTaxonomy(taxonomy);
  const kinds = readJSON(join(DATA, 'meta', 'kinds.json'));
  const mountSystems = readJSON(join(DATA, 'meta', 'mount-systems.json'));
  setKinds(kinds);
  const ioTypes = readJSON(join(DATA, 'meta', 'io-types.json'));
  const connectorTypes = readJSON(join(DATA, 'meta', 'connector-types.json'));
  const connectorFaces = readJSON(join(DATA, 'meta', 'connector-faces.json'));
  const models3d = readJSON(join(DATA, 'meta', 'models3d.json'));
  const terminations = readJSON(join(DATA, 'meta', 'terminations.json'));
  const ioFaces = readJSON(join(DATA, 'meta', 'io-faces.json'));
  const articles = [], errors = [];
  for (const file of articleFiles()) {
    const rel = relative(ROOT, file);
    try { articles.push({ file: rel, data: readJSON(file) }); }
    catch (e) { errors.push(`${rel}: kein gültiges JSON (${e.message})`); }
  }
  const views = [];
  if (existsSync(VIEWS)) for (const name of readdirSync(VIEWS).sort()) {
    if (!name.endsWith('.json')) continue;
    const rel = relative(ROOT, join(VIEWS, name));
    try { views.push({ file: rel, id: basename(name, '.json'), data: readJSON(join(VIEWS, name)) }); }
    catch (e) { errors.push(`${rel}: kein gültiges JSON (${e.message})`); }
  }
  const templates = [], TPL = join(DATA, 'templates');
  if (existsSync(TPL)) for (const name of readdirSync(TPL).sort()) if (name.endsWith('.json')) {
    try { templates.push({ file: `data/templates/${name}`, id: basename(name, '.json'), data: readJSON(join(TPL, name)) }); }
    catch (e) { errors.push(`data/templates/${name}: kein gültiges JSON (${e.message})`); }
  }
  return { models3d, taxonomy, categories, kinds, mountSystems, ioTypes, connectorTypes, connectorFaces, terminations, ioFaces, articles, views, errors, templates };
}

// Ansicht: ein Zeichenelement pro Zeile, damit Diffs lesbar bleiben
export function formatView(v) {
  const el = e => '    ' + JSON.stringify(e).replace(/,"/g, ', "').replace(/":/g, '": ');
  const parts = [];
  for (const k of ['hw', 'w', 'h', 'real']) if (v[k] !== undefined) parts.push(`  ${JSON.stringify(k)}: ${JSON.stringify(v[k])}`);
  for (const k of ['f', 'r']) if (v[k]) parts.push(`  ${JSON.stringify(k)}: [\n${v[k].map(el).join(',\n')}\n  ]`);
  for (const k of Object.keys(v)) if (!['hw', 'w', 'h', 'real', 'f', 'r'].includes(k)) parts.push(`  ${JSON.stringify(k)}: ${JSON.stringify(v[k])}`);
  return '{\n' + parts.join(',\n') + '\n}\n';
}

// ---------- Validierung ----------
const ID_RE = /^[a-z0-9][a-z0-9_-]*$/;
const MOUNTS = ['rack', 'bmd', 'half', 'free', 'desk', 'none'];
const PRICE_SOURCES = ['cart', 'web', 'ref', 'check', 'user'];

const FORMS = ['d', 'panel', 'cable'];
const DIRS = ['in', 'out', 'io'];
const CABLE_KINDS = ['patch', 'bulk'];

// Stammdaten der Anschlussseiten: Steckgesichter, Anschlussarten, Zuordnung io-Typ → Steckgesicht
export function validateMeta({ ioTypes = {}, connectorFaces = {}, ioFaces = {}, models3d = {} }) {
  const errs = [], fams = new Set(Object.entries(connectorFaces).map(([k, f]) => f.fam || k));
  const mats = models3d.materials || {};
  for (const [n, m] of Object.entries(models3d.models || {})) {
    if (!(m.ref > 0)) errs.push(`models3d.json: ${n}.ref fehlt`);
    (m.parts || []).forEach((q, i) => {
      const p = `models3d.json: ${n}.parts[${i}]`;
      if (!['cyl', 'box', 'round', 'ring', 'torus', 'text', 'contacts'].includes(q.k)) errs.push(`${p}.k "${q.k}" unbekannt`);
      for (const name of q.k === 'contacts' ? (q.d || []).map(d => d[3]) : [q.mat]) if (!mats[name]) errs.push(`${p}: Material "${name}" fehlt`);
    });
  }
  for (const [n, c] of Object.entries(models3d.connectors || {})) if (!models3d.models?.[c.model]) errs.push(`models3d.json: connectors.${n}.model "${c.model}" fehlt`);
  for (const [k, f] of Object.entries(connectorFaces)) {
    if (typeof f.n !== 'string') errs.push(`connector-faces.json: ${k}.n fehlt`);
    if (f.any !== undefined && f.any !== true) errs.push(`connector-faces.json: ${k}.any nur true oder weglassen`);
    if (f.any && !f.fam) errs.push(`connector-faces.json: ${k}.any braucht eine Familie (fam)`);
    for (const m of f.mates || []) if (!fams.has(m) && !connectorFaces[m]) errs.push(`connector-faces.json: ${k}.mates "${m}" ist weder Steckgesicht noch Familie`);
  }
  for (const t of Object.keys(ioTypes)) if (!ioFaces[t]) errs.push(`io-faces.json: io-Typ "${t}" fehlt (Steckgesicht oder none eintragen)`);
  for (const [t, m] of Object.entries(ioFaces)) {
    if (!ioTypes[t]) errs.push(`io-faces.json: "${t}" ist kein io-Typ`);
    if (m.none) continue;
    if (!connectorFaces[m.face]) errs.push(`io-faces.json: ${t}.face "${m.face}" ist nicht in connector-faces.json`);
    if (m.gender !== undefined && !['m', 'f'].includes(m.gender)) errs.push(`io-faces.json: ${t}.gender muss m oder f sein`);
  }
  return errs;
}

export function validate({ models3d, categories, kinds = {}, mountSystems = {}, ioTypes, connectorTypes, connectorFaces = {}, terminations = {}, ioFaces = {}, articles, views = [], templates = [], errors = [] }) {
  const errs = [...errors, ...validateMeta({ ioTypes, connectorFaces, ioFaces, models3d })];
  const catIds = new Set(categories.filter(c => c.leaf).map(c => c.path));
  const ioSet = new Set(Object.keys(ioTypes));
  const ids = new Map(), rmKeys = new Map();
  const known = new Set(ORDER.article);

  for (const { file, data: a } of articles) {
    const e = msg => errs.push(`${file}: ${msg}`);
    const num = (v, path, { min = 0, int = false, nullable = false } = {}) => {
      if (v === undefined) return;
      if (v === null && nullable) return;
      if (typeof v !== 'number' || !Number.isFinite(v)) return e(`${path} muss eine Zahl sein`);
      if (v < min) e(`${path} darf nicht kleiner als ${min} sein`);
      if (int && !Number.isInteger(v)) e(`${path} muss ganzzahlig sein`);
    };
    const str = (v, path, req = false) => {
      if (v === undefined) { if (req) e(`${path} fehlt`); return; }
      if (typeof v !== 'string') e(`${path} muss Text sein`);
      else if (req && !v.trim()) e(`${path} ist leer`);
    };
    const price = (p, path) => {
      if (p === undefined) return;
      if (!p || typeof p !== 'object') return e(`${path} muss ein Objekt sein`);
      num(p.eur, `${path}.eur`, { nullable: true });
      if (p.source !== undefined && !PRICE_SOURCES.includes(p.source)) e(`${path}.source muss eines von ${PRICE_SOURCES.join(', ')} sein`);
      str(p.note, `${path}.note`);
    };

    for (const k of Object.keys(a)) if (!known.has(k)) e(`unbekanntes Feld "${k}" (Tippfehler?)`);
    str(a.id, 'id', true);
    if (typeof a.id === 'string') {
      if (!ID_RE.test(a.id)) e(`id "${a.id}" darf nur a–z, 0–9, _ und - enthalten`);
      if (basename(file, '.json') !== a.id) e(`Dateiname muss ${a.id}.json heißen`);
      if (ids.has(a.id)) e(`id "${a.id}" gibt es schon in ${ids.get(a.id)}`); else ids.set(a.id, file);
    }
    str(a.name, 'name', true);
    str(a.category, 'category', true);
    if (a.category && !catIds.has(a.category)) e(`category "${a.category}" ist keine Unterkategorie aus data/taxonomy.json (Pfad wie "audio/endstufen")`);
    if (a.category && !file.replace(/\\/g, '/').endsWith(`data/articles/${a.category}/${a.id}.json`)) e(`liegt nicht im Ordner data/articles/${a.category}/`);
    const K = kinds[a.kind];
    if (a.kind === undefined) e('kind (Elementtyp) fehlt – siehe data/meta/kinds.json');
    else if (!K) e(`kind "${a.kind}" ist nicht in data/meta/kinds.json`);
    if (a.dimensions !== undefined) {
      for (const k of Object.keys(a.dimensions)) if (!ORDER.dimensions.includes(k)) e(`dimensions.${k} ist unbekannt (w, h, d)`);
      for (const k of ORDER.dimensions) num(a.dimensions[k], `dimensions.${k}`, { nullable: true });
    }
    if (a.mount !== undefined) {
      const m = a.mount;
      for (const k of Object.keys(m)) if (!ORDER.mount.includes(k)) e(`mount.${k} ist unbekannt (fits, provides)`);
      if (!Array.isArray(m.fits)) e('mount.fits muss eine Liste sein (leer = wird nirgends eingebaut)');
      else for (const s of m.fits) if (!mountSystems[s]) e(`mount.fits "${s}" ist nicht in data/meta/mount-systems.json`);
      if (m.provides !== undefined) {
        if (!Array.isArray(m.provides)) e('mount.provides muss eine Liste sein');
        else m.provides.forEach((p, i) => {
          for (const k of Object.keys(p)) if (!ORDER.provide.includes(k)) e(`mount.provides[${i}].${k} ist unbekannt`);
          if (!mountSystems[p.system]) e(`mount.provides[${i}].system "${p.system}" ist nicht in data/meta/mount-systems.json`);
          if (p.side !== undefined && !['front', 'rear'].includes(p.side)) e(`mount.provides[${i}].side muss front oder rear sein`);
          if (p.fastener !== undefined && !mountSystems[p.system]?.fasteners?.[p.fastener]) e(`mount.provides[${i}].fastener "${p.fastener}" gibt es bei ${p.system} nicht`);
          if (p.optional !== undefined && p.optional !== true) e(`mount.provides[${i}].optional nur true oder weglassen`);
        });
      }
    }
    if (a.specs !== undefined) {
      const props = Object.fromEntries((K?.props || []).map(p => [p.k, p]));
      for (const [k, v] of Object.entries(a.specs)) {
        const p = props[k];
        if (!p) { e(`specs.${k} ist für Elementtyp "${a.kind}" nicht definiert (data/meta/kinds.json)`); continue; }
        if (v === null) continue;
        if (p.t === 'num' && (typeof v !== 'number' || !Number.isFinite(v))) e(`specs.${k} muss eine Zahl sein`);
        if (p.t === 'bool' && typeof v !== 'boolean') e(`specs.${k} muss true oder false sein`);
        if (p.t === 'text' && typeof v !== 'string') e(`specs.${k} muss Text sein`);
        if (p.t === 'enum' && !p.o.includes(v)) e(`specs.${k} muss eines von ${p.o.join(', ')} sein`);
      }
    }
    if (a.sources !== undefined) {
      if (!Array.isArray(a.sources)) e('sources muss eine Liste sein');
      else a.sources.forEach((q, i) => {
        for (const k of Object.keys(q)) if (!ORDER.source.includes(k)) e(`sources[${i}].${k} ist unbekannt (for, ref, url)`);
        if (!Array.isArray(q.for) || !q.for.length || q.for.some(k => typeof k !== 'string')) e(`sources[${i}].for: Liste der belegten Felder, z. B. ["specs.loadKnM2"]`);
        str(q.ref, `sources[${i}].ref`, true);
        if (q.url !== undefined && !/^https?:\/\//.test(q.url)) e(`sources[${i}].url muss mit http:// oder https:// beginnen`);
      });
    }
    // Sicherheitsrelevante Werte nur mit Quelle
    for (const p of K?.props || []) if (p.safety && a.specs?.[p.k] != null && !(a.sources || []).some(q => q.for?.includes(`specs.${p.k}`))) e(`specs.${p.k} (${p.n}) braucht eine Quelle in sources`);
    if (a.optics !== undefined) {   // Licht, siehe docs/licht.md
      const o = a.optics || {}, pair = (v, p) => { if (v !== undefined && !(Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] <= v[1])) e(`${p} muss [kleinster, größter Wert] sein`); };
      // Mit beam stehen Linse, Winkel und Lichtstrom dort und die Wege in motion. optics nennt dann nur die Fähigkeiten
      if (a.beam) { for (const k of ['lm', 'zoom', 'edge', 'kelvin', 'beams', 'pan', 'tilt']) if (o[k] !== undefined) e(`optics.${k} steht schon in ${k === 'pan' || k === 'tilt' ? 'motion' : 'beam'}`); }
      else for (const k of ['lm', 'zoom', 'edge', 'pan', 'tilt']) if (o[k] === undefined) e(`optics.${k} fehlt`);
      for (const k of ['lm', 'beam', 'field', 'pan', 'tilt', 'kelvin', 'cri']) num(o[k], `optics.${k}`);
      pair(o.zoom, 'optics.zoom'); pair(o.cct, 'optics.cct');
      if (o.edge !== undefined && !['hart', 'weich'].includes(o.edge)) e('optics.edge muss hart oder weich sein');
      (o.beams || []).forEach((b, i) => { if (b.part !== undefined && !a.motion?.some(j => j.id === b.part)) e(`optics.beams[${i}].part "${b.part}" gibt es nicht in motion`); });
      (o.cells || []).forEach((c, i) => { str(c.id, `optics.cells[${i}].id`, true); if (c.part !== undefined && !a.motion?.some(j => j.id === c.part)) e(`optics.cells[${i}].part "${c.part}" gibt es nicht in motion`); });
    }
    if (a.dmx !== undefined && !(Array.isArray(a.dmx?.modes) && a.dmx.modes.every(m => m.name && Number.isInteger(m.footprint)))) e('dmx.modes: Liste mit name und footprint nötig');
    // Handgepflegte Belegungen: jede Adresse genau einmal, Teil und Rad vorhanden, Bereiche lückenlos im Wertebereich
    if (a.beam && Array.isArray(a.dmx?.modes)) for (const m of a.dmx.modes) {
      const p = `dmx "${m.name}"`, at = (m.channels || []).flatMap(c => c.at || []), parts = [...(a.motion || []), ...(a.optics?.cells || [])].map(x => x.id), wheels = (a.optics?.wheels || []).map(w => w.name);
      if (at.length !== m.footprint || new Set(at).size !== at.length || at.some(n => !(n >= 1 && n <= m.footprint))) e(`${p}: die Kanäle belegen nicht jede Adresse von 1 bis ${m.footprint} genau einmal`);
      for (const c of m.channels || []) {
        const q = `${p} Kanal ${c.at?.[0]}`; if (c.part !== undefined && !parts.includes(c.part)) e(`${q}: part "${c.part}" gibt es weder in motion noch in optics.cells`);
        let last = -1; for (const f of c.functions || []) { if (f.from <= last || f.to < f.from || f.to > 255) e(`${q}: Bereich ${f.from}–${f.to} überschneidet sich oder liegt außerhalb von 0–255`); last = f.to; if (f.wheel !== undefined && !wheels.includes(f.wheel)) e(`${q}: Rad "${f.wheel}" fehlt in optics.wheels`);
          let l = f.from - 1; for (const t of f.sets || []) { if (t.from <= l || t.to < t.from || t.to > f.to) e(`${q}: Bereich ${t.from}–${t.to} (${t.name}) passt nicht`); l = t.to; } }
      }
    }
    if (a.motion !== undefined) {
      if (!Array.isArray(a.motion) || !a.motion.length) e('motion muss eine Liste mit mindestens einem Gelenk sein');
      else a.motion.forEach((j, i) => {
        const p = `motion[${i}]`, vec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
        for (const k of Object.keys(j)) if (!ORDER.joint.includes(k)) e(`${p}.${k} ist unbekannt (${ORDER.joint.join(', ')})`);
        str(j.id, `${p}.id`, true); str(j.name, `${p}.name`, true);
        if (a.motion.findIndex(q => q.id === j.id) !== i) e(`${p}.id "${j.id}" gibt es doppelt`);
        if (!['slide', 'hinge', 'ball', 'flex'].includes(j.type)) e(`${p}.type muss slide, hinge, ball oder flex sein`);
        if (j.parent !== undefined && !a.motion.slice(0, i).some(q => q.id === j.parent)) e(`${p}.parent "${j.parent}" muss ein weiter oben stehendes Gelenk sein`);
        if (!vec(j.origin)) e(`${p}.origin muss [x, y, z] in mm sein`);
        if (!vec(j.axis) || Math.abs(Math.hypot(...j.axis) - 1) > .001) e(`${p}.axis muss ein Richtungsvektor [x, y, z] der Länge 1 sein`);
        if (j.type === 'flex') { for (const k of ['length', 'minRadius']) if (!(j[k] > 0)) e(`${p}.${k} (mm) fehlt oder ist nicht größer als 0`); }
        else {
          if (!Number.isFinite(j.min) || !Number.isFinite(j.max) || j.min >= j.max || j.min > 0 || j.max < 0) e(`${p}: min und max nötig, min < max, und 0 (Lage im 3D-Modell) dazwischen`);
          if (j.drive !== undefined && (typeof j.drive !== 'string' || j.type !== 'slide' || j.min !== 0)) e(`${p}.drive nur bei slide mit min 0`);
          if (j.zero !== undefined && !Number.isFinite(j.zero)) e(`${p}.zero muss eine Zahl sein`);
          if (j.step !== undefined && !(j.step > 0)) e(`${p}.step muss größer als 0 sein`);
          if (j.label !== undefined && (typeof j.label !== 'string' || !j.label || !(j.step > 0))) e(`${p}.label: Bezeichnung der Rasten, braucht step`);
        }
      });
    }
    if (a.beam !== undefined) {   // Lichtaustritt eines Scheinwerfers (docs/scheinwerfer.md)
      const b = a.beam || {}, vec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), pos = (v, p) => { if (!(v > 0)) e(`${p} fehlt oder ist nicht größer als 0`); }, joint = (id, p) => { if (!a.motion?.some(q => q.id === id)) e(`${p} "${id}" muss eine id aus motion sein`); };
      const only = (o, order, p) => { for (const k of Object.keys(o || {})) if (!order.includes(k)) e(`${p}.${k} ist unbekannt (${order.join(', ')})`); };
      only(b, ORDER.beam, 'beam'); only(b.lens, ORDER.beamLens, 'beam.lens'); only(b.doors, ORDER.beamDoors, 'beam.doors');
      if (b.part !== undefined) joint(b.part, 'beam.part');
      if (!vec(b.lens?.origin)) e('beam.lens.origin muss [x, y, z] in mm sein');
      if (!vec(b.lens?.axis) || Math.abs(Math.hypot(...b.lens.axis) - 1) > .001) e('beam.lens.axis muss ein Richtungsvektor [x, y, z] der Länge 1 sein');
      pos(b.lens?.d, 'beam.lens.d (mm)');
      if (!Array.isArray(b.angle) || b.angle.length !== 2 || !(b.angle[0] > 0) || !(b.angle[1] >= b.angle[0]) || !(b.angle[1] < 180)) e('beam.angle: kleinster und größter Öffnungswinkel in Grad');
      if (Array.isArray(b.lumens)) { if (b.lumens.length !== 2) e('beam.lumens: eine Zahl oder zwei, beim kleinsten und beim größten Winkel'); b.lumens.forEach(v => pos(v, 'beam.lumens')); } else if (b.lumens !== undefined) pos(b.lumens, 'beam.lumens');
      if (b.kelvin !== undefined) pos(b.kelvin, 'beam.kelvin');
      if (!['soft', 'hard'].includes(b.edge)) e('beam.edge muss soft oder hard sein');
      if (b.source !== undefined && !['halogen', 'led', 'discharge'].includes(b.source)) e('beam.source muss halogen, led oder discharge sein');
      if (b.doors) {
        pos(b.doors.offset, 'beam.doors.offset (mm)'); if (b.doors.part !== undefined) joint(b.doors.part, 'beam.doors.part');
        const L = b.doors.leaves || []; if (L.length !== 4 || ['oben', 'unten', 'links', 'rechts'].some(s => !L.some(l => l.side === s))) e('beam.doors.leaves: je ein Flügel für oben, unten, links und rechts');
        L.forEach((l, i) => { only(l, ORDER.beamLeaf, `beam.doors.leaves[${i}]`); joint(l.part, `beam.doors.leaves[${i}].part`); pos(l.length, `beam.doors.leaves[${i}].length (mm)`); });
      }
      if (b.assumed !== undefined && (!Array.isArray(b.assumed) || b.assumed.some(k => typeof k !== 'string'))) e('beam.assumed: Liste der angenommenen Felder');
    }
    if (a.sound !== undefined) {   // Abstrahlung eines Lautsprechers (docs/lautsprecher.md)
      const s = a.sound || {}, pos = v => Number.isFinite(v) && v > 0, two = v => Array.isArray(v) && v.length === 2 && v.every(pos);
      for (const k of Object.keys(s)) if (!ORDER.sound.includes(k)) e(`sound.${k} ist unbekannt (${ORDER.sound.join(', ')})`);
      if (!two(s.coverage) || s.coverage.some(v => v > 360)) e('sound.coverage: Öffnungswinkel [waagerecht, senkrecht] in Grad');
      if (s.rotatable !== undefined && s.rotatable !== true) e('sound.rotatable muss true sein oder fehlen');
      if (s.range !== undefined && (!two(s.range) || s.range[0] >= s.range[1])) e('sound.range: untere und obere Grenze in Hz');
      for (const k of ['crossover', 'height']) if (s[k] !== undefined && !pos(s[k])) e(`sound.${k} muss größer als 0 sein`);
      for (const k of ['coupling', 'compensation']) if (s[k] !== undefined && (!Array.isArray(s[k]) || !s[k].length || s[k].some((q, i) => !Array.isArray(q) || q.length !== 2 || typeof q[1] !== 'string' || (q[0] === null ? i !== s[k].length - 1 : !pos(q[0]) || (i && q[0] <= s[k][i - 1][0]))))) e(`sound.${k}: aufsteigend [bis, Stellung], nur der letzte Eintrag darf null (ohne Grenze) haben`);
      if (s.assumed !== undefined && (!Array.isArray(s.assumed) || s.assumed.some(k => !ORDER.sound.includes(k)))) e('sound.assumed: Liste der angenommenen Felder');
      if (!(a.sources || []).some(q => q.for?.includes('sound'))) e('sound braucht eine Quelle in sources');
    }
    // Verbindungspunkte und Gurtrohre (docs/verbindungspunkte.md)
    for (const [f, order] of [['dock', ORDER.dock], ['rails', ORDER.rail], ['clamps', ORDER.clamp]]) if (a[f] !== undefined) {
      if (!Array.isArray(a[f]) || !a[f].length) { e(`${f} muss eine Liste mit mindestens einem Eintrag sein`); continue; }
      a[f].forEach((j, i) => {
        const p = `${f}[${i}]`, vec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), one = v => vec(v) && Math.abs(Math.hypot(...v) - 1) < .001;
        for (const k of Object.keys(j)) if (!order.includes(k)) e(`${p}.${k} ist unbekannt (${order.join(', ')})`);
        str(j.id, `${p}.id`, true);
        if (a[f].findIndex(q => q.id === j.id) !== i) e(`${p}.id "${j.id}" gibt es doppelt`);
        if (!mountSystems[j.system]) e(`${p}.system "${j.system}" ist nicht in data/meta/mount-systems.json`);
        if (f === 'rails') { if (!vec(j.from) || !vec(j.to) || Math.hypot(...j.from.map((v, k) => v - j.to[k])) < 1) e(`${p}: from und to müssen zwei verschiedene Punkte [x, y, z] in mm sein`); return; }
        if (j.part !== undefined && !a.motion?.some(q => q.id === j.part)) e(`${p}.part "${j.part}" muss eine id aus motion sein`);
        if (!vec(j.origin)) e(`${p}.origin muss [x, y, z] in mm sein`);
        if (f === 'clamps') { if (!one(j.along)) e(`${p}.along muss ein Richtungsvektor [x, y, z] der Länge 1 sein`); return; }
        if (!one(j.axis) || !one(j.up)) e(`${p}: axis und up müssen Richtungsvektoren [x, y, z] der Länge 1 sein`);
        else if (Math.abs(j.axis.reduce((s, v, k) => s + v * j.up[k], 0)) > .001) e(`${p}: up muss senkrecht auf axis stehen`);
        if (!Number.isInteger(j.turns) || j.turns < 1) e(`${p}.turns muss eine ganze Zahl ab 1 sein`);
        if (j.gender !== undefined && !['m', 'f'].includes(j.gender)) e(`${p}.gender muss m oder f sein`);
      });
    }
    for (const [f, order] of [['hang', ORDER.hang], ['strands', ORDER.strand]]) if (a[f] !== undefined) {   // Aufhängepunkte und Ketten (docs/hebezeuge.md)
      if (!Array.isArray(a[f]) || !a[f].length) { e(`${f} muss eine Liste mit mindestens einem Eintrag sein`); continue; }
      const point = (q, p) => {
        if (!Array.isArray(q?.origin) || q.origin.length !== 3 || !q.origin.every(Number.isFinite)) e(`${p}.origin muss [x, y, z] in mm sein`);
        if (q?.part !== undefined && !(Array.isArray(a.motion) && a.motion.some(j => j.id === q.part))) e(`${p}.part "${q.part}" gibt es nicht in motion`);
      };
      a[f].forEach((q, i) => {
        const p = `${f}[${i}]`;
        for (const k of Object.keys(q)) if (!order.includes(k)) e(`${p}.${k} ist unbekannt (${order.join(', ')})`);
        str(q.id, `${p}.id`, true);
        if (a[f].findIndex(z => z.id === q.id) !== i) e(`${p}.id "${q.id}" gibt es doppelt`);
        if (f === 'hang') { if (!['up', 'down'].includes(q.role)) e(`${p}.role muss up oder down sein`); point(q, p); if (q.along !== undefined && !(Array.isArray(q.along) && q.along.length === 3 && Math.abs(Math.hypot(...q.along) - 1) < .001)) e(`${p}.along muss ein Richtungsvektor [x, y, z] der Länge 1 sein`); return; }
        if (q.kind !== 'chain') e(`${p}.kind muss chain sein`);
        for (const k of ['d', 'pitch', 'length']) if (!(q[k] > 0)) e(`${p}.${k} (mm) fehlt oder ist nicht größer als 0`);
        for (const k of ['from', 'to']) { for (const z of Object.keys(q[k] || {})) if (!ORDER.strandEnd.includes(z)) e(`${p}.${k}.${z} ist unbekannt (part, origin)`); point(q[k], `${p}.${k}`); }
      });
    }
    // Traglast je Anschluss (docs/traglasten.md)
    const pts = [...(Array.isArray(a.dock) ? a.dock : []), ...(Array.isArray(a.clamps) ? a.clamps : []), ...(Array.isArray(a.hang) ? a.hang : [])].map(q => q.id);
    if (a.loads === undefined) { if (['stand', 'adapter', 'speaker_mount', 'hoist'].includes(a.kind) && pts.length) e('loads fehlt: Traglast je Anschluss, unbekannt mit kg null'); }
    else if (!Array.isArray(a.loads) || !a.loads.length) e('loads muss eine Liste mit mindestens einem Eintrag sein');
    else {
      const vec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), pos = v => Number.isFinite(v) && v > 0, all = [];
      a.loads.forEach((l, i) => {
        const p = `loads[${i}]`;
        for (const k of Object.keys(l)) if (!ORDER.load.includes(k)) e(`${p}.${k} ist unbekannt (${ORDER.load.join(', ')})`);
        if (!Array.isArray(l.at) || !l.at.length) e(`${p}.at braucht mindestens eine id aus dock, clamps oder hang`);
        else for (const q of l.at) if (pts.filter(x => x === q).length !== 1) e(`${p}.at "${q}" muss genau einmal in dock, clamps oder hang vorkommen`);
        if (!['top', 'hang', 'any'].includes(l.use)) e(`${p}.use muss top, hang oder any sein`);
        if (l.held !== undefined && !(Number.isInteger(l.held) && l.held >= 2)) e(`${p}.held (Zahl der Aufhängungen) muss eine ganze Zahl ab 2 sein`);
        if (l.kg !== null && !pos(l.kg)) e(`${p}.kg muss größer als 0 sein oder null (offen)`);
        for (const k of ['overPeopleKg', 'minKg']) if (l[k] !== undefined && (!pos(l[k]) || !(l[k] <= l.kg))) e(`${p}.${k} muss größer als 0 und höchstens kg sein`);
        if (l.curve !== undefined) {
          const c = l.curve || {};
          for (const k of Object.keys(c)) if (!ORDER.loadCurve.includes(k)) e(`${p}.curve.${k} ist unbekannt (${ORDER.loadCurve.join(', ')})`);
          if (c.by === 'joint') {   // je Stellung eines Gelenks, zum Beispiel das Loch eines Flugrahmens
            const j = a.motion?.find(q => q.id === c.joint), end = j && j.max + (j.zero || 0);
            if (!j) e(`${p}.curve.joint "${c.joint}" muss eine id aus motion sein`);
            if (c.origin !== undefined || c.axis !== undefined) e(`${p}.curve: origin und axis gibt es bei joint nicht`);
            if (!Array.isArray(c.points) || !c.points.length || c.points.some((q, k) => !Array.isArray(q) || q.length !== 2 || !Number.isFinite(q[0]) || !pos(q[1]) || q[1] > l.kg || (k && q[0] <= c.points[k - 1][0]))) e(`${p}.curve.points: [bis, kg] mit aufsteigender Stellung, höchstens kg`);
            else { all.push(...c.points.map(q => q[1])); if (j && c.points.at(-1)[0] < end) e(`${p}.curve.points enden vor der letzten Stellung ${end}`); }
            if (l.kg !== null) all.push(l.kg); return;
          }
          if (c.joint !== undefined) e(`${p}.curve.joint gibt es nur bei by joint`);
          if (!['height', 'reach'].includes(c.by)) e(`${p}.curve.by muss height, reach oder joint sein`);
          if (!vec(c.origin) || !vec(c.axis) || Math.abs(Math.hypot(...c.axis) - 1) > .001) e(`${p}.curve braucht origin [x, y, z] und axis der Länge 1`);
          if (!Array.isArray(c.points) || !c.points.length || c.points.some((q, k) => !Array.isArray(q) || q.length !== 2 || !pos(q[0]) || !pos(q[1]) || q[1] > l.kg || (k && (q[0] <= c.points[k - 1][0] || q[1] > c.points[k - 1][1])))) e(`${p}.curve.points: [mm, kg] mit wachsendem Abstand und nicht steigender Last, höchstens kg`);
          else all.push(...c.points.map(q => q[1]));
        }
        if (l.kg !== null) all.push(l.kg);
      });
      if (a.loads.some(l => l.kg !== null) && !(a.sources || []).some(q => q.for?.includes('loads'))) e('loads (Traglast) braucht eine Quelle in sources');
      if (a.specs && 'loadKg' in a.specs && (a.specs.loadKg === null ? all.length : !all.includes(a.specs.loadKg))) e(`specs.loadKg ${a.specs.loadKg} passt nicht zu loads`);
    }
    if (a.hitches !== undefined) {   // Anschlagarten einer Schlinge (docs/anschlagmittel.md)
      if (!Array.isArray(a.hitches) || a.hitches.length < 2) e('hitches muss eine Liste mit mindestens zwei Anschlagarten sein');
      else {
        const same = (x, y) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null), vec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
        a.hitches.forEach((h, i) => {
          const p = `hitches[${i}]`;
          for (const k of Object.keys(h)) if (!ORDER.hitch.includes(k)) e(`${p}.${k} ist unbekannt (${ORDER.hitch.join(', ')})`);
          str(h.id, `${p}.id`, true); str(h.name, `${p}.name`, true);
          if (a.hitches.findIndex(q => q.id === h.id) !== i) e(`${p}.id "${h.id}" gibt es doppelt`);
          if (!Array.isArray(h.hang) || !h.hang.some(q => q.role === 'down') || h.hang.some(q => !vec(q.origin))) e(`${p}.hang braucht einen Lastpunkt (role down)`);
          if (h.clamps !== undefined && (!Array.isArray(h.clamps) || h.clamps.some(q => !mountSystems[q.system] || !vec(q.origin) || !vec(q.along)))) e(`${p}.clamps: system, origin und along nötig`);
          if (h.loadKg !== undefined && !(h.loadKg > 0)) e(`${p}.loadKg muss größer als 0 sein`);
        });
        if (a.hitches.some(h => h.loadKg !== undefined) && !(a.sources || []).some(q => q.for?.includes('hitches.loadKg'))) e('hitches.loadKg (Traglast) braucht eine Quelle in sources');
        if (!same(a.clamps, a.hitches[0].clamps) || !same(a.hang, a.hitches[0].hang)) e('clamps und hang müssen der ersten Anschlagart in hitches entsprechen');
      }
    }
    if (a.media !== undefined) {
      for (const [k, v] of Object.entries(a.media)) {
        if (!ORDER.media.includes(k)) { e(`media.${k} ist unbekannt (image, front, rear, model)`); continue; }
        if (v === null) continue;
        if (typeof v !== 'object') { e(`media.${k} muss null oder {"url": …} bzw. {"file": …} sein`); continue; }
        const refKeys = k === 'model' ? ORDER.mediaRef : ['url', 'file', 'note'];
        for (const q of Object.keys(v)) if (!refKeys.includes(q)) e(`media.${k}.${q} ist unbekannt (${refKeys.join(', ')})`);
        if (k === 'model') {
          const fmt = v.format ?? modelFormat(v.url || v.file || '');
          if (!MODEL_FORMATS.includes(fmt)) e(`media.model: Format "${fmt || '?'}" unbekannt – Dateiendung oder format angeben (${MODEL_FORMATS.join(', ')})`);
          if (v.schematic !== undefined && v.schematic !== true) e('media.model.schematic nur true oder weglassen');
          if (v.up !== undefined && !['y', 'z'].includes(v.up)) e('media.model.up muss "y" oder "z" sein');
        }
        if ((v.url === undefined) === (v.file === undefined)) e(`media.${k}: genau eines von url oder file angeben`);
        if (v.url !== undefined && !/^https?:\/\//.test(v.url)) e(`media.${k}.url muss mit http:// oder https:// beginnen`);
        if (v.file !== undefined && !existsSync(join(ROOT, 'data', 'media', v.file))) e(`media.${k}.file "${v.file}" gibt es nicht in data/media/`);
      }
    }
    for (const f of ['shortName', 'area', 'group', 'manufacturer', 'partNumber', 'description', 'notes']) str(a[f], f);
    if (a.url !== undefined && !/^https?:\/\//.test(a.url)) e('url muss mit http:// oder https:// beginnen');
    if (a.connectorType !== undefined && !connectorTypes[a.connectorType]) e(`connectorType "${a.connectorType}" ist nicht in data/meta/connector-types.json`);
    num(a.weightKg, 'weightKg', { nullable: true });
    if (a.weightKg === 0) e('weightKg 0 ist nicht erlaubt – unbekannt = null (offen)');
    price(a.price, 'price');

    if (a.rack !== undefined) {
      const r = a.rack;
      if (!MOUNTS.includes(r.mount)) e(`rack.mount muss eines von ${MOUNTS.join(', ')} sein`);
      num(r.units, 'rack.units'); num(r.fraction, 'rack.fraction');
      if (r.fraction > 1) e('rack.fraction muss zwischen 0 und 1 liegen');
      num(r.width, 'rack.width'); num(r.height, 'rack.height'); num(r.depth, 'rack.depth', { nullable: true });
      if (r.units !== undefined && (r.units * 2) % 1) e('rack.units in 0,5-HE-Schritten');
    }
    if (a.io !== undefined) {
      for (const k of Object.keys(a.io)) if (!['front', 'rear'].includes(k)) e(`io.${k}: nur front und rear erlaubt`);
      for (const s of ['front', 'rear']) if (a.io[s] !== null && a.io[s] !== undefined && !Array.isArray(a.io[s])) e(`io.${s} muss eine Liste oder null (offen) sein`);
      for (const s of ['front', 'rear']) (a.io[s] || []).forEach((p, i) => {
        if (!ioSet.has(p.type)) e(`io.${s}[${i}].type "${p.type}" ist unbekannt (siehe data/meta/io-types.json)`);
        num(p.count, `io.${s}[${i}].count`, { min: 1, int: true });
        str(p.label, `io.${s}[${i}].label`);
        if (typeof p.label === 'string' && p.label.includes(';')) e(`io.${s}[${i}].label darf kein ";" enthalten`);
        for (const k of Object.keys(p)) if (!ORDER.port.includes(k)) e(`io.${s}[${i}].${k} ist unbekannt`);
        if (p.dir !== undefined && !DIRS.includes(p.dir)) e(`io.${s}[${i}].dir muss in, out oder io sein`);
        if (p.ports !== undefined) {
          if (!Array.isArray(p.ports)) e(`io.${s}[${i}].ports muss eine Liste sein`);
          else {
            if (p.ports.length !== p.count) e(`io.${s}[${i}].ports: ${p.ports.length} Einträge, count ist ${p.count}`);
            p.ports.forEach((d, j) => {
              const q = `io.${s}[${i}].ports[${j}]`;
              for (const k of Object.keys(d)) if (!ORDER.portDetail.includes(k)) e(`${q}.${k} ist unbekannt`);
              str(d.label, `${q}.label`);
              if (d.face !== undefined && !connectorFaces[d.face]) e(`${q}.face "${d.face}" ist nicht in data/meta/connector-faces.json`);
              if (d.gender !== undefined && !['m', 'f'].includes(d.gender)) e(`${q}.gender muss m oder f sein`);
              if (d.dir !== undefined && !DIRS.includes(d.dir)) e(`${q}.dir muss in, out oder io sein`);
            });
          }
        }
      });
    }
    if (a.variants !== undefined) {
      if (!Array.isArray(a.variants)) e('variants muss eine Liste sein');
      else a.variants.forEach((v, i) => {
        num(v.units, `variants[${i}].units`); num(v.depth, `variants[${i}].depth`);
        num(v.weightKg, `variants[${i}].weightKg`); num(v.usableDepth, `variants[${i}].usableDepth`);
        str(v.partNumber, `variants[${i}].partNumber`); str(v.dimensions, `variants[${i}].dimensions`);
        price(v.price, `variants[${i}].price`);
      });
    }
    if (a.status !== undefined) for (const [k, v] of Object.entries(a.status)) {
      if (!ORDER.status.includes(k)) e(`status.${k} ist unbekannt`);
      if (v !== true) e(`status.${k}: nur true eintragen, sonst Feld weglassen`);
    }
    if (a.cutout !== undefined) {
      const c = a.cutout;
      num(c.w, 'cutout.w', { min: 1 }); num(c.h, 'cutout.h', { min: 1 });
      if (!Array.isArray(c.cut) || !c.cut.length) e('cutout.cut muss eine nicht leere Liste sein');
      else c.cut.forEach((q, i) => {
        const p = `cutout.cut[${i}]`;
        if (!['c', 'h', 'r'].includes(q.t)) e(`${p}.t muss c (Ausschnitt rund), h (Bohrung) oder r (Ausschnitt eckig) sein`);
        if (q.t === 'r') { num(q.w, `${p}.w`, { min: 0.1 }); num(q.h, `${p}.h`, { min: 0.1 }); if (q.w === undefined || q.h === undefined) e(`${p}: w und h angeben`); }
        else { num(q.d, `${p}.d`, { min: 0.1 }); if (q.d === undefined) e(`${p}.d (Durchmesser) fehlt`); }
        num(q.x, `${p}.x`, { min: -1000 }); num(q.y, `${p}.y`, { min: -1000 });
      });
    }
    if (a.body3d !== undefined) {
      const b = a.body3d, f = a.connector?.form;
      if (a.kind !== 'connector' || !['d', 'panel'].includes(f)) e('body3d nur bei Einbausteckern (connector.form d oder panel)');
      if (!b || typeof b !== 'object') e('body3d muss ein Objekt sein');
      else {
        for (const k of Object.keys(b)) if (!ORDER.body3d.includes(k)) e(`body3d.${k} ist unbekannt`);
        if (b.mount !== undefined && !['f', 'r'].includes(b.mount)) e('body3d.mount muss f (Flansch vor der Blende) oder r (von hinten montiert) sein');
        if (!b.front && !b.body && !b.rear) e('body3d braucht mindestens front, body oder rear');
        const need = { front: 'height', body: 'depth', rear: 'depth' };
        for (const [k, len] of Object.entries(need)) {
          const x = b[k], p = `body3d.${k}`;
          if (x === undefined) continue;
          if (!x || typeof x !== 'object') { e(`${p} muss ein Objekt sein`); continue; }
          for (const q of Object.keys(x)) if (!ORDER.body3dPart.includes(q) || (q === 'flange' && k !== 'front') || ((q === 'height' || q === 'depth') && q !== len)) e(`${p}.${q} ist hier nicht vorgesehen`);
          if (x[len] === undefined) e(`${p}.${len} fehlt (mm ab Blendenvorderseite)`);
          num(x[len], `${p}.${len}`, { min: 0.1 }); num(x.flange, `${p}.flange`, { min: 0.1 });
          num(x.d, `${p}.d`, { min: 0.1 }); num(x.w, `${p}.w`, { min: 0.1 }); num(x.h, `${p}.h`, { min: 0.1 });
          if (x.d !== undefined && (x.w !== undefined || x.h !== undefined)) e(`${p}: Kontur entweder rund (d) oder eckig (w + h)`);
          if ((x.w === undefined) !== (x.h === undefined)) e(`${p}: w und h nur zusammen angeben`);
          if (k === 'front' && x.flange !== undefined && x.height !== undefined && x.flange > x.height) e(`${p}.flange ist größer als der Überstand height`);
        }
        if (b.rear && !a.connector?.rear?.face) e('body3d.rear nur bei Steckern mit Rückseitenbuchse (connector.rear.face)');
        if (b.front && b.body && b.rear && b.rear.depth > b.body.depth) e('body3d.rear.depth liegt hinter dem Ende des Körpers (body.depth)');
        if (b.panel !== undefined) {
          for (const k of Object.keys(b.panel)) if (!ORDER.body3dPanel.includes(k)) e(`body3d.panel.${k} ist unbekannt`);
          num(b.panel.min, 'body3d.panel.min', { min: 0.1 }); num(b.panel.max, 'body3d.panel.max', { min: 0.1 });
          if (b.panel.min !== undefined && b.panel.max !== undefined && b.panel.min > b.panel.max) e('body3d.panel: min ist größer als max');
        }
        str(b.src, 'body3d.src', true); str(b.note, 'body3d.note');
        if (b.chk !== undefined && b.chk !== 1) e('body3d.chk: nur 1 (ungeprüft) eintragen, sonst weglassen');
      }
    }
    if (a.connector !== undefined) {
      const c = a.connector;
      if (a.kind !== 'connector') e('connector nur bei Elementtyp connector');
      if (!c || typeof c !== 'object') e('connector muss ein Objekt sein');
      else {
        for (const k of Object.keys(c)) if (!ORDER.connector.includes(k)) e(`connector.${k} ist unbekannt`);
        if (!FORMS.includes(c.form)) e(`connector.form muss eines von ${FORMS.join(', ')} sein (d = D-Loch, panel = eigener Ausschnitt, cable = Kabelstecker)`);
        if (c.form === 'panel' && !a.cutout) e('connector.form "panel" braucht einen eigenen cutout (Footprint/DXF)');
        if (c.form === 'd' && a.cutout) e('connector.form "d" passt nicht zu einem eigenen cutout – form "panel" verwenden');
        for (const s of ['front', 'rear']) {
          const x = c[s], p = `connector.${s}`;
          if (x === undefined) continue;
          for (const k of Object.keys(x)) if (!ORDER.side.includes(k)) e(`${p}.${k} ist unbekannt`);
          if (x.term !== undefined) {
            if (x.face !== undefined || x.gender !== undefined) e(`${p}: entweder term oder face + gender angeben`);
            if (!terminations[x.term]) e(`${p}.term "${x.term}" ist nicht in data/meta/terminations.json`);
          } else {
            if (!connectorFaces[x.face]) e(`${p}.face "${x.face}" ist nicht in data/meta/connector-faces.json`);
            if (!['m', 'f'].includes(x.gender)) e(`${p}.gender muss m (Stecker) oder f (Buchse) sein`);
          }
          str(x.note, `${p}.note`);
        }
      }
    }
    if (a.cable !== undefined) {
      const c = a.cable;
      if (a.kind !== 'cable') e('cable nur bei Elementtyp cable');
      for (const k of Object.keys(c)) if (!ORDER.cable.includes(k)) e(`cable.${k} ist unbekannt`);
      if (!CABLE_KINDS.includes(c.kind)) e('cable.kind muss patch (konfektioniert) oder bulk (Meterware) sein');
      if (c.kind === 'patch') {
        for (const s of ['a', 'b']) {
          const x = c[s];
          if (!x) { e(`cable.${s} fehlt (Stecker an diesem Ende)`); continue; }
          for (const k of Object.keys(x)) if (!['face', 'gender', 'note'].includes(k)) e(`cable.${s}.${k} ist unbekannt`);
          if (!connectorFaces[x.face]) e(`cable.${s}.face "${x.face}" ist nicht in data/meta/connector-faces.json`);
          if (!['m', 'f'].includes(x.gender)) e(`cable.${s}.gender muss m oder f sein`);
        }
        if (c.lengths !== undefined && !(Array.isArray(c.lengths) && c.lengths.length && c.lengths.every(v => typeof v === 'number' && v > 0))) e('cable.lengths muss eine Liste positiver Längen in m sein');
      } else if (c.a || c.b || c.lengths) e('Meterware (bulk) hat keine Enden a/b und keine lengths');
      str(c.spec, 'cable.spec');
    }
    if (a.inventory !== undefined) { num(a.inventory.qty, 'inventory.qty', { int: true }); str(a.inventory.location, 'inventory.location'); str(a.inventory.note, 'inventory.note'); }
    if (a.rackmanufaktur !== undefined) {
      const k = a.rackmanufaktur.key;
      str(k, 'rackmanufaktur.key', true);
      if (k) { if (rmKeys.has(k)) e(`rackmanufaktur.key "${k}" gibt es schon in ${rmKeys.get(k)}`); else rmKeys.set(k, file); }
      num(a.rackmanufaktur.order, 'rackmanufaktur.order', { int: true });
    }
  }
  for (const { file, id, data: v } of views) {
    const e = msg => errs.push(`${file}: ${msg}`);
    if (!ids.has(id)) e(`kein Artikel mit id "${id}" (Dateiname = Artikel-id)`);
    for (const k of Object.keys(v)) if (!['hw', 'w', 'h', 'real', 'f', 'r'].includes(k)) e(`unbekanntes Feld "${k}"`);
    if (v.real !== undefined && v.real !== 1) e('real darf nur 1 sein');
    for (const k of ['hw', 'w', 'h']) if (v[k] !== undefined && !(typeof v[k] === 'number' && v[k] > 0)) e(`${k} muss eine positive Zahl in mm sein`);
    if ((v.w === undefined) !== (v.h === undefined)) e('w und h nur zusammen angeben');
    if (!v.f && !v.r) e('weder f (vorn) noch r (hinten) vorhanden');
    for (const s of ['f', 'r']) if (v[s] !== undefined) {
      if (!Array.isArray(v[s])) { e(`${s} muss eine Liste sein`); continue; }
      v[s].forEach((el, i) => {
        if (typeof el.t !== 'string') e(`${s}[${i}].t fehlt`);
        if (typeof el.x !== 'number' || typeof el.y !== 'number') e(`${s}[${i}]: x und y müssen Zahlen (mm) sein`);
        if (el.l !== undefined && typeof el.l !== 'string') e(`${s}[${i}].l muss Text sein`);
      });
    }
  }
  // Vorlagen: ganze Aufbauten aus Artikeln (docs/verbindungspunkte.md)
  for (const { file, id, data: t } of templates) {
    const e = m => errs.push(`${file}: ${m}`), vec = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
    if (t.id !== id) e('id muss dem Dateinamen entsprechen');
    if (typeof t.name !== 'string' || !Array.isArray(t.parts) || !t.parts.length) { e('name und parts sind Pflicht'); continue; }
    t.parts.forEach((p, i) => {
      if (!ids.has(p.article)) e(`parts[${i}].article "${p.article}" gibt es nicht`);
      if (!vec(p.pos, 3)) e(`parts[${i}].pos muss [x, y, z] in mm sein`);
      if (!vec(p.rot, 4) || Math.abs(Math.hypot(...p.rot) - 1) > .001) e(`parts[${i}].rot muss ein Quaternion [x, y, z, w] der Länge 1 sein`);
    });
    (t.open || []).forEach((o, i) => { if (typeof o.name !== 'string' || !vec(o.from, 3) || !vec(o.to, 3)) e(`open[${i}] braucht name, from und to`); if (o.article !== undefined && !ids.has(o.article)) e(`open[${i}].article "${o.article}" gibt es nicht`); });
  }
  return errs;
}

// ---------- io: Text <-> Liste (in io.mjs, damit der Rackmanufaktur-Export ohne Node läuft) ----------
export { ioParse, ioString } from './io.mjs';
