import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5055';
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chromePath)) throw new Error('Set CHROME_PATH to a Chrome/Chromium executable.');

const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
const pageErrors = [];
const watch = (page) => page.on('pageerror', (error) => pageErrors.push(error.message));

async function register(page) {
  await page.goto(`${baseURL}/login`);
  await page.getByRole('tab', { name: 'Create account' }).click();
  await page.getByLabel('Email').fill(`pwa-${Date.now()}@example.com`);
  await page.locator('#password').fill('password123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(`${baseURL}/`);
}

async function answerAndQueueOffline(page) {
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  const lesson = await page.evaluate(() => window.StudyMathsOffline.getCachedLesson('1.1.5'));
  const questions = lesson.questions;
  const cards = page.locator('.question-card');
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
  await page.getByRole('button', { name: 'Check answers' }).click();
  await page.getByText('Saved offline. It will sync when you reconnect.').waitFor({ timeout: 30000 });
  assert.equal((await page.evaluate(() => window.StudyMathsOffline.queuedProgress())).length, 1);
}

try {
  const accountContext = await browser.newContext();
  const page = await accountContext.newPage();
  watch(page);
  await register(page);

  const manifest = await page.evaluate(() => fetch('/manifest.webmanifest').then((response) => response.json()));
  assert.deepEqual(manifest.widgets.map((widget) => widget.tag), ['study-progress', 'study-quick-actions']);
  assert.equal(manifest.widgets[0].auth, true);
  assert.equal(manifest.edge_side_panel.preferred_width, 480);
  assert.equal(manifest.shortcuts.length, 4);
  for (const name of ['progress', 'quick-actions']) {
    const template = await page.evaluate((name) => fetch(`/widgets/${name}-template.json`).then((response) => response.json()), name);
    assert.equal(template.type, 'AdaptiveCard');
    assert.ok(template.actions.length > 0);
  }
  const widgetData = await page.evaluate(() => fetch('/api/widgets/progress').then((response) => response.json()));
  assert.ok(widgetData.progressText);
  assert.ok(widgetData.continueText);

  await page.goto(`${baseURL}/curriculum`);
  const lessonLink = page.locator('.lesson-card-link').first();
  await lessonLink.waitFor();
  await lessonLink.click({ button: 'right' });
  await page.getByTestId('context-menu').waitFor();
  assert.equal(await page.getByRole('menuitem', { name: 'Open in new tab' }).count(), 1);
  assert.equal(await page.getByRole('menuitem', { name: 'Copy link' }).count(), 1);
  await page.keyboard.press('Escape');

  await page.goto(`${baseURL}/lesson/1.1.5`);
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => window.StudyMathsOffline.getCachedLesson('1.1.5').then((lesson) => Boolean(lesson?.questions)));
  await page.reload();
  await page.getByRole('heading', { name: 'Practice questions' }).waitFor();
  await accountContext.setOffline(true);
  await page.reload();
  await answerAndQueueOffline(page);
  await accountContext.setOffline(false);
  await page.waitForFunction(async () => {
    const response = await fetch('/api/progress');
    if (!response.ok) return false;
    const data = await response.json();
    return data.progress?.some((item) => item.lessonCode === '1.1.5' && item.status === 'completed');
  }, undefined, { timeout: 30000 });
  await page.waitForFunction(() => window.StudyMathsOffline.queuedProgress().then((items) => items.length === 0), undefined, { timeout: 30000 });
  const progress = await page.evaluate(() => fetch('/api/progress').then((response) => response.json()));
  assert.equal(progress.progress.find((item) => item.lessonCode === '1.1.5')?.status, 'completed');
  await accountContext.close();

  const videoContext = await browser.newContext();
  const videoPage = await videoContext.newPage();
  watch(videoPage);
  await videoPage.goto(`${baseURL}/lesson/1.1.5`);
  const video = videoPage.getByTestId('local-video');
  await video.waitFor({ timeout: 30000 });
  await videoPage.getByRole('button', { name: 'Save for offline' }).click();
  await videoPage.getByText('Saved for offline playback.').waitFor({ timeout: 60000 });
  assert.ok(await videoPage.evaluate(() => window.StudyMathsOffline.getCachedVideo('1.1.5').then((blob) => blob?.size > 0)));
  await videoContext.setOffline(true);
  await videoPage.reload();
  await video.waitFor({ timeout: 30000 });
  await videoPage.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.currentSrc.startsWith('blob:'));
  await video.evaluate((element) => element.play());
  await videoPage.waitForFunction(() => document.querySelector('[data-testid="local-video"]')?.currentTime > 0);
  await videoContext.setOffline(false);
  await videoContext.close();

  assert.deepEqual(pageErrors, []);
  console.log('PWA browser tests passed: manifest/widgets, context menu, offline video, and offline progress sync.');
} finally {
  await browser.close();
}
