// Zeichnet die Blätter und Nadeln der Bäume als PNG mit durchsichtigem Grund: node scripts/textures/laub.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { random } from '../lib/pen.mjs';

const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t, d) => { const n = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]); };
function png(file, w, h, px) { const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8); const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(px.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); writeFileSync(new URL(`../../data/textures/${file}`, import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])); }
/** Farbe am Rand der Blätter weiterziehen wäre nötig, wenn der Grund schwarz bliebe: er bekommt das mittlere Grün */
function sheet(w, h, base) { const px = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) px.set([...base, 0], i * 4); return px; }
function blade(px, w, h, x, y, a, l, b, tone) {   // Blatt: spitzes Oval mit Mittelrippe
  const c = Math.cos(a), s = Math.sin(a), R = Math.ceil(l); for (let j = Math.max(0, Math.floor(y - R)); j < Math.min(h, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i < Math.min(w, x + R); i++) {
    const u = ((i - x) * c + (j - y) * s) / l, v = ((j - y) * c - (i - x) * s) / b; if (u < 0 || u > 1) continue; const edge = Math.sin(Math.PI * u ** .8) ** .8; if (Math.abs(v) > edge) continue;
    const k = tone * (Math.abs(v) < .07 ? 1.25 : .86 + .22 * (v > 0 ? 1 : 0) + .1 * u); px.set([Math.min(255, 105 * k), Math.min(255, 138 * k), Math.min(255, 62 * k), 255], (j * w + i) * 4);
  }
}
{ const n = 256, px = sheet(n, n, [84, 112, 50]), r = random(11), twigs = [];
  for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * Math.PI + r() * .5; twigs.push(a); }
  for (const a of twigs) for (let t = .12; t < 1; t += .13) for (const s of [-1, 1]) { const R = t * (88 + r() * 14), x = n / 2 + Math.cos(a + .25 * t) * R, y = n / 2 + Math.sin(a + .25 * t) * R; blade(px, n, n, x, y, a + s * (.6 + r() * .6), 22 + r() * 11, 7.5 + r() * 3, .68 + r() * .6); }
  png('laub.png', n, n, px); }
{ const w = 256, h = 128, px = sheet(w, h, [44, 66, 40]), r = random(5);
  const line = (x0, y0, x1, y1, t, c) => { const l = Math.hypot(x1 - x0, y1 - y0); for (let k = 0; k <= l * 2; k++) { const x = x0 + (x1 - x0) * k / l / 2, y = y0 + (y1 - y0) * k / l / 2; for (let j = -t; j <= t; j++) for (let i = -t; i <= t; i++) { const X = Math.round(x + i), Y = Math.round(y + j); if (X >= 0 && Y >= 0 && X < w && Y < h) px.set([...c, 255], (Y * w + X) * 4); } } };
  const twig = (x, y, a, l, t) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; for (let k = 0; k < l; k += 2.2) for (const s of [-1, 1]) { const q = k / l, g = .7 + r() * .6, m = 11 * (1 - q * .5); line(x + Math.cos(a) * k, y + Math.sin(a) * k, x + Math.cos(a) * k + Math.cos(a + s * .85) * m, y + Math.sin(a) * k + Math.sin(a + s * .85) * m, 1, [60 * g, 96 * g, 56 * g]); } line(x, y, X, Y, t, [74, 52, 36]); };
  twig(0, h / 2, 0, w - 12, 1); for (let k = 16; k < w - 30; k += 21) for (const s of [-1, 1]) twig(k, h / 2, s * .8, (1 - k / w) * 62 + 12, 0);
  png('nadeln.png', w, h, px); }
