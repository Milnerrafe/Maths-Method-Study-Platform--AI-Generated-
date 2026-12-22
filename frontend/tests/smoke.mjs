import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5055';
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chromePath)) {
  throw new Error('Set CHROME_PATH to a Chrome/Chromium executable for the browser smoke test.');
}

const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

async function expectDesmos(target, count = 1) {
  const calculators = target.locator('[data-testid="desmos-calculator"]');
  await calculators.first().waitFor({ timeout: 60000 });
  await target.waitForFunction((expected) => {
    const elements = [...document.querySelectorAll('[data-testid="desmos-calculator"]')];
    return elements.length >= expected && elements.every((element) => element.children.length > 0);
  }, count, { timeout: 60000 });
}

async function expectVideoRate(target, rate) {
  const video = target.getByTestId('local-video');
  await video.waitFor();
  await target.waitForFunction((expected) => {
    const element = document.querySelector('[data-testid="local-video"]');
    return element?.readyState >= 1 && element.playbackRate === expected;
  }, rate);
}

try {
  await page.goto(`${baseURL}/login`);
  await page.getByRole('tab', { name: 'Create account' }).click();
  const email = `smoke-${Date.now()}@example.com`;
  await page.getByLabel('Email').fill(email);
  await page.locator('#password').fill('password123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(`${baseURL}/`);

  await page.goto(`${baseURL}/lesson/2.3.9`);
  await expectDesmos(page);
  assert.ok((await page.locator('.desmos-heading h3').first().getAttribute('aria-label'))?.includes('tangent'));
  await page.goto(`${baseURL}/lesson/3.2.10`);
  await expectDesmos(page);

  await page.goto(`${baseURL}/lesson/1.1.5`);
  await page.locator('.katex').first().waitFor();
  assert.ok(await page.locator('.katex').count() > 0, 'Expected KaTeX-rendered maths');
  assert.equal(await page.getByTestId('app-version').textContent(), `v${version}`);
  const localVideo = page.getByTestId('local-video');
  await localVideo.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.readyState >= 1);
  const rateSlider = page.getByRole('slider', { name: 'Playback speed' });
  assert.equal(await rateSlider.getAttribute('aria-valuemin'), '0.1');
  assert.equal(await rateSlider.getAttribute('aria-valuemax'), '3');
  assert.equal(await rateSlider.getAttribute('aria-valuenow'), '1');
  const rateInput = page.locator('input[type="number"][min="0.1"][max="3"]');
  const rateSaved = page.waitForResponse((response) => response.url().includes('/api/account/playback-rate') && response.request().method() === 'PUT');
  await rateInput.fill('3');
  await rateInput.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.playbackRate === 3);
  assert.equal(await localVideo.evaluate((video) => video.playbackRate), 3);
  assert.ok((await localVideo.evaluate((video) => video.currentSrc)).includes('/api/videos/1.1.5/stream'));
  assert.equal(await page.evaluate(() => localStorage.getItem('study-maths.playbackRate')), '3');
  assert.equal((await rateSaved).status(), 200);
  await page.reload();
  await localVideo.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.readyState >= 1);
  await page.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.playbackRate === 3);
  assert.equal(await page.getByRole('slider', { name: 'Playback speed' }).getAttribute('aria-valuenow'), '3');

  await page.goto(`${baseURL}/lesson/2.3.6`);
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  const cards = page.locator('.question-card');
  assert.equal(await cards.count(), 3);
  const lessonDetail = await page.evaluate(() => fetch('/api/lessons/2.3.6').then((response) => response.json()));
  const questions = lessonDetail.lesson.questions;
  for (let index = 0; index < questions.length; index += 1) {
    const card = cards.nth(index);
    const question = questions[index];
    const type = question.type || 'multipleChoice';
    if (type === 'multipleChoice') {
      await card.locator('label').nth(question.answer).click();
    } else if (type === 'shortAnswer') {
      const answer = Array.isArray(question.answer) ? question.answer[0] : question.answer;
      await card.getByRole('textbox', { name: 'Your answer' }).fill(String(answer));
    } else {
      await card.getByRole('textbox', { name: 'Your response' }).fill('A worked response showing the key method and result.');
    }
  }
  const autoGraded = questions.filter((question) => (question.type || 'multipleChoice') !== 'extendedResponse');
  const hasAutoGraded = autoGraded.length > 0;
  let expectedScore = hasAutoGraded ? autoGraded.length : 0;
  let expectedTotal = hasAutoGraded ? autoGraded.length : questions.length;
  await page.getByRole('button', { name: 'Check answers' }).click();
  if (!hasAutoGraded) {
    for (let index = 0; index < questions.length; index += 1) {
      await cards.nth(index).getByText('I got this right', { exact: true }).click();
    }
    expectedScore = questions.length;
  }
  await page.getByText(`${expectedScore}/${expectedTotal} correct`, { exact: true }).waitFor();
  await page.waitForFunction(async ({ code, score, total }) => {
    const data = await fetch('/api/progress').then((response) => response.json());
    const item = data.progress.find((entry) => entry.lessonCode === code);
    return item?.status === 'completed' && item.score === score && item.totalQuestions === total;
  }, { code: '2.3.6', score: expectedScore, total: expectedTotal });
  const progress = await page.evaluate(() => fetch('/api/progress').then((response) => response.json()));
  const saved = progress.progress.find((item) => item.lessonCode === '2.3.6');
  assert.equal(saved.status, 'completed');
  assert.equal(saved.score, expectedScore);
  assert.equal(saved.totalQuestions, expectedTotal);

  await page.goto(`${baseURL}/curriculum`);
  await page.locator('.lesson-card').first().waitFor();
  assert.equal(await page.locator('.lesson-card').count(), 178);
  assert.equal(await page.locator('.view-toggle.cds--content-switcher--icon-only').count(), 1);
  await page.selectOption('#progress-filter', 'completed');
  await page.waitForFunction(() => document.querySelectorAll('.lesson-card').length === 1);
  assert.equal((await page.locator('.lesson-card .thumbnail-syllabus-code').textContent()).trim(), '2.3.6');
  await page.selectOption('#progress-filter', 'not_completed');
  await page.waitForFunction(() => document.querySelectorAll('.lesson-card').length === 177);
  assert.equal(await page.locator('.lesson-card').count(), 177);
  await page.selectOption('#progress-filter', 'all');
  await page.waitForFunction(() => document.querySelectorAll('.lesson-card').length === 178);
  assert.equal(await page.locator('.lesson-card').count(), 178);

  const manifest = await page.evaluate(() => fetch('/manifest.webmanifest').then((response) => response.json()));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/lesson/2.3.6`);
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  assert.ok(await page.locator('.mobile-tab-bar').isVisible(), 'Expected the mobile bottom tab bar');
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(horizontalOverflow <= 1, `Mobile layout overflows by ${horizontalOverflow}px`);
  const bottomNav = page.locator('.mobile-tab-bar');
  assert.equal(await bottomNav.getByRole('button', { name: 'Log out' }).count(), 0);
  await bottomNav.getByRole('button', { name: 'Continue' }).click();
  await page.waitForURL(`${baseURL}/continue`);
  await page.getByTestId('continue-widget').waitFor();
  assert.equal(await bottomNav.locator('[aria-current="page"]').textContent(), 'Continue');
  await bottomNav.getByRole('button', { name: 'Search' }).click();
  await page.waitForURL(`${baseURL}/search`);
  await page.locator('#lesson-search').waitFor();
  assert.equal(await bottomNav.locator('[aria-current="page"]').textContent(), 'Search');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseURL}/`);
  assert.equal(await page.getByRole('tab', { name: 'Unit view' }).count(), 0);
  assert.equal(await page.locator('.unit-grid').count(), 1);
  assert.equal(await page.locator('.unit-grid.list-view').count(), 0);
  await page.locator('.header-search input').fill('derivative');
  await page.waitForURL(/\/search\?q=derivative/);
  await page.locator('.lesson-card').first().waitFor();
  assert.ok(await page.locator('.lesson-card').count() > 0);
  await page.getByRole('tab', { name: 'List view' }).click();
  assert.equal(await page.locator('.lesson-grid.list-view').count(), 1);

  const guest = await browser.newPage();
  guest.on('pageerror', (error) => pageErrors.push(error.message));
  try {
    await guest.goto(`${baseURL}/lesson/1.1.5`);
    assert.equal(await guest.getByRole('button', { name: 'Log in' }).locator('svg').count(), 1);
    const guestRateInput = guest.locator('input[type="number"][min="0.1"][max="3"]');
    await guestRateInput.fill('1.4');
    await guestRateInput.press('Enter');
    await expectVideoRate(guest, 1.4);
    assert.equal(await guest.evaluate(() => localStorage.getItem('study-maths.playbackRate')), '1.4');
    await guest.goto(`${baseURL}/lesson/1.1.11`);
    await expectVideoRate(guest, 1.4);
    await guest.reload();
    await expectVideoRate(guest, 1.4);
  } finally {
    await guest.close();
  }

  assert.deepEqual(pageErrors, []);
  console.log(`Browser smoke test passed: account ${email}, Desmos calculators, local 3x account preference and guest browser preference persisted.`);
} finally {
  await browser.close();
}
