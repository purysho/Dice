// Capture genuine screenshots of the production build with Playwright.
// Usage: npm run build && npm run capture:screenshots
// Output: docs/screenshots/*.jpg (committed by the "Refresh app screenshots" workflow).
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'screenshots');
const base = 'http://127.0.0.1:4173/';
const pageErrors = [];

await mkdir(outDir, { recursive: true });

const server = await preview({
  root,
  logLevel: 'warn',
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
});

const browser = await chromium.launch();

async function waitForRoll(page) {
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.die-card:not(.die-card--add) .die-card__result').length > 0 &&
      !document.querySelector('.die-card.is-rolling'),
    undefined,
    { timeout: 15000 },
  );
  await page.waitForTimeout(200);
}

async function shoot(page, fileName, options = {}) {
  await page.waitForTimeout(220);
  const target = path.join(outDir, fileName);
  await page.screenshot({ path: target, type: 'jpeg', quality: 84, ...options });
  console.log(`Captured ${fileName}`);
}

try {
  // ---------------------------------------------------------------- desktop
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const page = await desktop.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error)));

  await page.goto(base, { waitUntil: 'networkidle' });
  await page.locator('.table-mat').waitFor();

  // 1. Roll table + challenge card with real results and a twist.
  await page.locator('.btn--roll').click();
  await waitForRoll(page);
  await page.locator('.twist-btn').click();
  await page.waitForTimeout(250);
  await shoot(page, 'roll-table.jpg', { fullPage: true });

  // 2. Custom die editor with word faces.
  await page.getByRole('button', { name: 'Edit Character', exact: true }).click();
  await page.locator('.editor').waitFor();
  await shoot(page, 'die-editor.jpg');
  await page.getByRole('button', { name: 'Close editor' }).click();
  await page.locator('.editor').waitFor({ state: 'detached' });

  // 3. Dice bag (My dice).
  await page.locator('.main-nav__item', { hasText: 'My dice' }).click();
  await page.locator('.bag-grid').waitFor();
  await shoot(page, 'dice-bag.jpg', { fullPage: true });

  // 4. Picture-face picker on the picture die.
  await page.getByRole('button', { name: 'Edit Story Wildcard', exact: true }).click();
  await page.locator('.editor').waitFor();
  await page.locator('.picture-btn').first().click();
  await page.locator('.image-picker').waitFor();
  await shoot(page, 'picture-faces.jpg');
  await page.getByRole('button', { name: 'Close editor' }).click();
  await page.locator('.editor').waitFor({ state: 'detached' });

  // 5. Subject templates library.
  await page.locator('.main-nav__item', { hasText: 'Templates' }).click();
  await page.locator('.template-grid').waitFor();
  await shoot(page, 'templates.jpg', { fullPage: true });

  await desktop.close();

  // ----------------------------------------------------------------- mobile
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const phone = await mobile.newPage();
  phone.on('pageerror', (error) => pageErrors.push(String(error)));
  await phone.goto(base, { waitUntil: 'networkidle' });
  await phone.locator('.btn--roll').click();
  await waitForRoll(phone);
  await phone.locator('.table-mat').scrollIntoViewIfNeeded();
  await shoot(phone, 'mobile.jpg');
  await mobile.close();

  if (pageErrors.length > 0) {
    throw new Error(`Page errors during capture:\n${pageErrors.join('\n')}`);
  }
  console.log(`Screenshots written to ${path.relative(root, outDir)}/`);
} finally {
  await browser.close().catch(() => {});
  server.httpServer.closeAllConnections?.();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
