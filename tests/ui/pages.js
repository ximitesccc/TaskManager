const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(APP_URL);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: outPath('ui-processes-light.png') });

  await page.locator('[data-action="nav"][data-page="performance"]').last().click();
  await page.waitForTimeout(1400);
  await page.screenshot({ path: outPath('ui-performance.png') });
  await page.locator('[data-action="open-perf"][data-perf="cpu"]').click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: outPath('ui-performance-cpu.png') });
  await page.locator('[data-action="perf-back"]').click();
  await page.waitForTimeout(200);

  await page.locator('[data-action="nav"][data-page="history"]').last().click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: outPath('ui-history.png') });

  await page.locator('[data-action="nav"][data-page="startup"]').last().click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: outPath('ui-startup.png') });

  await page.locator('[data-action="nav"][data-page="details"]').last().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: outPath('ui-details.png') });

  await page.locator('[data-action="nav"][data-page="processes"]').last().click();
  await page.waitForTimeout(1000);
  await page.locator('.process-row').first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: outPath('ui-process-sheet.png') });
  await page.locator('[data-action="close-sheet"]').click();
  await page.waitForTimeout(250);
  await page.locator('[data-action="open-settings"]').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: outPath('ui-settings.png') });
  await page.locator('[data-action="set-theme"][data-value="dark"]').click();
  await page.waitForTimeout(300);
  await page.locator('[data-action="close-sheet"]').click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: outPath('ui-processes-dark.png') });
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
