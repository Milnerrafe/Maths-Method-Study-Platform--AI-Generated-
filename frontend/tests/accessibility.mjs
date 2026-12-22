import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import { existsSync } from 'node:fs';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5055';
const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chromePath)) throw new Error('Set CHROME_PATH to a Chrome/Chromium executable.');

const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext();
const page = await context.newPage();
const pages = [
  ['home', '/'],
  ['curriculum', '/curriculum'],
  ['login', '/login'],
  ['lesson', '/lesson/1.1.5'],
  ['desmos-lesson', '/lesson/2.3.9'],
  ['search', '/search?q=derivative'],
  ['continue', '/continue'],
];
let failures = 0;

try {
  for (const [name, path] of pages) {
    await page.goto(`${baseURL}${path}`, { waitUntil: 'domcontentloaded' });
    if (name === 'desmos-lesson') {
      await page.getByTestId('desmos-calculator').first().waitFor({ timeout: 60000 });
    } else {
      await page.waitForTimeout(500);
    }
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
      .analyze();
    console.log(`\n${name}: ${result.violations.length} violation types`);
    for (const violation of result.violations) {
      failures += violation.nodes.length;
      console.log(`- ${violation.id} (${violation.impact}): ${violation.help}`);
      for (const node of violation.nodes.slice(0, 5)) {
        console.log(`  ${node.target.join(' ')}: ${node.failureSummary?.replace(/\n/g, ' ')}`);
      }
    }
  }
} finally {
  await context.close();
  await browser.close();
}

if (failures) {
  console.error(`\nAccessibility audit found ${failures} violating nodes.`);
  process.exitCode = 1;
} else {
  console.log('\nAccessibility audit passed.');
}
