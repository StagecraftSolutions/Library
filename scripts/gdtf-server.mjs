#!/usr/bin/env node
// Library lokal mit GDTF-Share-Daten: liefert public/ aus und holt Geräteliste und .gdtf-Dateien mit dem eigenen Konto.
//
//   node scripts/build.mjs && node scripts/gdtf-server.mjs      →  http://localhost:8754/?cat=licht/scheinwerfer
//
// Nur für den eigenen Rechner: lauscht ausschließlich auf 127.0.0.1. Zugangsdaten und Zwischenspeicher liegen außerhalb
// des Repositorys. Regeln und Hintergründe: docs/gdtf-share.md
import { createServer } from 'node:http';
import { chmodSync, createReadStream, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const PORT = Number(process.env.PORT) || 8754;
const SHARE = new URL(process.env.GDTF_SHARE_URL || 'https://gdtf-share.com/apis/public/');   // andere Adresse nur für Tests
if (SHARE.protocol !== 'https:' && SHARE.hostname !== '127.0.0.1') throw new Error('GDTF_SHARE_URL muss https sein');
const CONF = join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'stagecraft');
const CACHE = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'stagecraft', 'gdtf-share');
const LOGIN = join(CONF, 'gdtf-share.json'), LIST = join(CACHE, 'list.json');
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
const purge = () => { try { for (const f of readdirSync(CACHE)) if (age(join(CACHE, f)) > MAX_AGE) rmSync(join(CACHE, f), { force: true }); } catch { /* noch kein Zwischenspeicher */ } };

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
      savePrivate(LIST, JSON.stringify(j.list));
    } catch (e) { if (e.code === 'login' || age(LIST) > MAX_AGE) throw e; }   // kurzer Ausfall: letzter Stand, höchstens 24 h alt
  }
  return { fetchedAt: statSync(LIST).mtime.toISOString(), list: JSON.parse(readFileSync(LIST, 'utf8')) };
});
const getFile = rid => once('f' + rid, async () => {
  const file = join(CACHE, `${rid}.gdtf`);
  if (age(file) <= MAX_AGE) return file;
  const r = await get(`downloadFile.php?rid=${rid}`);
  if (Number(r.headers.get('content-length')) > MAX_FILE) throw new Fail(502, 'share', 'Die Datei ist zu groß.');
  const buf = Buffer.from(await r.arrayBuffer().catch(() => { throw new Fail(502, 'offline', 'Der Download ist abgebrochen.'); }));
  if (buf.readUInt16BE(0) !== 0x504B) throw new Fail(502, 'share', 'GDTF-Share hat keine gültige GDTF-Datei geliefert.');
  savePrivate(file, buf);
  return file;
});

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
    if (path === 'logout') {
      rmSync(LOGIN, { force: true }); rmSync(CACHE, { recursive: true, force: true }); cookie = ''; rejected = false;
      return json(res, 200, { account: false });
    }
  } else if (req.method === 'GET') {
    if (path === 'status') return json(res, 200, { service: 'gdtf-share', account: !!readLogin() && !rejected });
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

purge(); setInterval(purge, HOUR).unref();
createServer(async (req, res) => {
  try {
    if (!HOSTS.has(req.headers.host)) throw new Fail(403, 'origin', 'Nur über localhost erreichbar.');
    const url = new URL(req.url, `http://localhost:${PORT}`);
    await (url.pathname.startsWith('/gdtf/') ? api(req, res, url) : file(req, res, url));
  } catch (e) {
    // Bewusst ohne Anfrageinhalt: Zugangsdaten gehören in kein Protokoll
    if (!(e instanceof Fail)) console.error('Unerwarteter Fehler:', e.code || e.name);
    if (res.headersSent) res.destroy(); else json(res, e.status || 500, { error: e instanceof Fail ? e.message : 'Unerwarteter Fehler im lokalen Dienst.', code: e instanceof Fail ? e.code : 'internal' });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Library mit GDTF-Share: http://localhost:${PORT}/?cat=licht/scheinwerfer`));
