import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5055';
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chromePath)) throw new Error('Set CHROME_PATH to a Chrome/Chromium executable.');

const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

try {
  await page.goto(`${baseURL}/curriculum`, { waitUntil: 'domcontentloaded' });
  await page.locator('.lesson-card').first().waitFor();
  assert.equal(await page.locator('.lesson-card').count(), 178);
  const cardSources = await page.locator('.lesson-card-image img').evaluateAll((images) => images.map((image) => image.getAttribute('src')));
  assert.ok(cardSources.every((source) => source?.startsWith('/images/thumbnails/') && source.endsWith('.jpg')));
  assert.equal(new Set(cardSources).size, 150);
  const firstCode = page.locator('.lesson-card .syllabus-code').first();
  assert.equal((await firstCode.textContent()).trim(), '1.1.1');
  assert.equal(await firstCode.locator('img').getAttribute('src'), '/images/units/unit-1.svg');
  assert.equal(await firstCode.evaluate((element) => getComputedStyle(element).position), 'static');
  const lastCode = page.locator('.lesson-card .syllabus-code').last();
  assert.equal((await lastCode.textContent()).trim(), '4.3.10');
  assert.equal(await lastCode.locator('img').getAttribute('src'), '/images/units/unit-4.svg');

  await page.goto(`${baseURL}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('.hero-art img').waitFor();
  await page.waitForFunction(() => document.querySelector('.hero-art img')?.complete);
  assert.equal(await page.locator('.hero-art img').getAttribute('src'), '/images/hero-study.svg');
  assert.equal(await page.locator('.hero-art img').evaluate((image) => image.naturalWidth), 4000);
  assert.deepEqual(await page.locator('.unit-card-icon').evaluateAll((images) => images.map((image) => image.getAttribute('src'))), [
    '/images/units/unit-1.svg', '/images/units/unit-2.svg', '/images/units/unit-3.svg', '/images/units/unit-4.svg',
  ]);

  await page.goto(`${baseURL}/lesson/1.1.5`, { waitUntil: 'domcontentloaded' });
  await page.locator('.dot-point-label .syllabus-code').waitFor();
  assert.equal(await page.locator('.dot-point-label .syllabus-code img').getAttribute('src'), '/images/units/unit-1.svg');
  const nextUp = await page.locator('.next-up-card').evaluateAll((cards) => cards.map((card) => ({
    code: card.querySelector('.syllabus-code')?.textContent?.trim(),
    icon: card.querySelector('.syllabus-code img')?.getAttribute('src'),
    thumbnail: card.querySelector('img:not(.unit-icon)')?.getAttribute('src'),
  })));
  assert.ok(nextUp.length > 0);
  for (const item of nextUp) {
    assert.equal(item.icon, `/images/units/unit-${item.code[0]}.svg`);
    assert.ok(item.thumbnail?.startsWith('/images/thumbnails/'));
  }

  await page.goto(`${baseURL}/continue`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('continue-widget').waitFor();
  assert.ok((await page.locator('.continue-widget-art img').getAttribute('src'))?.startsWith('/images/thumbnails/'));
  const continueCode = page.locator('.continue-widget .syllabus-code');
  const continueUnit = (await continueCode.textContent()).trim()[0];
  assert.equal(await continueCode.locator('img').getAttribute('src'), `/images/units/unit-${continueUnit}.svg`);

  const manifest = await page.evaluate(() => fetch('/manifest.webmanifest').then((response) => response.json()));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512'));
  const index = await page.evaluate(() => fetch('/').then((response) => response.text()));
  assert.ok(index.includes('/icons/icon-180.png'));
  assert.ok(index.includes('/icons/icon-32.png'));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/curriculum`, { waitUntil: 'domcontentloaded' });
  await page.locator('.lesson-card').first().waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1));
  assert.deepEqual(pageErrors, []);
  console.log('Asset browser test passed: 150 local thumbnails, unit icons beside syllabus codes, hero, PWA icons, and mobile layout.');
} finally {
  await browser.close();
}
