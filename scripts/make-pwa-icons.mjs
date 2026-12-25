#!/usr/bin/env node
// Makes the PWA icons in public/icons/ from the logo (src/icons/logo-icon.svg). Run by hand when the logo changes:
//   node scripts/make-pwa-icons.mjs
// It is NOT part of the build; the PNG files are kept in the repository. Needs Microsoft Edge (or Chrome) installed:
// the browser draws the SVG, so no image library is added to the project.
//   icon-192.png, icon-512.png       purpose "any": the logo tile with its rounded corners, transparent outside
//   icon-maskable-512.png            purpose "maskable": the logo mark on a full square, inside the 80% safe zone
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BROWSERS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const browser = BROWSERS.find((p) => fs.existsSync(p));
if (!browser) throw new Error("Edge or Chrome was not found");

const OUT = path.join(process.cwd(), "public", "icons");
const BACKGROUND = "#FFFFFF"; // the light page background (--background), also the manifest background_color
const BORDER = "#E4E4E8"; // --border of the light theme

// The logo (src/icons/logo-icon.svg: a cropped square mark with a transparent background) is a WebP picture inside the SVG.
// The picture is taken out of the file and drawn by the browser, so no image library is needed.
// It is placed in a 64 x 64 box, centered, `box` units wide.
const logoSvg = fs.readFileSync(path.join(process.cwd(), "src", "icons", "logo-icon.svg"), "utf8");
const logoUrl = logoSvg.match(/data:image\/webp;base64,[A-Za-z0-9+/=]+/)?.[0];
if (!logoUrl) throw new Error("src/icons/logo-icon.svg does not contain a WebP picture");
const mark = (box) => `<image href="${logoUrl}" x="${(64 - box) / 2}" y="${(64 - box) / 2}" width="${box}" height="${box}"/>`;
const tile = `<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14" fill="${BACKGROUND}" stroke="${BORDER}" stroke-width="1.5"/>${mark(48)}`;
// Maskable: full-bleed square. The mark spans 36 of 64 units (56%), well inside the central 80% circle.
const maskable = `<rect width="64" height="64" fill="${BACKGROUND}"/>${mark(36)}`;
const JOBS = [
  { file: "icon-192.png", size: 192, svg: tile },
  { file: "icon-512.png", size: 512, svg: tile },
  { file: "icon-maskable-512.png", size: 512, svg: maskable },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "yd-icons-"));
const port = 9344;
const proc = spawn(browser, [`--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--headless=new", "--no-first-run", "--disable-gpu", "about:blank"], { stdio: "ignore" });

try {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
  }
  if (!target) throw new Error("The browser did not start");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (event) => { const m = JSON.parse(event.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
  const send = (method, params = {}) => new Promise((resolve) => { const i = ++id; waiting.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });

  fs.mkdirSync(OUT, { recursive: true });
  for (const job of JOBS) {
    const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${job.size}" height="${job.size}">${job.svg}</svg>`;
    await send("Emulation.setDeviceMetricsOverride", { width: job.size, height: job.size, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
    await send("Page.navigate", { url: "data:text/html;charset=utf-8," + encodeURIComponent(html) });
    await sleep(800);
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, clip: { x: 0, y: 0, width: job.size, height: job.size, scale: 1 } });
    fs.writeFileSync(path.join(OUT, job.file), Buffer.from(shot.result.data, "base64"));
    console.log("wrote", path.join("public", "icons", job.file));
  }
  ws.close();
} finally {
  proc.kill();
  await sleep(300);
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
}
