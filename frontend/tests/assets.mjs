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
  const cardSources = await page.locator('.lesson-card-thumbnail').evaluateAll((images) => images.map((image) => image.getAttribute('src')));
  assert.ok(cardSources.every((source) => source?.startsWith('/images/thumbnails/') && source.endsWith('.jpg')));
  assert.equal(new Set(cardSources).size, 150);
  const firstCard = page.locator('.lesson-card').first();
  const firstCode = firstCard.locator('.thumbnail-syllabus-code');
  assert.equal((await firstCode.textContent()).trim(), '1.1.1');
  assert.equal(await firstCard.locator('.thumbnail-unit-icon').getAttribute('src'), '/images/units/unit-1.svg');
  assert.equal(await firstCode.evaluate((element) => getComputedStyle(element).position), 'absolute');
  assert.equal(await firstCode.evaluate((element) => getComputedStyle(element).bottom), '10px');
  const lastCard = page.locator('.lesson-card').last();
  const lastCode = lastCard.locator('.thumbnail-syllabus-code');
  assert.equal((await lastCode.textContent()).trim(), '4.3.10');
  assert.equal(await lastCard.locator('.thumbnail-unit-icon').getAttribute('src'), '/images/units/unit-4.svg');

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
    icon: card.querySelector('.thumbnail-unit-icon')?.getAttribute('src'),
    thumbnail: card.querySelector('img:not(.unit-icon)')?.getAttribute('src'),
  })));
  assert.ok(nextUp.length > 0);
  for (const item of nextUp) {
    assert.equal(item.icon, `/images/units/unit-${item.code[0]}.svg`);
    assert.ok(item.thumbnail?.startsWith('/images/thumbnails/'));
  }

  const sourceToggle = page.getByRole('switch', { name: 'Playback source' });
  assert.equal(await sourceToggle.getAttribute('aria-checked'), 'false');
  await page.locator('.playback-source-toggle label').click();
  await page.locator('.video-frame iframe').waitFor();
  assert.ok((await page.locator('.video-frame iframe').getAttribute('src'))?.includes('youtube.com/embed/'));
  await page.locator('.playback-source-toggle label').click();
  await page.getByTestId('local-video').waitFor();
  assert.equal(await page.getByText('Local video', { exact: true }).count(), 0);
  assert.equal(await page.locator('.player-control-bar').getByRole('slider', { name: 'Playback speed' }).count(), 1);

  await page.goto(`${baseURL}/continue`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('continue-widget').waitFor();
  assert.ok((await page.locator('.continue-widget-thumbnail').getAttribute('src'))?.startsWith('/images/thumbnails/'));
  const continueCode = page.locator('.continue-widget .thumbnail-syllabus-code');
  const continueUnit = (await continueCode.textContent()).trim()[0];
  assert.equal(await page.locator('.continue-widget .thumbnail-unit-icon').getAttribute('src'), `/images/units/unit-${continueUnit}.svg`);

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
  console.log('Asset browser test passed: 150 local thumbnails, thumbnail unit/code badges, Carbon view/source controls, hero, PWA icons, and mobile layout.');
} finally {
  await browser.close();
}
