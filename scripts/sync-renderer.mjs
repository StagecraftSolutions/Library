#!/usr/bin/env node
// Übernimmt den Zeichencode der maßstäblichen Ansichten aus Rackmanufaktur, damit die Library
// Front- und Rückansichten genauso zeichnet wie der Konfigurator.
//
//   node scripts/sync-renderer.mjs [Pfad zu Rackmanufactur]
//
// Schreibt public/assets/rackview.js, public/assets/rackview.css, rack3d.js, case3d.js und parts3d.js (alle im Repository, nicht von Hand ändern).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { ROOT } from './lib/articles.mjs';

const RM = resolve(process.argv[2] || join(ROOT, '..', 'Rackmanufactur'));
const file = join(RM, 'public', 'index.html');
if (!existsSync(file)) { console.error(`Kein Rackmanufaktur-Checkout unter ${RM}`); process.exit(1); }
const html = readFileSync(file, 'utf8');
let commit = '';
try { commit = execSync('git rev-parse --short HEAD', { cwd: RM, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}

const between = (start, end) => {
  const i = html.indexOf(start);
  if (i < 0) throw new Error(`Marke nicht gefunden: ${start}`);
  const j = html.indexOf(end, i);
  if (j < 0) throw new Error(`Endmarke nicht gefunden: ${end}`);
  return html.slice(i, j).trimEnd();
};
const line = start => between(start, '\n');

// ---------- JavaScript ----------
const js = [
  line('const HE = 44.45'),
  line('const esc = s =>'),
  between('const MK_SHORT =', '// Gerätekörper mit Hersteller'),
  between('let RG = ', 'function exEls('),   // fotorealistische Darstellung (realGlyph und Verläufe)
  between('function exEls(', 'const isExact ='),
  between('function panelBase(', 'let PID'),
  // Steckverbinder: D-Einsätze (glyph/rearGlyph) und Stecker mit eigenem Ausschnitt (cpDraw)
  line('const D_FP ='),
  between('const dDrill = c =>', 'const dOK'),   // Bohrung für kleine Einbaustecker im D-Loch (von glyph/cpDraw benutzt)
  between('function glyph(t, cx, cy', '// Lochmittelpunkte eines Steckerfelds'),
  between('function cpDraw(', 'const cpTip'),
].join('\n\n');

const out = `// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur${commit ? ' (Commit ' + commit + ')' : ''} – nicht von Hand ändern.
// Zeichnet maßstäbliche Front- und Rückansichten (Koordinaten in mm) als SVG.
window.RackView = (() => {
${js}

// Ansicht als SVG-Text. view = { hw, w, h, f, r }, side = 'f' | 'r', units = Höheneinheiten (bei Rackgeräten)
function render(view, side, { units = 1, silver = false } = {}) {
  const L = view && view[side];
  if (!L || !L.length) return '';
  const cls = silver ? 'dev-silver' : 'dev-black', r2 = v => +v.toFixed(2);
  let w, h, body;
  if (view.w) {   // Gerät mit eigener Größe (halbe Breite, Blackmagic-Teilbreite, Kleingerät)
    w = view.w; h = view.h;
    body = \`<rect x="0" y="0" width="\${w}" height="\${h}" rx="1.2" class="\${cls}"/>\` + exEls(L, 0, 0, view.real);
  } else if (side === 'f') {   // Frontplatte 482,6 mm mit Rackohren
    w = W19; h = Math.max(.5, units) * HE;
    body = panelBase(0, 0, W19, h, cls) + exEls(L, 0, 0, view.real);
  } else {   // Gehäuse von hinten, Breite hw, mittig
    const hw = view.hw || W19, X = (W19 - hw) / 2;
    w = W19; h = Math.max(.5, units) * HE;
    body = \`<rect x="\${r2(X)}" y="0" width="\${hw}" height="\${r2(h)}" rx="1" class="\${cls}"/>\` + exEls(L, X, 0, view.real);
  }
  return \`<svg class="rv" xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 \${r2(w + 2)} \${r2(h + 2)}" role="img">\${body}</svg>\`;
}
// Steckverbinder einzeln: con = Eintrag aus rackmanufaktur/connectors.json, side 'f' (vorn) oder 'r' (hinten)
let CON = {};
function connector(key, con, side = 'f') {
  CON = { [key]: con, blank: con };
  const F = con.fit === 'fp' && con.fp ? con.fp : D_FP, w = F.w + 12, h = F.h + 12;
  const mount = con.mount || (side === 'f' ? 'f' : 'r');
  const body = \`<rect x="\${-w / 2}" y="\${-h / 2}" width="\${w}" height="\${h}" rx="1.5" class="pnl"/>\` + cpDraw({ k: key, mount }, 0, 0, side === 'r');
  return \`<svg class="rv" xmlns="http://www.w3.org/2000/svg" viewBox="\${-w / 2 - 1} \${-h / 2 - 1} \${w + 2} \${h + 2}" role="img">\${body}</svg>\`;
}
return { render, connector, HE, W19 };
})();
`;
writeFileSync(join(ROOT, 'public', 'assets', 'rackview.js'), out);

// ---------- 3D-Teile (Stecker, Regler, Griffe …) aus data/meta/models3d.json, gezeichnet mit three.js ----------
const js3d = [
  line('const HE = 44.45'),
  between('const FINISH = {', 'const rearCut'),
  line('const D_FP ='),
  between('const dDrill = c =>', 'const dOK'),
  line('const fpOf ='),
  between('function conParts(', '/* 3D-Teile aus den Ansichtselementen'),
  between('function w3Kit(', '/* Flächen mit 3D-Teilen'),
].join('\n\n');
const out3d = `// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur${commit ? ' (Commit ' + commit + ')' : ''} – nicht von Hand ändern.
// 3D-Körper der Anschlüsse und Bedienteile (Maße in mm, x rechts, y oben, z aus der Fläche heraus). Braucht three.js.
window.Rack3D = (() => {
const WIRE = { models3d: null }, W3 = {};
let CON = {};
${js3d}

return {
  EAR, FINISH,
  setModels: m => { WIRE.models3d = m; },
  part: (THREE, e) => w3Part(THREE, e),
  // Einbaustecker: con = Eintrag aus rackmanufaktur/connectors.json → Körper hinter der Blende, Modell der Vorderseite
  connector(THREE, key, con) { CON = { [key]: con }; return { ...conParts(key), known: !!con.b3d, fp: fpOf(key), front: w3ConModel(THREE, key, con.mount) }; },
};
})();
`;
writeFileSync(join(ROOT, 'public', 'assets', 'rack3d.js'), out3d);

// ---------- CSS ----------
const style = html.slice(0, html.indexOf('</style>'));
const CLS = /\.(pg-|ex|dev-|on-|earslot|pnl\b|port\b|(hole|screw|blankp|flange|face|facedk|pin|pinhole|tr1|tr1lt|pcblue|pcwhite|ocfib|rcaring|gold|cbody|cnum)(?![\w-]))/;
const rules = [];
for (const m of style.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim();
  if (sel.startsWith('@') || sel.startsWith(':root') || sel.includes('html') || sel.includes('[data-')) continue;
  const parts = sel.split(',').map(s => s.trim());
  if (!parts.every(p => CLS.test(p) && !/\s/.test(p.replace(/^\S+\s*/, '').trim() ? p : ''))) continue;
  rules.push(`${parts.map(p => '.rv ' + p.replace(/^svg\s+/, '')).join(', ')} { ${m[2].trim()} }`);
}
// benutzte CSS-Variablen aus dem ersten :root-Block (Standardthema) übernehmen
const root = style.match(/:root\s*\{([^}]*)\}/)?.[1] || '';
const vars = new Set([...rules.join('\n').matchAll(/var\((--[\w-]+)/g)].map(m => m[1]));
const defs = [...vars].map(v => {
  const m = root.match(new RegExp(`${v}\\s*:\\s*([^;]+);`));
  if (v === '--f-display') return `${v}: "Barlow Condensed", "Arial Narrow", sans-serif;`;
  if (v === '--f-mono') return `${v}: "IBM Plex Mono", ui-monospace, monospace;`;
  return m ? `${v}: ${m[1].trim()};` : null;
}).filter(Boolean);
const css = `/* Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur${commit ? ' (Commit ' + commit + ')' : ''} – nicht von Hand ändern. */
.rv { ${defs.join(' ')} display: block; width: 100%; height: auto; }
${rules.join('\n')}
`;
writeFileSync(join(ROOT, 'public', 'assets', 'rackview.css'), css);
// ---------- Cases in 3D: derselbe Block wie im Konfigurator ----------
const case3d = `// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur${commit ? ' (Commit ' + commit + ')' : ''} – nicht von Hand ändern.
// case3d(THREE, body, optionen) baut ein ProCase-Gehäuse; body = rackmanufaktur.extra.body des Artikels.
${between('/* ---------- CASE3D:', '/* ---------- /CASE3D')}
window.case3d = case3d;
`;
writeFileSync(join(ROOT, 'public', 'assets', 'case3d.js'), case3d);
// ---------- Blenden, Wannen, Schubladen, Inlays, Handsender und Taschensender in 3D ----------
const parts3d = `// Erzeugt von scripts/sync-renderer.mjs aus Rackmanufaktur${commit ? ' (Commit ' + commit + ')' : ''} – nicht von Hand ändern.
// Parts3D(THREE, PARTS) liefert die Zeichenfunktionen der Einbauteile; PARTS = api/v1/rackmanufaktur/parts.json.
window.Parts3D = (THREE, PARTS) => {
const W3 = { THREE }, devOf = () => null;   // Wannen werden hier ohne Geräte gezeigt
${[
  line('const HE = 44.45'),
  line('const partDrawer ='),
  between('const DRAWERS = Object', 'const slotCount'),
  line('const capOf ='),
  line('const drawerOf ='),
  line('const drawerTravel ='),
  line('const drawerFront ='),
  line('const drawerDepth ='),
  line('const SHELVES = PARTS'),
  line('const shelfOf ='),
  line('const shelfDepth ='),
  'const inlayOf = () => null;   // Inlays haben eigene Artikel',
  between('function w3PartKit(', '// Alle Blenden, Wannen und Schubladen des Racks'),
].join('\n')}
return { W19, HE, DRAWERS, INLAYS, HANDHELDS, BODYPACKS, CAPSULES, kit: () => w3PartKit(THREE, null), earHoles, cover: w3Cover, shelf: w3Shelf, shelfDepth, drawer: w3Drawer, drawerDepth, drawerTravel, inlay: w3Inlay, mic: w3Mic, pack: w3Pack };
};
`;
writeFileSync(join(ROOT, 'public', 'assets', 'parts3d.js'), parts3d);
console.log(`✓ parts3d.js (${(parts3d.length / 1024).toFixed(0)} kB)`);
console.log(`✓ case3d.js (${(case3d.length / 1024).toFixed(0)} kB)`);
console.log(`✓ rack3d.js (${(out3d.length / 1024).toFixed(0)} kB), rackview.js (${(out.length / 1024).toFixed(0)} kB) und rackview.css (${rules.length} Regeln, ${defs.length} Variablen) geschrieben`);
