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
  assert.equal((await page.locator('.hero-copy h1').textContent()).trim(), 'Maths Methods Study Guide');
  assert.equal(await page.locator('.hero-copy .eyebrow').count(), 0);
  assert.equal((await page.locator('.app-header .cds--header__name').textContent()).trim(), 'Maths Methods Study Guide');
  assert.equal(await page.locator('.app-header .cds--header__name--prefix').count(), 0);
  assert.equal(await page.locator('.app-header').getByText('SCSA', { exact: false }).count(), 0);
  assert.equal(await page.getByRole('tab', { name: 'Unit view' }).count(), 0);
  const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
  assert.equal(ogImage, 'https://studymaths.intelligencesystems.org/images/og-study.png');
  assert.equal(await page.locator('meta[property="og:image:width"]').getAttribute('content'), '1200');
  assert.equal(await page.locator('meta[property="og:image:height"]').getAttribute('content'), '630');
  assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'), 'summary_large_image');
  assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'), ogImage);
  const ogResponse = await page.request.get(`${baseURL}/images/og-study.png`);
  assert.equal(ogResponse.status(), 200);
  assert.equal(ogResponse.headers()['content-type'], 'image/png');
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

  const sourceSwitcher = page.locator('.playback-source-toggle');
  assert.equal(await sourceSwitcher.locator('[role="tab"]').count(), 2);
  assert.equal(await page.getByRole('tab', { name: 'Server', exact: true }).getAttribute('aria-selected'), 'true');
  await page.getByRole('tab', { name: 'YouTube', exact: true }).click();
  await page.locator('.video-frame iframe').waitFor();
  assert.ok((await page.locator('.video-frame iframe').getAttribute('src'))?.includes('youtube.com/embed/'));
  await page.locator('.video-heading-actions').getByText('Open on YouTube', { exact: true }).waitFor();
  assert.equal(await page.getByText('Playback failed', { exact: true }).count(), 0);
  await page.getByRole('tab', { name: 'Server', exact: true }).click();
  const localVideo = page.getByTestId('local-video');
  await localVideo.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.readyState >= 1);
  assert.equal(await page.getByText('Local video', { exact: true }).count(), 0);
  assert.equal(await page.locator('.player-control-bar').getByRole('slider', { name: 'Playback speed' }).count(), 1);
  await localVideo.click();
  await page.waitForFunction(() => !document.querySelector('[data-testid="local-video"]').paused);
  await localVideo.click();
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]').paused);
  await page.locator('.local-player-shell').hover();
  await page.getByRole('button', { name: 'Enter fullscreen' }).click();
  await page.waitForFunction(() => Boolean(document.fullscreenElement));
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.locator('.video-heading-row').hover();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.local-player-shell .player-control-bar')).opacity === '0');

  await page.goto(`${baseURL}/continue`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('continue-widget').waitFor();
  assert.equal(await page.locator('.continue-widget .cds--progress-bar').count(), 0);
  assert.ok((await page.locator('.continue-widget-thumbnail').getAttribute('src'))?.startsWith('/images/thumbnails/'));
  const continueCode = page.locator('.continue-widget .thumbnail-syllabus-code');
  const continueUnit = (await continueCode.textContent()).trim()[0];
  assert.equal(await page.locator('.continue-widget .thumbnail-unit-icon').getAttribute('src'), `/images/units/unit-${continueUnit}.svg`);

  const manifest = await page.evaluate(() => fetch('/manifest.webmanifest').then((response) => response.json()));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '2000x2000'));
  const index = await page.evaluate(() => fetch('/').then((response) => response.text()));
  assert.ok(index.includes('/icons/icon-180.png'));
  assert.ok(index.includes('/icons/icon-32.png'));

  const safariContext = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  });
  const safariPage = await safariContext.newPage();
  await safariPage.goto(`${baseURL}/`, { waitUntil: 'domcontentloaded' });
  await safariPage.locator('.unit-card').first().waitFor();
  assert.equal(await safariPage.locator('.hero-art img').getAttribute('src'), '/images/hero-study.png');
  assert.deepEqual(await safariPage.locator('.unit-card-icon').evaluateAll((images) => images.map((image) => image.getAttribute('src'))), [
    '/images/units/unit-1.png', '/images/units/unit-2.png', '/images/units/unit-3.png', '/images/units/unit-4.png',
  ]);
  assert.equal(await safariPage.locator('link[rel="icon"]').first().getAttribute('href'), '/icons/icon-2000.png');
  await safariContext.close();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/curriculum`, { waitUntil: 'domcontentloaded' });
  await page.locator('.lesson-card').first().waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1));
  assert.deepEqual(pageErrors, []);
  console.log('Asset browser test passed: local thumbnails, thumbnail badges, Carbon view/source controls, player behavior, Safari PNG fallbacks, PWA icons, and mobile layout.');
} finally {
  await browser.close();
}
