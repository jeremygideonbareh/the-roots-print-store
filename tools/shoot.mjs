// usage: node tools/shoot.mjs <outDir> [baseUrl] [engine=chromium|webkit]
import { chromium, webkit, devices } from 'playwright-core';
import fs from 'fs';
const out = process.argv[2] || 'shots';
const base = process.argv[3] || 'http://localhost:5178/';
const engine = process.argv[4] || 'chromium';
fs.mkdirSync(out, { recursive: true });
const L = process.env.LOCALAPPDATA + '/ms-playwright/';
const browser = engine === 'webkit'
  ? await webkit.launch({ executablePath: L + 'webkit-2336/Playwright.exe' })
  : await chromium.launch({ executablePath: L + 'chromium-1254/chrome-win64/chrome.exe' });
const errors = [];
const scrollTo = (p, y) => p.evaluate((y) => (window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : (document.scrollingElement.scrollTop = y)), y);

async function run(name, ctxOpts, stops) {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference', ...ctxOpts });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  p.on('pageerror', (e) => errors.push(`${name} pageerror: ${e.message}`));
  await p.goto(base, { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/${name}-00-loader.jpg`, type: 'jpeg', quality: 65 });
  await p.waitForTimeout(5500);
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  const vh = ctxOpts.viewport.height;
  for (let i = 0; i < stops; i++) {
    const y = Math.round((H - vh) * i / (stops - 1));
    for (let k = 1; k <= 4; k++) { await scrollTo(p, y * k / 4); await p.waitForTimeout(70); }
    await p.waitForTimeout(1100);
    await p.screenshot({ path: `${out}/${name}-${String(i + 1).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 65 });
  }
  // product page, configure, add to cart
  await p.evaluate(() => (location.hash = '#/product/round-stickers'));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${name}-p1.jpg`, type: 'jpeg', quality: 65 });
  await scrollTo(p, 700); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/${name}-p2.jpg`, type: 'jpeg', quality: 65 });
  await scrollTo(p, 0); await p.waitForTimeout(600);
  await p.getByRole('button', { name: 'Add to cart' }).first().evaluate((b) => b.click());
  await p.waitForTimeout(1800);
  await p.screenshot({ path: `${out}/${name}-p3-cart.jpg`, type: 'jpeg', quality: 65 });
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  await p.getByRole('button', { name: /Get started/ }).first().evaluate((b) => b.click());
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/${name}-p4-start.jpg`, type: 'jpeg', quality: 65 });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.evaluate(() => (location.hash = '#/category/events'));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${name}-c1.jpg`, type: 'jpeg', quality: 65 });
  await p.evaluate(() => (location.hash = '#/track/RT241207'));
  await p.waitForTimeout(3200);
  await p.screenshot({ path: `${out}/${name}-t1.jpg`, type: 'jpeg', quality: 65 });
  await p.evaluate(() => (location.hash = '#/checkout'));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${name}-k1.jpg`, type: 'jpeg', quality: 65 });
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  if (w > ctxOpts.viewport.width + 1) errors.push(`${name}: horizontal overflow ${w}px`);
  console.log(name, 'height', H, 'width', w);
  await ctx.close();
}

if (engine === 'webkit') {
  await run('iphone', { ...devices['iPhone 13'] }, 10);
} else {
  await run('desktop', { viewport: { width: 1440, height: 900 } }, 12);
  await run('mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 12);
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no console errors');
