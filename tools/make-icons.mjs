// Rendert tools/icon.svg als PNG-Icons (einmalig, Ergebnis liegt im Repo).
// Aufruf: node tools/make-icons.mjs  (braucht Playwright/Chromium, nur in der Entwicklungsumgebung)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const svg = readFileSync(root + 'tools/icon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(size, file, pad = 0) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - pad * 2;
  await page.setContent(`<html><body style="margin:0;background:#2E3A59;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  writeFileSync(root + 'icons/' + file, await page.screenshot({ type: 'png' }));
}
await render(180, 'apple-touch-icon.png');
await render(192, 'icon-192.png');
await render(512, 'icon-512.png');
await render(512, 'icon-maskable-512.png', 56);
await browser.close();
console.log('Icons erstellt');
