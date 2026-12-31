#!/usr/bin/env node
// Zeichnet die Texturen der Lautsprecher (speakers.html) mit Chrome und schreibt sie nach data/textures/.
//   node scripts/textures/make.mjs [Pfad zu Chrome]      danach: node scripts/stage-models.mjs
// Die Bilder liegen im Repo, damit stage-models ohne Browser auskommt und überall dieselben Dateien schreibt.
import { execFileSync } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/articles.mjs';

const CHROME = [process.argv[2], '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!CHROME) { console.error('Chrome nicht gefunden, Pfad als Argument angeben'); process.exit(1); }
const html = execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--virtual-time-budget=20000', '--dump-dom', join(ROOT, 'scripts/textures/speakers.html')], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const json = html.match(/<pre id="out">(.*?)<\/pre>/s)?.[1]; if (!json) { console.error('Keine Texturen erhalten'); process.exit(1); }
const DIR = join(ROOT, 'data', 'textures'); mkdirSync(DIR, { recursive: true });
for (const [name, url] of Object.entries(JSON.parse(json))) { const b = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(DIR, name), b); console.log(name, Math.round(b.length / 1024), 'kB'); }
