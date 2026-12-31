#!/usr/bin/env node
// Prüft alle Artikel und erzeugt die statische API unter public/api/v1/.
//
//   node scripts/build.mjs            prüfen + bauen
//   node scripts/build.mjs --check    nur prüfen (z. B. vor einem Commit)
//   node scripts/build.mjs --format   Artikeldateien einheitlich formatieren, dann prüfen + bauen
import { rmSync, mkdirSync, writeFileSync, readFileSync, cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { ROOT, DATA, readJSON, loadAll, validate, formatArticle, formatView } from './lib/articles.mjs';
import { exportRM } from './lib/rackmanufaktur.mjs';
import { cutoutOf, cutoutText, cutoutDXF } from './lib/cutout.mjs';

const args = process.argv.slice(2);
const db = loadAll();

if (args.includes('--format')) {
  let n = 0;
  for (const { file, data } of db.articles) {
    const p = join(ROOT, file), next = formatArticle(data);
    if (readFileSync(p, 'utf8') !== next) { writeFileSync(p, next); n++; }
  }
  for (const { file, data } of db.views) {
    const p = join(ROOT, file), next = formatView(data);
    if (readFileSync(p, 'utf8') !== next) { writeFileSync(p, next); n++; }
  }
  console.log(`${n} Dateien neu formatiert`);
}

const errors = validate(db);
if (errors.length) {
  console.error(`${errors.length} Fehler:\n` + errors.map(e => '  ✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${db.articles.length} Artikel und ${db.views.length} Ansichten geprüft`);
if (args.includes('--check')) process.exit(0);

// Git-Stand, aus dem gebaut wird (für "Version … · Datum" auf der Seite und commit in der API)
const git = (() => {
  const run = cmd => execSync(`git -c safe.directory='*' ${cmd}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try { const [full, date] = run('log -1 --format=%H%n%cI').split('\n'); return { full, date }; }
  catch { /* kein git installiert: .git direkt lesen (ohne Datum) */ }
  try {
    const dir = join(ROOT, '.git'), head = readFileSync(join(dir, 'HEAD'), 'utf8').trim();
    if (!head.startsWith('ref: ')) return { full: head };
    const ref = head.slice(5);
    try { return { full: readFileSync(join(dir, ref), 'utf8').trim() }; }
    catch { const line = readFileSync(join(dir, 'packed-refs'), 'utf8').split('\n').find(l => l.endsWith(' ' + ref)); return line ? { full: line.split(' ')[0] } : {}; }
  } catch { return {}; }
})();
if (process.env.GIT_COMMIT) git.full = process.env.GIT_COMMIT;
const commit = git.full ? git.full.slice(0, 7) : null;
const generatedAt = new Date().toISOString();
const meta = { version: 1, generatedAt, commit, commitFull: git.full ?? null, commitDate: git.date ?? null };

// Einbauteile, die die Rackmanufaktur in 3D zeichnet: Art des Teils und Schlüssel in parts.json
const DRAWER_META = JSON.parse(readFileSync(join(ROOT, 'data', 'meta', 'rackmanufaktur-drawers.json'), 'utf8'));
function partOf(a) {
  const [type, key] = (a.rackmanufaktur?.key || '').split(/:(.*)/s), he = a.rack?.units, x = a.rackmanufaktur?.extra || {};
  if (['inlay', 'handheld', 'bodypack'].includes(type)) return { kind: type, id: key };
  if (type === 'capsule') {   // Kapsel auf dem Handsender, zu dem sie gehört, sonst auf dem ersten passenden
    const H = db.articles.map(o => o.data).filter(h => h.rackmanufaktur?.extra?.handheld?.family === x.capsule?.family).sort((p, q) => (p.rackmanufaktur.order ?? 0) - (q.rackmanufaktur.order ?? 0));
    const h = H.find(h => h.rackmanufaktur.extra.handheld.capsule === key) || H[0];
    return h ? { kind: 'handheld', id: h.rackmanufaktur.key.slice(9), capsule: key } : null;
  }
  if (type === 'shelf') return a.rack?.depth ? { kind: 'shelf', shelf: key, he } : null;   // Rackkits: das Gerät ist der Einbau
  if (type !== 'art') return null;
  if (a.rackmanufaktur.shelf) return { kind: 'shelf', shelf: a.rackmanufaktur.shelf.key, he };
  const dw = Object.keys(DRAWER_META).find(k => DRAWER_META[k].keys[he] === key);
  if (dw) return { kind: 'drawer', dw, he };
  const cover = key.match(/^(blank|vent|brush|label)[\d_]*$/);
  return cover && he ? { kind: cover[1], he } : null;
}

const viewOf = new Map(db.views.map(v => [v.id, v.data]));
const catOf = new Map(db.categories.map(c => [c.path, c]));
// Platzhalter: alle Felder mit Wert null (rekursiv), z. B. "weightKg", "media.image", "specs.powerW"
function openFields(a, base = '') {
  const out = [];
  for (const [k, v] of Object.entries(a)) {
    if (['price', 'rackmanufaktur', 'view', 'panelCutout', 'open', 'categoryNames'].includes(k) && !base) continue;
    const p = base ? `${base}.${k}` : k;
    if (v === null) out.push(p);
    else if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...openFields(v, p));
  }
  return out;
}
const articles = db.articles.map(({ data }) => {
  const { $schema, ...a } = data, v = viewOf.get(a.id);
  if (v) a.view = { ...(v.f?.length && { front: true }), ...(v.r?.length && { rear: true }) };
  // nur in der API: Pfadnamen der Kategorie und offene Felder (Platzhalter = null)
  a.categoryNames = catOf.get(a.category)?.names ?? [];
  const open = openFields(a);
  if (open.length) a.open = open;
  // nur in der API: Einbauausschnitt (eigener oder D-Norm) mit Text und Pfad zur DXF-Datei
  const c = cutoutOf(a);
  // nur in der API: woraus die Katalogseite die 3D-Ansicht zeigt (eigene Datei, Ansicht, Steckermaße, nur Hüllkörper)
  const r = a.rack || {}, sized = r.depth && (r.units || (r.width && r.height)), con = a.rackmanufaktur?.key?.startsWith('con:') && ['d', 'panel'].includes(a.connector?.form);
  const part3d = partOf(a);
  const model3d = a.media?.model ? 'file' : a.rackmanufaktur?.extra?.body && a.variants?.length ? 'case' : v?.real && r.depth ? 'view' : con && a.body3d ? 'connector' : part3d ? 'part' : ['device19', 'device'].includes(a.kind) && sized ? 'box' : null;
  if (model3d) a.model3d = model3d;
  if (model3d === 'part') a.part3d = part3d;
  if (c) a.panelCutout = { ...c, text: cutoutText(c), dxf: `dxf/${a.id}.dxf` };
  return a;
})
  .sort((x, y) => x.category.localeCompare(y.category) || x.name.localeCompare(y.name, 'de'));

const OUT = join(ROOT, 'public', 'api', 'v1');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'articles'), { recursive: true });
mkdirSync(join(OUT, 'rackmanufaktur'), { recursive: true });
mkdirSync(join(OUT, 'views'), { recursive: true });
mkdirSync(join(OUT, 'dxf'), { recursive: true });
const put = (rel, obj) => writeFileSync(join(OUT, rel), JSON.stringify(obj) + '\n');

const countIn = path => articles.filter(a => a.category === path || a.category.startsWith(path + '/')).length;
const withCounts = (tree, base = '') => tree.map(n => { const path = base ? `${base}/${n.id}` : n.id; return { ...n, path, count: countIn(path), ...(n.children && { children: withCounts(n.children, path) }) }; });
const taxonomy = withCounts(db.taxonomy);
const categories = db.categories.map(c => ({ ...c, count: countIn(c.path) }));
// Einbausysteme mit Anzahl der Artikel, die hineinpassen bzw. sie bieten
const mountSystems = Object.fromEntries(Object.entries(db.mountSystems).map(([k, m]) => [k, { ...m,
  fits: articles.filter(a => a.mount?.fits?.includes(k)).length, providedBy: articles.filter(a => a.mount?.provides?.some(p => p.system === k)).length }]));
const kinds = Object.fromEntries(Object.entries(db.kinds).map(([k, v]) => [k, { ...v, count: articles.filter(a => a.kind === k).length }]));

put('articles.json', { ...meta, count: articles.length, articles });
for (const a of articles) put(`articles/${a.id}.json`, { ...meta, article: a });
for (const v of db.views) put(`views/${v.id}.json`, { ...meta, id: v.id, view: v.data });
for (const a of articles) if (a.panelCutout) writeFileSync(join(OUT, a.panelCutout.dxf), cutoutDXF(a.panelCutout, `${a.name}${a.partNumber ? ' (' + a.partNumber + ')' : ''}`));
put('categories.json', { ...meta, taxonomy, categories });
put('kinds.json', { ...meta, kinds });
put('mount-systems.json', { ...meta, mountSystems });
put('io-types.json', { ...meta, ioTypes: db.ioTypes });
put('connector-types.json', { ...meta, connectorTypes: db.connectorTypes });
put('connector-faces.json', { ...meta, connectorFaces: db.connectorFaces });
put('terminations.json', { ...meta, terminations: db.terminations });
put('io-faces.json', { ...meta, ioFaces: db.ioFaces });
writeFileSync(join(OUT, 'article.schema.json'), readFileSync(join(ROOT, 'schema', 'article.schema.json')));
// eigene Bilder/Grafiken (media.*.file) unter api/v1/media/
if (existsSync(join(DATA, 'media'))) cpSync(join(DATA, 'media'), join(OUT, 'media'), { recursive: true, filter: p => !p.endsWith('README.md') });

// Anschlussseite eines Steckverbinders als Text, z. B. "XLR 3-pol Stecker" oder "Lötanschluss"
const sideTxt = x => !x ? '' : x.term ? (db.terminations[x.term]?.n ?? x.term)
  : `${db.connectorFaces[x.face]?.n ?? x.face} ${x.gender === 'm' ? 'Stecker' : 'Buchse'}`;

// CSV (Semikolon, UTF-8 mit BOM, damit Excel Umlaute richtig liest)
const cols = [
  ['id', a => a.id], ['name', a => a.name], ['kategorie', a => a.category], ['kategorie_name', a => a.categoryNames.join(' › ')], ['typ', a => db.kinds[a.kind]?.n ?? a.kind],
  ['bereich', a => a.area], ['gruppe', a => a.group], ['einbau_in', a => (a.mount?.fits || []).join(' ')], ['nimmt_auf', a => (a.mount?.provides || []).map(p => p.system).filter((v, i, l) => l.indexOf(v) === i).join(' ')],
  ['hersteller', a => a.manufacturer], ['artikelnummer', a => a.partNumber], ['bauform', a => a.rack?.mount ?? a.connector?.form],
  ['he', a => a.rack?.units], ['breite_anteil', a => a.rack?.fraction], ['tiefe_mm', a => a.rack?.depth],
  ['gewicht_kg', a => a.weightKg], ['preis_eur', a => a.price?.eur], ['preisquelle', a => a.price?.source],
  ['stecker_vorn', a => sideTxt(a.connector?.front)], ['stecker_hinten', a => sideTxt(a.connector?.rear)],
  ['varianten', a => a.variants?.length], ['ansicht', a => a.view ? [a.view.front && 'vorn', a.view.rear && 'hinten'].filter(Boolean).join('+') : ''], ['ungeprueft', a => a.status?.unchecked ? 1 : ''], ['platzhalter', a => a.status?.placeholder ? 1 : ''],
  ['bild', a => a.media?.image ? (a.media.image.url || a.media.image.file) : ''], ['modell3d', a => a.media?.model ? (a.media.model.url || a.media.model.file) : ''], ['ansicht3d', a => a.model3d], ['offene_felder', a => (a.open || []).length],
  ['bestand', a => a.inventory?.qty], ['rackmanufaktur', a => a.rackmanufaktur?.key], ['url', a => a.url],
];
const cell = v => {
  if (v === undefined || v === null) return '';
  const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
writeFileSync(join(OUT, 'articles.csv'), '﻿' + [cols.map(c => c[0]).join(';'), ...articles.map(a => cols.map(c => cell(c[1](a))).join(';'))].join('\n') + '\n');

// Rackmanufaktur-Formate (Schritt 2: Rackmanufaktur liest diese Dateien statt seiner eigenen data/*.json)
const rm = exportRM(articles, { taxonomy: db.taxonomy, mountSystems: db.mountSystems, kinds: db.kinds, connectorTypes: db.connectorTypes, connectorFaces: db.connectorFaces, models3d: db.models3d, terminations: db.terminations, ioFaces: db.ioFaces, sysboxxMeta: readJSON(join(DATA, 'meta', 'sysboxx.json')), views: db.views, rmDrawers: readJSON(join(DATA, 'meta', 'rackmanufaktur-drawers.json')) });
for (const [name, obj] of Object.entries(rm)) put(`rackmanufaktur/${name}.json`, obj);

// Vorlagen mit Stückliste
put('templates.json', { ...meta, templates: db.templates.map(({ data: t }) => ({ ...t, bom: Object.entries([...t.parts, ...(t.open || []).filter(o => o.article)].reduce((m, p) => (m[p.article] = (m[p.article] || 0) + 1, m), {})).map(([article, count]) => ({ article, count })) })) });

put('index.json', {
  ...meta,
  count: articles.length,
  endpoints: {
    articles: 'articles.json', article: 'articles/{id}.json', view: 'views/{id}.json', dxf: 'dxf/{id}.dxf', csv: 'articles.csv', categories: 'categories.json',
    kinds: 'kinds.json', mountSystems: 'mount-systems.json', ioTypes: 'io-types.json', connectorTypes: 'connector-types.json', connectorFaces: 'connector-faces.json', terminations: 'terminations.json', ioFaces: 'io-faces.json', templates: 'templates.json', schema: 'article.schema.json',
    rackmanufaktur: Object.fromEntries(Object.keys(rm).map(k => [k, `rackmanufaktur/${k}.json`])),
  },
});

console.log(`✓ API geschrieben nach public/api/v1/ (${articles.length} Artikel, Commit ${commit ?? 'unbekannt'})`);
