const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(APP_URL);
  await page.waitForTimeout(250);
  console.log(await page.evaluate(() => Array.from(document.querySelectorAll('.brand-mark svg path')).map(el => ({ cls: el.closest('.brand-mark').className, count: el.getAnimations().length, dashoffset: getComputedStyle(el).strokeDashoffset }))));
  await page.screenshot({ path: outPath('anim-check.png') });
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
