#!/usr/bin/env node
// Library lokal mit GDTF-Share-Daten: liefert public/ aus, holt Geräteliste und .gdtf-Dateien mit dem eigenen Konto und
// reiht die Geräte als Library-Artikel in die lokale API ein (api/v1/articles.json, articles/gdtf-<rid>.json, media/gdtf-<rid>.glb).
//
//   node scripts/build.mjs && node scripts/gdtf-server.mjs      →  http://localhost:8754/?cat=licht/scheinwerfer
//
// Nur für den eigenen Rechner: lauscht ausschließlich auf 127.0.0.1. Zugangsdaten und Zwischenspeicher liegen außerhalb
// des Repositorys. Regeln und Hintergründe: docs/gdtf-share.md
import { createServer } from 'node:http';
import { appendFileSync, chmodSync, createReadStream, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { VERSION, brief, convert, image, lampFormat } from './lib/gdtf.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const PORT = Number(process.env.PORT) || 8754;
const SHARE = new URL(process.env.GDTF_SHARE_URL || 'https://gdtf-share.com/apis/public/');   // andere Adresse nur für Tests
if (SHARE.protocol !== 'https:' && SHARE.hostname !== '127.0.0.1') throw new Error('GDTF_SHARE_URL muss https sein');
const CONF = join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'stagecraft');
const CACHE = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'stagecraft', 'gdtf-share');
const LOGIN = join(CONF, 'gdtf-share.json'), LIST = join(CACHE, 'list.json');
const DERIVED = join(CACHE, 'library'), INDEX = join(DERIVED, 'index.jsonl');   // umgerechnete Artikel, ohne die GDTF-Dateien
const PAUSE = Number(process.env.GDTF_PAUSE ?? 500);   // ms zwischen zwei Downloads beim Einlesen aller Geräte
const HOUR = 3600e3, REFRESH = 2 * HOUR, MAX_AGE = 24 * HOUR;   // Vorgabe GDTF-Share: alle 2 h erneuern, nie älter als 24 h
const MAX_FILE = 200e6;

class Fail extends Error { constructor(status, code, msg) { super(msg); this.status = status; this.code = code; } }

const age = f => { try { return Date.now() - statSync(f).mtimeMs; } catch { return Infinity; } };
const savePrivate = (file, data) => {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  writeFileSync(tmp, data, { mode: 0o600 }); chmodSync(tmp, 0o600); renameSync(tmp, file);
};
const readLogin = () => { try { const c = JSON.parse(readFileSync(LOGIN, 'utf8')); return c.user && c.password ? c : null; } catch { return null; } };
const purge = () => { try { for (const f of readdirSync(CACHE)) if (f !== 'library' && age(join(CACHE, f)) > MAX_AGE) rmSync(join(CACHE, f), { force: true }); } catch { /* noch kein Zwischenspeicher */ } };

// ---------- GDTF-Share ----------
let cookie = '', rejected = false;
// redirect: 'error' – Zugangsdaten und Sitzung gehen nie an eine andere Adresse
const share = async (path, init = {}) => {
  try { return await fetch(new URL(path, SHARE), { redirect: 'error', signal: AbortSignal.timeout(120e3), ...init }); }
  catch { throw new Fail(502, 'offline', 'GDTF-Share ist gerade nicht erreichbar.'); }
};
async function login(c) {
  const r = await share('login.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: c.user, password: c.password }) });
  const j = await r.json().catch(() => null);
  if (r.status === 401 || r.status === 400 || j?.result === false) throw new Fail(401, 'login', 'GDTF-Share hat Benutzername oder Passwort abgelehnt.');
  const set = r.headers.getSetCookie().map(x => x.split(';')[0]).join('; ');
  if (!r.ok || !j?.result || !set) throw new Fail(502, 'share', `Anmeldung bei GDTF-Share fehlgeschlagen (HTTP ${r.status}).`);
  cookie = set;
}
async function get(path) {
  const c = readLogin();
  if (!c) throw new Fail(401, 'login', 'Noch kein GDTF-Share-Konto eingetragen.');
  // Ein abgelehntes Passwort nicht immer wieder schicken, sonst sperrt GDTF-Share womöglich das Konto
  if (rejected) throw new Fail(401, 'login', 'GDTF-Share hat die gespeicherten Zugangsdaten abgelehnt. Bitte neu eintragen.');
  const relogin = async () => { try { await login(c); } catch (e) { if (e.code === 'login') rejected = true; throw e; } };
  if (!cookie) await relogin();
  let r = await share(path, { headers: { Cookie: cookie } });
  if (r.status === 401) { await relogin(); r = await share(path, { headers: { Cookie: cookie } }); }
  if (r.status === 404) throw new Fail(404, 'missing', 'Diese Datei gibt es bei GDTF-Share nicht mehr.');
  if (!r.ok) throw new Fail(502, 'share', `GDTF-Share antwortet mit HTTP ${r.status}.`);
  return r;
}
// Gleiche Anfragen gleichzeitig nur einmal stellen
const running = new Map();
const once = (key, fn) => { if (!running.has(key)) running.set(key, fn().finally(() => running.delete(key))); return running.get(key); };

const getList = force => once('list', async () => {
  if (age(LIST) > (force ? 60e3 : REFRESH)) {
    try {
      const j = await (await get('getList.php')).json().catch(() => null);
      if (!j?.result || !Array.isArray(j.list)) throw new Fail(502, 'share', 'GDTF-Share hat keine Geräteliste geliefert.');
      savePrivate(LIST, JSON.stringify(j.list)); tidy();
    } catch (e) { if (e.code === 'login' || age(LIST) > MAX_AGE) throw e; }   // kurzer Ausfall: letzter Stand, höchstens 24 h alt
  }
  return { fetchedAt: statSync(LIST).mtime.toISOString(), count: devices().l.length };
});
const getFile = rid => once('f' + rid, async () => {
  const file = join(CACHE, `${rid}.gdtf`);
  if (age(file) <= MAX_AGE) return file;
  savePrivate(file, await download(rid));
  return file;
});
async function download(rid) {
  const r = await get(`downloadFile.php?rid=${rid}`);
  if (Number(r.headers.get('content-length')) > MAX_FILE) throw new Fail(502, 'share', 'Die Datei ist zu groß.');
  const buf = Buffer.from(await r.arrayBuffer().catch(() => { throw new Fail(502, 'offline', 'Der Download ist abgebrochen.'); }));
  if (buf.length < 22 || buf.readUInt16BE(0) !== 0x504B) throw new Fail(502, 'share', 'GDTF-Share hat keine gültige GDTF-Datei geliefert.');
  return buf;
}

// ---------- Geräte als Library-Artikel ----------
const API = join(ROOT, 'api', 'v1'), CAT = 'licht/scheinwerfer';
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
const parsed = new Map();
const readCached = file => {   // geparste Datei behalten, solange sie sich nicht ändert
  const t = statSync(file).mtimeMs, c = parsed.get(file); if (c?.t === t) return c.v;
  const v = JSON.parse(readFileSync(file, 'utf8')); parsed.set(file, { t, v }); return v;
};
let index = null, rev = 0;   // rid → { v, m, a: Kurzfassung } oder { v, m, err }
const loadIndex = () => {
  if (index) return index;
  index = new Map(); let text = ''; try { text = readFileSync(INDEX, 'utf8'); } catch { /* noch nichts eingelesen */ }
  for (const l of text.split('\n')) if (l) try { const { rid, ...e } = JSON.parse(l); index.set(rid, e); } catch { /* abgebrochene Zeile */ }
  return index;
};
const note = (rid, e) => { loadIndex().set(rid, e); rev++; mkdirSync(DERIVED, { recursive: true, mode: 0o700 }); appendFileSync(INDEX, JSON.stringify({ rid, ...e }) + '\n', { mode: 0o600 }); };
// Je Gerät (uuid) nur die neueste Revision, Dateien vom Hersteller zuerst. Ohne Liste, die höchstens 24 h alt ist, gilt nichts
let devs = { t: 0, l: [], by: new Map() };
function devices() {
  if (age(LIST) > MAX_AGE) return { t: 0, l: [], by: new Map() };
  const t = statSync(LIST).mtimeMs; if (devs.t === t) return devs;
  const latest = new Map(), names = new Map(readCached(join(API, 'articles.json')).articles.filter(a => a.manufacturer).map(a => [norm(a.manufacturer), a.manufacturer]));
  for (const f of JSON.parse(readFileSync(LIST, 'utf8'))) { if (!Number.isInteger(+f.rid)) continue; const k = f.uuid || f.rid, o = latest.get(k); if (!o || f.lastModified > o.lastModified) latest.set(k, f); }
  const l = [...latest.values()].map(f => {
    const mk = norm(f.manufacturer); if (!names.has(mk)) names.set(mk, String(f.manufacturer || '').trim());   // Schreibweise wie in der Library
    return { ...f, rid: +f.rid, manufacturer: names.get(mk) };
  }).sort((a, b) => (b.uploader === 'Manuf.') - (a.uploader === 'Manuf.'));
  return devs = { t, l, by: new Map(l.map(f => [f.rid, f])) };
}
const current = f => { const e = loadIndex().get(f.rid); return e?.v === VERSION && e.m === f.lastModified ? e : null; };
const origin = f => ({ rid: f.rid, uploader: f.uploader === 'Manuf.' ? 'Manuf.' : 'User', creator: String(f.creator || ''), revision: String(f.revision || ''), lastModified: f.lastModified, version: String(f.version || ''), rating: +f.rating || 0 });
const names = () => readCached(join(API, 'categories.json')).categories.find(c => c.path === CAT)?.names ?? [];
const idOf = f => `gdtf-${f.rid}`;
function stub(f, err) {   // noch nicht eingelesen: nur, was die Liste nennt
  const n = (f.modes || []).map(m => +m.dmxfootprint).filter(Boolean), lo = Math.min(...n), hi = Math.max(...n);
  return { id: idOf(f), name: String(f.fixture || 'ohne Namen'), manufacturer: f.manufacturer, category: CAT, kind: 'light', specs: n.length ? { dmxChannels: lo === hi ? String(lo) : `${lo}–${hi}` } : {}, categoryNames: names(), gdtf: { ...origin(f), ...(err ? { error: err } : { pending: true }) } };
}
function digest(f, buf, mesh) {
  const { article, temperature, glb } = convert(buf, { id: idOf(f), name: String(f.fixture || ''), manufacturer: f.manufacturer, mesh });
  return { full: { ...article, categoryNames: names(), gdtf: { ...origin(f), ...(temperature && { temperature }) } }, glb };
}
// Umrechnen und ablegen; eine unlesbare Datei wird vermerkt und nicht bei jedem Durchgang neu geholt
function store(f, buf, mesh) {
  try {
    const { full, glb } = digest(f, buf, mesh);
    savePrivate(join(DERIVED, `${f.rid}.json.gz`), gzipSync(JSON.stringify(full)));
    if (!current(f)?.a) note(f.rid, { v: VERSION, m: f.lastModified, a: brief(full) });
    return { full, glb };
  } catch (e) {
    if (e.code?.startsWith?.('E') && e.syscall) throw e;   // Platte voll o. Ä.: kein Fehler der Datei
    const err = String(e.message).slice(0, 200); if (!current(f)) note(f.rid, { v: VERSION, m: f.lastModified, err });
    throw new Fail(422, 'file', `Die GDTF-Datei konnte nicht gelesen werden: ${err}`);
  }
}
const need = rid => { const f = devices().by.get(+rid); if (!f) throw new Fail(404, 'missing', 'Dieses Gerät steht nicht in der aktuellen Liste von GDTF-Share.'); return f; };
const getArticle = rid => once('a' + rid, async () => {
  const f = need(rid);
  if (current(f)?.a) try { return JSON.parse(gunzipSync(readFileSync(join(DERIVED, `${f.rid}.json.gz`)))); } catch { /* fehlt: neu umrechnen */ }
  const { full, glb } = store(f, readFileSync(await getFile(f.rid)), true);
  if (glb) savePrivate(join(CACHE, `${f.rid}.glb`), glb);
  return full;
});
const getGLB = rid => once('g' + rid, async () => {
  const f = need(rid), file = join(CACHE, `${f.rid}.glb`); if (age(file) <= MAX_AGE) return file;
  const { glb } = store(f, readFileSync(await getFile(f.rid)), true); if (!glb) throw new Fail(404, 'missing', 'Diese Datei enthält kein 3D-Modell.');
  savePrivate(file, glb); return file;
});
// Mit Version 1 eingelesene Artikel ohne neuen Download auf das gemeinsame Lampenformat bringen. Lampen mit mehreren
// Lichtaustritten oder ohne Tilt brauchen Angaben aus der Datei und werden beim nächsten Einlesen neu geholt
let upgraded = null;
const upgrade = () => upgraded ??= (async () => {
  let n = 0;
  for (const [rid, e] of [...loadIndex()]) {
    if (e.v !== 1) continue;
    const file = join(DERIVED, `${rid}.json.gz`);
    if (e.err) { note(rid, { ...e, v: VERSION }); continue; }
    try {
      const a = JSON.parse(gunzipSync(readFileSync(file)));
      if (a.optics && !(a.optics.beams?.length === 1 && a.motion?.some(j => j.id === 'tilt'))) continue;
      const { article } = lampFormat(a); savePrivate(file, gzipSync(JSON.stringify(article))); note(rid, { v: VERSION, m: e.m, a: brief(article) });
      rmSync(join(CACHE, `${rid}.glb`), { force: true });
    } catch { /* fehlt oder unlesbar: wird neu geholt */ }
    if (++n % 20 === 0) await new Promise(r => setImmediate(r));
  }
})().catch(e => console.error('Umstellen:', e.code || e.name));
// Alle Geräte nacheinander einlesen. Läuft nur, wenn die Person es startet, und macht nach einem Abbruch dort weiter
const sync = { running: false, error: '' };
const progress = () => { const { l } = devices(); let done = 0, failed = 0; for (const f of l) { const e = current(f); if (e) e.err ? failed++ : done++; } return { ...sync, total: l.length, done, failed, open: l.length - done - failed }; };
async function readAll() {
  if (sync.running) return; sync.running = true; sync.error = ''; let bad = 0;
  try {
    await upgrade(); await getList(); const { l } = devices();
    for (const f of l) {
      if (!sync.running) break;
      if (current(f)) continue;
      try {
        await getList(); if (!devices().by.has(f.rid)) continue;   // Liste bleibt aktuell, auch wenn das Einlesen Stunden dauert
        const cached = join(CACHE, `${f.rid}.gdtf`), buf = age(cached) <= MAX_AGE ? readFileSync(cached) : await download(f.rid);
        if (!sync.running) break;   // während des Downloads angehalten oder Konto entfernt
        store(f, buf, false); bad = 0;
      } catch (e) {
        if (e.code === 'missing') note(f.rid, { v: VERSION, m: f.lastModified, err: 'nicht mehr bei GDTF-Share' });
        else if (e.code !== 'file') { if (e.code === 'login' || !(e instanceof Fail) || ++bad >= 3) throw e; await new Promise(r => setTimeout(r, PAUSE * 20)); }
      }
      await new Promise(r => setTimeout(r, PAUSE));
    }
  } catch (e) { sync.error = e instanceof Fail ? e.message : 'Unerwarteter Fehler beim Einlesen.'; if (!(e instanceof Fail)) console.error('Einlesen:', e.code || e.name); }
  finally { sync.running = false; }
}
// Entfallene Geräte aus der Ablage nehmen, sobald eine neue Liste da ist
function tidy() {
  const { by } = devices(); if (!by.size) return;
  const keep = [...loadIndex()].filter(([rid]) => by.has(rid)); if (keep.length === index.size) return;
  for (const rid of index.keys()) if (!by.has(rid)) rmSync(join(DERIVED, `${rid}.json.gz`), { force: true });
  index = new Map(keep); rev++; savePrivate(INDEX, keep.map(([rid, e]) => JSON.stringify({ rid, ...e }) + '\n').join(''));
}
// Library-API mit den Geräten darin
let merged = { key: '' };
function library(path) {
  const { t, l } = devices(); if (!l.length) return null;
  if (path === 'articles.json') {
    const key = [statSync(join(API, path)).mtimeMs, t, rev].join(); if (merged.key === key) return merged.text;
    const b = readCached(join(API, path)), add = l.map(f => { const e = current(f); return e?.a ? { ...e.a, gdtf: { ...e.a.gdtf, ...origin(f) } } : stub(f, e?.err); });
    merged = { key, text: JSON.stringify({ ...b, count: b.count + add.length, articles: b.articles.concat(add) }) }; return merged.text;
  }
  const plus = (c, on) => on ? { ...c, count: (c.count || 0) + l.length } : c, b = readCached(join(API, path));
  if (path === 'kinds.json') return JSON.stringify({ ...b, kinds: { ...b.kinds, light: plus(b.kinds.light, true) } });
  const top = CAT.split('/')[0], cat = c => ({ ...plus(c, c.path === CAT || c.path === top), ...(c.children && { children: c.children.map(cat) }) });
  return JSON.stringify({ ...b, taxonomy: b.taxonomy.map(cat), categories: b.categories.map(cat) });
}

// ---------- HTTP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.csv': 'text/csv; charset=utf-8' };
const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
async function body(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 4096) throw new Fail(413, 'input', 'Eingabe zu lang.'); }
  try { return JSON.parse(s); } catch { throw new Fail(400, 'input', 'Eingabe nicht lesbar.'); }
}
async function api(req, res, url) {
  // Fremde Webseiten im selben Browser dürfen den Dienst nicht benutzen
  const o = req.headers.origin, site = req.headers['sec-fetch-site'];
  if ((o && !HOSTS.has(o.replace(/^http:\/\//, ''))) || (site && site !== 'same-origin' && site !== 'none')) throw new Fail(403, 'origin', 'Nur von der Library-Seite aus erlaubt.');
  const path = url.pathname.slice('/gdtf/'.length);
  if (req.method === 'POST') {
    if (!req.headers['content-type']?.startsWith('application/json')) throw new Fail(415, 'input', 'JSON erwartet.');
    if (path === 'login') {
      const b = await body(req), c = { user: String(b?.user ?? '').trim(), password: String(b?.password ?? '') };
      if (!c.user || !c.password) throw new Fail(400, 'input', 'Bitte Benutzername und Passwort eintragen.');
      await login(c);
      savePrivate(LOGIN, JSON.stringify(c)); rejected = false;
      return json(res, 200, { account: true });
    }
    if (path === 'sync') { if ((await body(req))?.run) readAll(); else sync.running = false; return json(res, 200, progress()); }
    if (path === 'logout') {
      sync.running = false; index = null; rev++;
      rmSync(LOGIN, { force: true }); rmSync(CACHE, { recursive: true, force: true }); cookie = ''; rejected = false;
      return json(res, 200, { account: false });
    }
  } else if (req.method === 'GET') {
    if (path === 'status') return json(res, 200, { service: 'gdtf-share', account: !!readLogin() && !rejected, fetchedAt: age(LIST) <= MAX_AGE ? statSync(LIST).mtime.toISOString() : null, stale: age(LIST) > REFRESH, sync: progress() });
    if (path === 'list') return json(res, 200, await getList(url.searchParams.has('refresh')));
    const m = path.match(/^file\/(\d{1,12})\.gdtf$/);
    if (m) {
      const f = await getFile(m[1]);
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': statSync(f).size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return createReadStream(f).on('error', () => res.destroy()).pipe(res);
    }
  }
  throw new Fail(404, 'missing', 'Nicht gefunden.');
}
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
// Lokale API: Library-Daten und GDTF-Geräte. Lesen dürfen auch andere Programme auf diesem Rechner, z. B. Vision mit ?library=
async function libraryAPI(req, res, url) {
  const o = req.headers.origin, site = req.headers['sec-fetch-site'];
  let path; try { path = decodeURIComponent(url.pathname.slice('/api/v1/'.length)); } catch { throw new Fail(400, 'input', 'Adresse nicht lesbar.'); }
  if (o && LOCAL.test(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  else if (o || (site === 'cross-site')) { if (/gdtf-/.test(path) || ['articles.json', 'categories.json', 'kinds.json'].includes(path)) throw new Fail(403, 'origin', 'Nur von diesem Rechner aus erlaubt.'); }
  if (req.method !== 'GET') return file(req, res, url);
  const text = ['articles.json', 'categories.json', 'kinds.json'].includes(path) ? library(path) : null;
  const send = (type, data) => { res.writeHead(200, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(data), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(data); };
  if (text) return send(TYPES['.json'], text);
  let m = path.match(/^articles\/gdtf-(\d{1,12})\.json$/); if (m) return send(TYPES['.json'], JSON.stringify({ version: 1, article: await getArticle(m[1]) }));
  m = path.match(/^media\/gdtf-(\d{1,12})\.glb$/); if (m) return send('model/gltf-binary', readFileSync(await getGLB(m[1])));
  m = path.match(/^media\/gdtf-(\d{1,12})\/([^/\\]{1,200})\.png$/);
  if (m) { need(m[1]); let b = null; try { b = image(readFileSync(await getFile(+m[1])), m[2]); } catch (e) { if (e instanceof Fail) throw e; } if (!b) throw new Fail(404, 'missing', 'Dieses Bild gibt es in der Datei nicht.'); return send('image/png', b); }
  return file(req, res, url);
}
function file(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new Fail(405, 'input', 'Nicht erlaubt.');
  let f; try { f = resolve(ROOT, '.' + decodeURIComponent(url.pathname)); } catch { throw new Fail(400, 'input', 'Adresse nicht lesbar.'); }
  if (f === ROOT) f = join(ROOT, 'index.html');
  let st; try { st = f.startsWith(ROOT + sep) && statSync(f); } catch { /* unten */ }
  if (!st || !st.isFile()) throw new Fail(404, 'missing', 'Nicht gefunden.');
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(f).on('error', () => res.destroy()).pipe(res);
}

purge(); setInterval(purge, HOUR).unref(); upgrade();
createServer(async (req, res) => {
  try {
    if (!HOSTS.has(req.headers.host)) throw new Fail(403, 'origin', 'Nur über localhost erreichbar.');
    const url = new URL(req.url, `http://localhost:${PORT}`);
    await (url.pathname.startsWith('/gdtf/') ? api(req, res, url) : url.pathname.startsWith('/api/v1/') ? libraryAPI(req, res, url) : file(req, res, url));
  } catch (e) {
    // Bewusst ohne Anfrageinhalt: Zugangsdaten gehören in kein Protokoll
    if (!(e instanceof Fail)) console.error('Unerwarteter Fehler:', e.code || e.name);
    if (res.headersSent) res.destroy(); else json(res, e.status || 500, { error: e instanceof Fail ? e.message : 'Unerwarteter Fehler im lokalen Dienst.', code: e instanceof Fail ? e.code : 'internal' });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Library mit GDTF-Share: http://localhost:${PORT}/?cat=licht/scheinwerfer`));
