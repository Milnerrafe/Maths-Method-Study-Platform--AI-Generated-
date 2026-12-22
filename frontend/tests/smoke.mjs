import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5055';
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chromePath)) {
  throw new Error('Set CHROME_PATH to a Chrome/Chromium executable for the browser smoke test.');
}

const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

try {
  await page.goto(`${baseURL}/login`);
  await page.getByRole('tab', { name: 'Create account' }).click();
  const email = `smoke-${Date.now()}@example.com`;
  await page.getByLabel('Email').fill(email);
  await page.locator('#password').fill('password123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(`${baseURL}/`);

  await page.goto(`${baseURL}/lesson/1.1.5`);
  const localVideo = page.getByTestId('local-video');
  await localVideo.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.readyState >= 1);
  await page.getByLabel('Speed').selectOption('3');
  assert.equal(await localVideo.evaluate((video) => video.playbackRate), 3);
  assert.ok((await localVideo.evaluate((video) => video.currentSrc)).includes('/api/videos/1.1.5/stream'));

  await page.goto(`${baseURL}/lesson/2.3.6`);
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  const cards = page.locator('.question-card');
  assert.equal(await cards.count(), 3);
  for (const card of await cards.all()) {
    await card.locator('label').first().click();
  }
  await page.getByRole('button', { name: 'Check answers' }).click();
  await page.getByText('3/3 correct').waitFor();
  const progress = await page.evaluate(() => fetch('/api/progress').then((response) => response.json()));
  const saved = progress.progress.find((item) => item.lessonCode === '2.3.6');
  assert.equal(saved.status, 'completed');
  assert.equal(saved.score, 3);
  const manifest = await page.evaluate(() => fetch('/manifest.webmanifest').then((response) => response.json()));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/lesson/2.3.6`);
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(horizontalOverflow <= 1, `Mobile layout overflows by ${horizontalOverflow}px`);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseURL}/`);
  await page.locator('.view-toggle').click();
  assert.equal(await page.locator('.unit-grid.list-view').count(), 1);
  await page.locator('.header-search input').fill('derivative');
  await page.waitForURL(/\/curriculum\?q=derivative/);
  await page.locator('.lesson-card').first().waitFor();
  assert.ok(await page.locator('.lesson-card').count() > 0);
  await page.locator('.view-toggle').click();
  assert.equal(await page.locator('.lesson-grid.list-view').count(), 1);
  assert.deepEqual(pageErrors, []);
  console.log(`Browser smoke test passed: account ${email}, lesson 2.3.6 score 3/3, progress saved.`);
} finally {
  await browser.close();
}
