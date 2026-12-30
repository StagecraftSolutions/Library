#!/usr/bin/env node
// Einheitliches Aussehen von StageCraft, Stagecraft Library, Rack Manufaktur und Vision (StageCraft: docs/06-frontend-design.md).
// Uniform look of the Stagecraft apps. Maintained in StageCraft, copied by "sync" – do not edit in the other repositories.
//
//   node scripts/look.mjs                         prüfen / check
//   node scripts/look.mjs baseline                Bestand neu festhalten / record accepted deviations (look.json)
//   node scripts/look.mjs sync ../Library …       nur StageCraft: Farben und dieses Skript in andere Projekte übernehmen
//
// Geprüft werden eigene Farben, Schriften, Schriftgrößen und Ecken. Was es schon gab, steht mit Anzahl in look.json und
// darf nur weniger werden. Begründete Ausnahme: Kommentar „look-ok: Grund“ in derselben Zeile.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [cmd = "check", ...args] = process.argv.slice(2);
const START = "/* LOOK:START";
const END = "/* LOOK:END */";
const BLOCK = /\/\* LOOK:START[\s\S]*?LOOK:END \*\//;
const sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);
const readConfig = (root) => JSON.parse(readFileSync(join(root, "look.json"), "utf8"));

/** Alle Dateien unter `path` mit einer der Endungen */
function files(root, path, ext) {
  const full = join(root, path);
  if (statSync(full).isFile()) return [path];
  return readdirSync(full, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => (e.isDirectory() ? files(root, join(path, e.name), ext) : ext.some((x) => e.name.endsWith(x)) ? [join(path, e.name)] : []));
}

/** Tokens aus tokens.css als Block für Projekte ohne Build-Schritt; Vorsilbe --sc-, damit eigene Namen frei bleiben */
function tokenBlock(css) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  if (rules.map((r) => r[0]).join() !== ":root,.dark") throw new Error("tokens.css: genau zwei Blöcke erwartet, :root und .dark");
  const names = [...rules[0][1].matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
  const list = (body, indent) =>
    [...body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)]
      .map((m) => `${indent}--sc-${m[1]}: ${m[2].replace(/var\(--/g, "var(--sc-").trim()};`)
      .join("\n");
  for (const m of rules[1][1].matchAll(/(--[\w-]+)\s*:/g)) if (!names.includes(m[1])) throw new Error(`tokens.css: ${m[1]} fehlt im hellen Block`);
  const [light, dark] = [rules[0][1], rules[1][1]];
  const body = `:root {\n${list(light, "  ")}\n}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${list(dark, "    ")}\n  }\n}\n:root[data-theme="dark"] {\n${list(dark, "  ")}\n}\n`;
  return `${START} ${sha(body)} – generated from StageCraft apps/web/src/tokens.css by scripts/look.mjs, do not edit */\n${body}${END}`;
}

const COLOR = "#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])|(?:rgba?|hsla?|oklch|oklab)\\(\\s*[\\d.][^)]*\\)";
const RULES = {
  // Oberfläche mit Tailwind-Klassen (StageCraft)
  tailwind: [
    [new RegExp(`(?<![&\\w/])(?:${COLOR})`, "g"), "eigene Farbe"],
    [/\b(?:bg|text|border|fill|stroke|ring|outline|from|via|to|divide|decoration|accent|shadow)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/g, "Farbe außerhalb der Tokens"],
    [/\btext-\[[\d.]+(?:px|rem|em)\]/g, "eigene Schriftgröße"],
    [/\brounded(?:-[trbl]{1,2})?-(?:xs|sm|md|xl|[234]xl|\[[^\]]+\])/g, "eigene Ecken"],
  ],
  // Oberfläche mit eigenem CSS (Library, Rack Manufaktur, Vision)
  css: [
    [new RegExp(COLOR, "g"), "own colour"],
    [/font-family:\s*["'][^;}]+|--[\w-]+:\s*"(?:[A-Z][\w ]+)"[^;}]*/g, "own font"],
    // Größen und Ecken: vorhandene Werte dürfen beliebig oft vorkommen, nur neue Werte fallen auf
    [/\bfont-size:\s*[^;}]+/g, "new font size", true],
    [/\bborder-radius:\s*[^;}]+/g, "new corner radius", true],
  ],
};

/** Nur CSS einer Seite (<style>) ohne den übernommenen Block; Zeilennummern bleiben erhalten */
function cssOnly(file, text) {
  const blank = (s) => s.replace(/[^\n]/g, " ");
  let t = text.replace(BLOCK, blank);
  if (file.endsWith(".html")) {
    let out = "";
    let at = 0;
    for (const m of t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
      const from = m.index + m[0].indexOf(">") + 1;
      out += blank(t.slice(at, from)) + m[1];
      at = from + m[1].length;
    }
    t = out;
  }
  return t;
}

function scan(root, cfg) {
  const found = {};
  for (const file of cfg.scan.flatMap((p) => files(root, p, cfg.ext ?? [".css", ".html"]))) {
    if ((cfg.skip ?? []).includes(file)) continue;
    let text = readFileSync(join(root, file), "utf8");
    if (cfg.kind === "css") text = cssOnly(file, text);
    // Kommentare zählen nicht, „look-ok“ nimmt die ganze Zeile aus
    const blank = (s) => s.replace(/[^\n]/g, " ");
    text = text.replace(/^.*look-ok:.*$/gm, blank).replace(/\/\*[\s\S]*?\*\//g, blank);
    // eigene Farbvariablen eines Projekts, z. B. Material in Zeichnungen (--hw-*)
    for (const prefix of cfg.own ?? []) text = text.replace(new RegExp(`${prefix}[\\w-]+\\s*:[^;}]*`, "g"), blank);
    if (cfg.kind === "tailwind") text = text.replace(/(^|\s)\/\/.*$/gm, blank);
    text.split("\n").forEach((line, i) => {
      for (const [re, what, reuse] of RULES[cfg.kind])
        for (const m of line.matchAll(re)) {
          const value = m[0].trim().toLowerCase();
          ((found[file] ??= {})[value] ??= { what, reuse, lines: [] }).lines.push(i + 1);
        }
    });
  }
  return found;
}

function check(root) {
  const cfg = readConfig(root);
  const problems = [];
  for (const file of cfg.block ?? []) {
    const m = readFileSync(join(root, file), "utf8").match(BLOCK);
    const [, sum, body] = m?.[0].match(/LOOK:START (\w+)[^\n]*\n([\s\S]*)\/\* LOOK:END/) ?? [];
    if (!m) problems.push(`${file}: block LOOK is missing`);
    else if (sha(body) !== sum) problems.push(`${file}: block LOOK was edited by hand. Change apps/web/src/tokens.css in StageCraft instead, then run "sync" there.`);
  }
  let known = 0;
  let stale = 0;
  const found = scan(root, cfg);
  for (const [file, values] of Object.entries(found))
    for (const [value, { what, reuse, lines }] of Object.entries(values)) {
      const allowed = cfg.baseline?.[file]?.[value] ?? 0;
      if (reuse && allowed) continue;
      known += Math.min(allowed, lines.length);
      if (lines.length > allowed) problems.push(`${file}:${lines.join(",")}  ${what}: ${value}${allowed ? ` (${lines.length}×, bisher ${allowed}×)` : ""}`);
    }
  for (const [file, values] of Object.entries(cfg.baseline ?? {})) for (const [value, n] of Object.entries(values)) if ((found[file]?.[value]?.lines.length ?? 0) < (n === true ? 1 : n)) stale++;
  if (problems.length) {
    console.error(`Aussehen / look: ${problems.length} neue Abweichung(en)\n\n${problems.join("\n")}\n\n${cfg.hint}\nBegründete Ausnahme / justified exception: Kommentar "look-ok: Grund" in derselben Zeile.`);
    process.exit(1);
  }
  console.log(`Aussehen in Ordnung / look ok (${known} bekannte Abweichungen${stale ? `, ${stale} davon inzwischen weniger: "node scripts/look.mjs baseline" hält das fest` : ""})`);
}

function baseline(root) {
  const cfg = readConfig(root);
  cfg.baseline = Object.fromEntries(Object.entries(scan(root, cfg)).map(([f, v]) => [f, Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, x.reuse ? true : x.lines.length]))]));
  // eine Zeile je Datei (bei eigenem CSS je Wert), damit Änderungen in verschiedenen Zweigen sich selten in die Quere kommen
  const { baseline: b, ...rest } = cfg;
  const head = JSON.stringify(rest, null, 2).slice(0, -2);
  writeFileSync(join(root, "look.json"), `${head},\n  "baseline": {\n${Object.entries(b).map(([f, v]) => `    ${JSON.stringify(f)}: ${cfg.kind === "css" ? JSON.stringify(v, null, 2).replace(/\n/g, "\n    ") : JSON.stringify(v)}`).join(",\n")}\n  }\n}\n`);
}

if (cmd === "check") check(ROOT);
else if (cmd === "baseline") baseline(ROOT);
else if (cmd === "sync") {
  const block = tokenBlock(readFileSync(join(ROOT, readConfig(ROOT).source), "utf8"));
  if (!args.length) throw new Error("Pfad zu Library, Rack Manufaktur oder Vision angeben");
  for (const target of args.map((a) => resolve(a))) {
    if (!existsSync(join(target, "look.json"))) throw new Error(`${target}: look.json fehlt`);
    for (const file of readConfig(target).block) {
      const path = join(target, file);
      const text = readFileSync(path, "utf8");
      if (!BLOCK.test(text)) throw new Error(`${path}: Marken LOOK:START / LOOK:END fehlen`);
      writeFileSync(path, text.replace(BLOCK, () => block));
    }
    copyFileSync(fileURLToPath(import.meta.url), join(target, "scripts", "look.mjs"));
    console.log(`übernommen: ${relative(process.cwd(), target) || target}`);
  }
} else throw new Error(`unbekannt: ${cmd}`);
