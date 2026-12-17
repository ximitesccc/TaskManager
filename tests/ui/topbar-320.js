const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 320, height: 720 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(APP_URL);
  await page.waitForTimeout(900);
  await page.screenshot({ path: outPath('ui-settings-320.png') });
  const r = await page.evaluate(() => {
    const bar = document.querySelector('.topbar');
    const brand = document.querySelector('.topbar-title-mobile');
    const actions = document.querySelector('.topbar-actions');
    return {
      barW: bar.clientWidth, barSW: bar.scrollWidth,
      brandW: brand.getBoundingClientRect().width, brandSW: brand.scrollWidth,
      actionsW: actions.getBoundingClientRect().width,
      headerOverflow: bar.scrollWidth > bar.clientWidth,
      docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      buttons: actions.querySelectorAll('button').length
    };
  });
  console.log(JSON.stringify(r));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
