// Farbtafel für dichtes Publikum: je Farbe ein Feld von 8 × 8 Pixeln, damit 100 Personen mit einem einzigen Material auskommen.
// Aufruf: node scripts/textures/publikum.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { SWATCH } from '../lib/people.mjs';
import { MATERIALS } from '../lib/speakers.mjs';

const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t, d) => { const n = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]); };
const srgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)), w = SWATCH.length * 8, h = 8;
const row = Buffer.from([0, ...SWATCH.flatMap(m => Array.from({ length: 8 }, () => MATERIALS[m].color.map(srgb)).flat())]), head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
writeFileSync(new URL('../../data/textures/publikum.png', import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(Array(h).fill(row)), { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
