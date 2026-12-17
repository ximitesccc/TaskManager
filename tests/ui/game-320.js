const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 320, height: 720 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(APP_URL);
  await page.waitForTimeout(1000);
  await page.locator('[data-action="nav"][data-page="games"]').last().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: outPath('ui-games-320.png') });
  const info = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.nav-item')).map(el => ({ text: el.textContent.trim(), w: el.clientWidth, sw: el.scrollWidth, labelW: el.querySelector('span').scrollWidth, labelCW: el.querySelector('span').clientWidth }));
    return { items, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });
  console.log(JSON.stringify(info, null, 2));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
