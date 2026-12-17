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
  await page.screenshot({ path: outPath('ui-settings-topbar.png') });

  await page.locator('[data-action="open-settings"]').click();
  await page.waitForTimeout(350);
  const sheetText = await page.locator('#sheet').innerText();
  console.log('settings title:', sheetText.includes('设置') && sheetText.includes('基础功能与关于'));
  console.log('about authors:', sheetText.includes('deepseek') && sheetText.includes('ximites'));
  console.log('settings sections:', JSON.stringify(['刷新速度','外观','使用','记住上次页面','减少动画','数据来源','关于'].filter(t => sheetText.includes(t))));
  console.log('more button removed:', await page.locator('[data-action="open-menu"]').count() === 0);
  await page.screenshot({ path: outPath('ui-settings.png') });

  await page.locator('[data-action="set-interval"][data-value="2000"]').click();
  await page.waitForTimeout(200);
  console.log('interval active 2s:', await page.locator('[data-action="set-interval"][data-value="2000"]').evaluate(el => el.classList.contains('active')));
  console.log('interval stored:', await page.evaluate(() => localStorage.getItem('tm.interval')));
  await page.locator('[data-action="set-theme"][data-value="dark"]').click();
  await page.waitForTimeout(250);
  console.log('theme dark:', await page.evaluate(() => document.documentElement.dataset.theme));
  console.log('theme stored:', await page.evaluate(() => localStorage.getItem('tm.theme')));

  await page.locator('[data-action="toggle-remember-page"]').click();
  await page.waitForTimeout(150);
  console.log('remember on:', await page.locator('[data-action="toggle-remember-page"]').evaluate(el => el.classList.contains('on')));
  await page.locator('[data-action="toggle-reduce-motion"]').click();
  await page.waitForTimeout(150);
  console.log('reduce class:', await page.evaluate(() => document.documentElement.classList.contains('reduce-motion')));
  console.log('reduce stored:', await page.evaluate(() => localStorage.getItem('tm.reduceMotion')));
  await page.screenshot({ path: outPath('ui-settings-toggled.png') });
  await page.locator('[data-action="close-sheet"]').click();
  await page.waitForTimeout(200);

  await page.locator('[data-action="nav"][data-page="performance"]').last().click();
  await page.waitForTimeout(350);
  await page.reload();
  await page.waitForTimeout(1300);
  console.log('restored page:', await page.locator('.nav-item.active').innerText());
  console.log('performance visible:', await page.locator('#page-performance').isVisible());
  console.log('reduce persisted after reload:', await page.evaluate(() => document.documentElement.classList.contains('reduce-motion')));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
