/**
 * Plays the whole game as a couple on two browsers and screenshots every
 * state: landing, invite, waiting, join, "has answered", reveal, This or
 * that, past, packs, settings, taken and expired links, 404, the public
 * lists. Each screen is shot whole (the viewport grown to the page, so
 * sticky bars stay put) and any sideways overflow is printed.
 *
 *   node scripts/screen-audit.mjs --out shots [--base http://localhost:3000]
 *        [--viewports phone,desktop] [--scheme light|dark] [--width 360]
 *
 * Run it at 390 and 1440, light and dark, before and after any UI change
 * (goals.md § Us Two polish bar). Uses Playwright, installed globally in
 * the cloud sandbox; locally `npx playwright install chromium` first.
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}

const args = Object.fromEntries(process.argv.slice(2).flatMap((a, i, all) => (a.startsWith('--') ? [[a.slice(2), all[i + 1]]] : [])));
const BASE = args.base ?? 'http://localhost:3000';
const OUT = args.out ?? 'screen-audit';
const scheme = args.scheme ?? 'light';
const VIEWPORTS = {
  phone: {
    viewport: { width: Number(args.width ?? 390), height: 844 },
    isMobile: true,
    hasTouch: true,
  },
  desktop: { viewport: { width: 1440, height: 900 } },
};

async function shot(page, dir, name) {
  await page.waitForTimeout(900);
  const size = page.viewportSize();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({
    width: size.width,
    height: Math.min(height, 6000),
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${dir}/${name}.png` });
  await page.setViewportSize(size);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) console.log(`OVERFLOW ${dir}/${name}: ${overflow}px`);
}

async function answer(page) {
  const text = page.locator('textarea');
  if (await text.count()) await text.fill('Our first trip to the coast, when the car broke down and we laughed the whole way.');
  else {
    await page.locator('[role=radio]').first().click();
    await page.locator('[role=radiogroup]').nth(1).locator('[role=radio]').nth(1).click();
  }
  await page.locator('form button[type=submit]').click();
}

async function playSet(page) {
  for (let i = 0; i < 10; i++) {
    await page
      .locator('main section button.tile')
      .nth(i % 2)
      .click();
    await page.waitForTimeout(450);
  }
}

const browser = await chromium.launch();
try {
  for (const name of (args.viewports ?? 'phone,desktop').split(',')) {
    const dir = `${OUT}/${name}-${scheme}`;
    mkdirSync(dir, { recursive: true });
    const context = () => browser.newContext({ ...VIEWPORTS[name], colorScheme: scheme });
    const [a, b, c] = await Promise.all([context(), context(), context()]);
    const [alex, sam, stranger] = await Promise.all([a.newPage(), b.newPage(), c.newPage()]);
    for (const page of [alex, sam, stranger]) page.on('console', (m) => m.type() === 'error' && console.log(`CONSOLE ${name}: ${m.text()}`));

    await alex.goto(`${BASE}/`);
    await shot(alex, dir, '01-landing');
    await alex.locator('input').first().fill('Alex');
    await alex.locator('form button[type=submit]').first().click();
    await alex.waitForURL('**/us');
    await shot(alex, dir, '02-starter-invite');
    const code = await alex.evaluate(async () => (await (await fetch('/api/us')).json()).inviteCode);
    await answer(alex);
    await shot(alex, dir, '03-starter-waiting-no-partner');
    await sam.goto(`${BASE}/join/${code}`);
    await shot(sam, dir, '04-partner-invite');
    await sam.locator('input').first().fill('Sam');
    await sam.locator('form button[type=submit]').first().click();
    await sam.waitForURL('**/us');
    await shot(sam, dir, '05-partner-has-answered');
    await alex.reload();
    await shot(alex, dir, '06-starter-waiting');
    await answer(sam);
    await shot(sam, dir, '07-partner-reveal');
    await alex.reload();
    await shot(alex, dir, '08-starter-reveal');
    const next = alex.getByRole('button', { name: /Next question/ });
    if (await next.count()) {
      await next.click();
      await shot(alex, dir, '09-next-question');
    }
    await alex.goto(`${BASE}/us/this-or-that`);
    await shot(alex, dir, '10-this-or-that-sets');
    await alex.locator('main ul button').first().click();
    await alex.waitForURL('**/this-or-that/*');
    await shot(alex, dir, '11-this-or-that-play');
    await playSet(alex);
    await shot(alex, dir, '12-this-or-that-waiting');
    await sam.goto(alex.url());
    await playSet(sam);
    await shot(sam, dir, '13-this-or-that-score');
    for (const [path, file] of [
      ['/us/past', '14-past'],
      ['/us/packs', '15-packs'],
      ['/us/settings', '16-settings'],
    ]) {
      await alex.goto(`${BASE}${path}`);
      await shot(alex, dir, file);
    }
    for (const [path, file] of [
      [`/join/${code}`, '17-join-taken'],
      ['/join/zzzzzzzzzz', '18-join-unknown'],
      ['/nope', '19-not-found'],
      ['/questions', '20-question-lists'],
    ]) {
      await stranger.goto(`${BASE}${path}`);
      await shot(stranger, dir, file);
    }
    await stranger.goto(`${BASE}${await stranger.locator('main a[href^="/questions/"]').first().getAttribute('href')}`);
    await shot(stranger, dir, '21-question-list');
    await stranger.goto(`${BASE}/together`);
    await shot(stranger, dir, '22-together');
    await Promise.all([a.close(), b.close(), c.close()]);
  }
} finally {
  await browser.close();
}
