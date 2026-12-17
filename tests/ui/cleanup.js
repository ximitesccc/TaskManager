const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(APP_URL);
  await page.waitForTimeout(1000);
  console.log('nav items:', await page.locator('.nav-item').count());
  await page.locator('[data-action="nav"][data-page="cleanup"]').last().click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: outPath('ui-cleanup.png') });
  console.log('free:', await page.locator('#cleanupFree').innerText());
  console.log('channel:', await page.locator('#cleanupChannel').innerText());
  console.log('main label:', await page.locator('#cleanupMainLabel').innerText());
  console.log('own row visible:', await page.locator('#cleanupOwnRow').isVisible());
  console.log('hint:', await page.locator('#cleanupHint').innerText());
  const navFit = await page.evaluate(() => {
    const doc = document.documentElement;
    const labels = Array.from(document.querySelectorAll('.nav-item span')).map(el => ({ text: el.textContent, w: el.scrollWidth, cw: el.clientWidth }));
    return { overflow: doc.scrollWidth > doc.clientWidth, labels };
  });
  console.log('nav fit:', JSON.stringify(navFit));

  await page.locator('#cleanupMainBtn').click();
  await page.waitForFunction(() => document.getElementById('cleanupMainBtn').disabled, null, { timeout: 1000 });
  console.log('busy label:', await page.locator('#cleanupMainLabel').innerText());
  await page.screenshot({ path: outPath('ui-cleanup-busy.png') });
  await page.waitForFunction(() => !document.getElementById('cleanupMainBtn').disabled, null, { timeout: 5000 });
  await page.waitForTimeout(250);
  console.log('toast:', await page.locator('#toast').innerText());
  console.log('sub:', await page.locator('#cleanupSub').innerText());
  console.log('stored freed:', await page.evaluate(() => localStorage.getItem('tm.lastCleanFreed')));
  await page.screenshot({ path: outPath('ui-cleanup-done.png') });

  await page.locator('[data-action="open-storage-settings"]').click();
  await page.waitForTimeout(250);
  console.log('settings toast:', await page.locator('#toast').innerText());

  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: outPath('ui-cleanup-320.png') });
  console.log('320 overflow:', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
