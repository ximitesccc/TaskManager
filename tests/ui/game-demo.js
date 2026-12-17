const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(APP_URL);
  await page.waitForTimeout(1200);
  await page.locator('[data-action="nav"][data-page="games"]').last().click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: outPath('ui-games.png') });
  console.log('nav items:', await page.locator('.nav-item').count());
  console.log('hero memory:', await page.locator('#gameMemoryValue').innerText(), 'thermal:', await page.locator('#gameThermalValue').innerText());
  console.log('game cards:', await page.locator('.game-card-main').count(), 'count:', await page.locator('#gameCount').innerText());
  console.log('mode switch on:', await page.locator('#gameModeSwitch').evaluate(el => el.classList.contains('on')));

  await page.locator('#gameModeSwitch').click();
  await page.waitForTimeout(350);
  console.log('mode switch on after click:', await page.locator('#gameModeSwitch').evaluate(el => el.classList.contains('on')));
  await page.locator('#gameBoostBtn').click();
  await page.waitForFunction(() => document.getElementById('gameBoostBtn').disabled, null, { timeout: 800 });
  console.log('boost busy label:', await page.locator('#gameBoostLabel').innerText());
  await page.screenshot({ path: outPath('ui-games-boosting.png') });
  await page.waitForFunction(() => !document.getElementById('gameBoostBtn').disabled, null, { timeout: 5000 });
  await page.waitForTimeout(150);
  console.log('boost toast:', await page.locator('#toast').innerText());
  console.log('boost sub:', await page.locator('#gameHeroSub').innerText());
  await page.screenshot({ path: outPath('ui-games-boost.png') });
  await page.waitForFunction(() => !document.getElementById('toast').classList.contains('show'), null, { timeout: 4000 });

  await page.locator('.section-actions [data-action="open-add-game"]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: outPath('ui-games-add.png') });
  console.log('candidates:', await page.locator('.candidate-row').count());
  await page.locator('#gameAppSearch').fill('浏览');
  await page.waitForTimeout(200);
  console.log('visible after search:', await page.locator('.candidate-row:not(.hidden)').count());
  await page.locator('.candidate-row:not(.hidden)').first().click();
  await page.waitForTimeout(700);
  console.log('game cards after pin:', await page.locator('.game-card-main').count(), 'count:', await page.locator('#gameCount').innerText());

  const card = page.locator('.game-card', { hasText: '浏览器' });
  await card.locator('.game-card-remove').click();
  await page.waitForTimeout(500);
  console.log('game cards after remove:', await page.locator('.game-card-main').count());

  await page.locator('.game-card-main', { hasText: '星穹远征' }).click();
  await page.waitForFunction(() => document.getElementById('toast').textContent.includes('已模拟启动游戏'), null, { timeout: 5000 });
  console.log('launch toast:', await page.locator('#toast').innerText());
  await page.screenshot({ path: outPath('ui-games-after-launch.png') });
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
