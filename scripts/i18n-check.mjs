#!/usr/bin/env node
// Checks the language layer. Run: npm run i18n:check
//  1. unused keys (defined in en.ts but never used in src)
//  2. text that is still written directly in components (so it would not be translated)
// Key parity between English and Indonesian is already enforced by TypeScript (npm run typecheck).
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");
const IGNORE_DIRS = new Set(["node_modules", ".next", "messages"]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = walk(SRC);
const allText = files.map((f) => fs.readFileSync(f, "utf8")).join("\n");

// 1. unused keys
const enSource = fs.readFileSync(path.join(SRC, "lib/i18n/messages/en.ts"), "utf8");
const keys = [...enSource.matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]);
const used = (key) => {
  // greeting sentences are picked by number: t(`gr.${n}`)
  if (key.startsWith("gr.") && allText.includes("`gr.$")) return true;
  // character lines are picked by number: t(`ch.${group}.${n}`)
  if (/^ch\.\w+\.\d+$/.test(key) && allText.includes("`ch.$")) return true;
  if (allText.includes(`"${key}"`)) return true;
  // plural keys are used through tp("base", n)
  const plural = key.match(/^(.*)_(one|other)$/);
  if (plural && allText.includes(`"${plural[1]}"`)) return true;
  // keys built from a group prefix, for example t(`dl.group.${...}`) are not used in this project
  return false;
};
const unused = keys.filter((k) => !used(k));

// 2. text written directly in components
const attrs = "aria-label|placeholder|title|label|alt|description|hint|confirmLabel|submitLabel|pendingLabel|emptyLabel";
const findings = [];
const ALLOWED = new Set(["Loading", "SKS", "Your Deadlines", "Nnaory", "KB", "MB", "WebP", "JPG", "PNG", "Google", "Drive"]);
for (const file of files) {
  if (!file.endsWith(".tsx")) continue;
  const rel = path.relative(ROOT, file).replaceAll("\\", "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "");
    if (/^\s*(\*|\/\*|import )/.test(code)) return;
    // JSX text between tags: >Some words<  (not inside braces)
    for (const m of code.matchAll(/>\s*([A-Z][A-Za-z][^<>{}]*?)\s*<\//g)) {
      const text = m[1].trim();
      if (text.length >= 3 && !ALLOWED.has(text) && /[a-z]{2}/.test(text)) findings.push(`${rel}:${i + 1}  text: "${text}"`);
    }
    // attributes with a plain string
    for (const m of code.matchAll(new RegExp(`\\b(${attrs})="([^"{}]*[A-Za-z]{3,}[^"{}]*)"`, "g"))) {
      const value = m[2];
      if (/^[\w.:/\-\s#]*$/.test(value) && !/[A-Z][a-z]+ [a-z]/.test(value) && !/^[A-Za-z]+$/.test(value)) continue;
      if (ALLOWED.has(value)) continue;
      if (/^(https?:|\/|#|[a-z-]+$)/.test(value)) continue;
      findings.push(`${rel}:${i + 1}  ${m[1]}="${value}"`);
    }
  });
}

console.log(`keys: ${keys.length}, unused: ${unused.length}, direct text: ${findings.length}`);
if (unused.length) console.log("\nUnused keys:\n  " + unused.join("\n  "));
if (findings.length) console.log("\nText written directly in components:\n  " + findings.join("\n  "));
process.exit(unused.length || findings.length ? 1 : 0);
