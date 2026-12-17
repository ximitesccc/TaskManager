const { chromium } = require('playwright');
const { APP_URL, outPath } = require('./helpers');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.addInitScript(() => {
    window.__calls = [];
    window.__back = [];
    window.__thermalStatus = 0;
    window.__boostDelay = 700;
    window.__boostFail = false;
    window.__boostMethod = 'shizuku';
    const MB = 1024 * 1024;
    const GB = MB * 1024;
    const json = o => JSON.stringify(o);
    const autoGames = [
      { pkg: 'com.game.star', label: '星际先锋', game: true, system: false },
      { pkg: 'com.game.tank', label: '钢铁防线', game: true, system: false }
    ];
    const extraApps = [
      { pkg: 'com.native.browser', label: '浏览器', game: false, system: false },
      { pkg: 'com.native.music', label: '音乐', game: false, system: false },
      { pkg: 'com.native.maps', label: '地图', game: false, system: false }
    ];
    const allApps = autoGames.concat(extraApps);
    const pinned = new Set();
    let boost = null;
    const thermalLabels = ['正常', '轻度', '中度', '严重', '危急', '紧急', '即将关机'];
    window.AndroidSystem = {
      getSystem() {
        const status = window.__thermalStatus;
        return json({
          timestamp: Date.now(),
          device: { model: '22081212C', manufacturer: 'Xiaomi', android: '15', sdk: 35, uptimeSec: 98765, cores: 8 },
          cpu: { usage: 18.2, cores: [12, 31, 17, 8, 22, 5, 39, 14], count: 8 },
          memory: { total: 12 * GB, used: 7.1 * GB, available: 4.9 * GB, cached: 2.4 * GB, swapTotal: 4 * GB, swapFree: 3.7 * GB },
          storage: { total: 256 * GB, used: 152 * GB, free: 104 * GB, path: '/data' },
          battery: { level: 64, charging: false, temperature: 30.6, voltage: 4102, health: 2, status: 3 },
          thermal: { status: status, label: thermalLabels[status] || '正常' },
          network: { type: 'wifi', rxRate: 1024, txRate: 2048, rxTotal: 2 * GB, txTotal: 100 * MB, downKbps: 1000, upKbps: 2000 }
        });
      },
      getProcesses() { return json({ usageAccess: false, restricted: true, realCount: 0, processes: [] }); },
      getAppHistory() { return json({ usageAccess: false, periodHours: 24, apps: [] }); },
      getStartup() { return json({ supported: false, startup: [] }); },
      getIcon() { return ''; },
      getGames() {
        const games = autoGames.map(game => ({ pkg: game.pkg, label: game.label, pinned: false, detected: true }));
        pinned.forEach(pkg => {
          const app = allApps.find(item => item.pkg === pkg);
          if (app) games.push({ pkg: app.pkg, label: app.label, pinned: true, detected: false });
        });
        return json({ games: games });
      },
      getLaunchableApps() {
        return json({ apps: allApps.map(app => ({ pkg: app.pkg, label: app.label, system: app.system, game: app.game })) });
      },
      setPinnedGame(pkg, isPinned) {
        if (!allApps.some(app => app.pkg === pkg)) return json({ ok: false, message: '没有这个应用' });
        if (isPinned) pinned.add(pkg); else pinned.delete(pkg);
        window.__pinned = Array.from(pinned);
        return json({ ok: true, pinned: !!isPinned });
      },
      launchApp(pkg) {
        window.__calls.push(['launchApp', pkg, Date.now()]);
        return json({ ok: true });
      },
      startGameBoost() {
        window.__calls.push(['startGameBoost', Date.now()]);
        if (boost) return json({ running: true, started: false });
        boost = { until: Date.now() + window.__boostDelay };
        return json({ running: true, started: true });
      },
      pollGameBoost() {
        if (!boost) return json({ running: false, ready: false });
        if (Date.now() < boost.until) return json({ running: true, ready: false });
        const result = window.__boostFail
          ? { ok: false, message: '模拟加速失败' }
          : { ok: true, freedBytes: 950 * MB, method: window.__boostMethod, message: '模拟加速完成' };
        boost = null;
        return json({ running: false, ready: true, result: result });
      },
      killProcess() { return json({ ok: true }); },
      openAppDetails() { return true; },
      openUsageAccessSettings() { return true; },
      setSystemBars() { },
      setBackIntercept(enabled) { window.__back.push(!!enabled); }
    };
  });
  await page.goto(APP_URL);
  await page.waitForTimeout(1200);
  await page.locator('[data-action="nav"][data-page="games"]').last().click();
  await page.waitForFunction(() => document.querySelectorAll('.game-card-main').length === 2, null, { timeout: 4000 });
  console.log('cards:', await page.locator('.game-card-main').count(), 'channel:', await page.locator('#gameChannelValue').innerText());

  await page.locator('#gameModeSwitch').click();
  await page.waitForTimeout(250);
  console.log('mode on:', await page.locator('#gameModeSwitch').evaluate(el => el.classList.contains('on')));

  await page.locator('#gameBoostBtn').click();
  await page.waitForFunction(() => document.getElementById('gameBoostBtn').disabled, null, { timeout: 1000 });
  console.log('busy label:', await page.locator('#gameBoostLabel').innerText());
  const responsive = await page.evaluate(() => new Promise(resolve => {
    const start = performance.now();
    setTimeout(() => resolve(Math.round(performance.now() - start)), 30);
  }));
  console.log('JS responsive while boosting (ms):', responsive);
  await page.waitForFunction(() => !document.getElementById('gameBoostBtn').disabled, null, { timeout: 5000 });
  await page.waitForTimeout(150);
  console.log('boost toast:', await page.locator('#toast').innerText());
  console.log('hero sub:', await page.locator('#gameHeroSub').innerText());

  await page.evaluate(() => { window.__thermalStatus = 3; });
  await page.waitForTimeout(1400);
  console.log('thermal:', await page.locator('#gameThermalValue').innerText(),
    'bad:', await page.locator('#gameThermalValue').evaluate(el => el.classList.contains('bad')));
  await page.screenshot({ path: outPath('ui-games-native.png') });

  await page.evaluate(() => { window.__calls = []; window.__boostDelay = 350; });
  await page.locator('.game-card-main', { hasText: '星际先锋' }).click();
  await page.waitForFunction(() => window.__calls.some(call => call[0] === 'launchApp'), null, { timeout: 5000 });
  const calls = await page.evaluate(() => window.__calls.map(call => [call[0], call[1] || '']));
  console.log('launch calls:', JSON.stringify(calls));
  console.log('boost before launch:', calls.findIndex(c => c[0] === 'startGameBoost') < calls.findIndex(c => c[0] === 'launchApp'));

  await page.locator('.section-actions [data-action="open-add-game"]').click();
  await page.waitForSelector('.candidate-row');
  await page.locator('#gameAppSearch').fill('不存在');
  await page.waitForTimeout(150);
  console.log('search empty state visible:', await page.locator('#gameCandidateNone').isVisible());
  await page.locator('#gameAppSearch').fill('音乐');
  await page.waitForTimeout(150);
  console.log('candidates visible:', await page.locator('.candidate-row:not(.hidden)').count());
  await page.locator('.candidate-row:not(.hidden)').first().click();
  await page.waitForFunction(() => document.querySelectorAll('.game-card-main').length === 3, null, { timeout: 3000 });
  console.log('cards after add:', await page.locator('.game-card-main').count());
  const musicCard = page.locator('.game-card', { hasText: '音乐' });
  await musicCard.locator('.game-card-remove').click();
  await page.waitForFunction(() => document.querySelectorAll('.game-card-main').length === 2, null, { timeout: 3000 });
  console.log('cards after remove:', await page.locator('.game-card-main').count());

  await page.evaluate(() => { window.__boostFail = true; window.__boostDelay = 300; });
  await page.locator('#gameBoostBtn').click();
  await page.waitForFunction(() => document.getElementById('toast').textContent.includes('模拟加速失败'), null, { timeout: 4000 });
  console.log('failure toast:', await page.locator('#toast').innerText());
  console.log('button enabled after failure:', await page.locator('#gameBoostBtn').isEnabled());

  await page.locator('#gameModeSwitch').click();
  await page.waitForTimeout(250);
  console.log('mode off:', await page.locator('#gameModeSwitch').evaluate(el => !el.classList.contains('on')));
  await page.evaluate(() => { window.__calls = []; window.__boostFail = false; });
  await page.locator('.game-card-main', { hasText: '星际先锋' }).click();
  await page.waitForFunction(() => window.__calls.some(call => call[0] === 'launchApp'), null, { timeout: 3000 });
  const offCalls = await page.evaluate(() => window.__calls.map(call => call[0]));
  console.log('mode off launch calls:', JSON.stringify(offCalls));
  console.log('mode off skipped boost:', offCalls.indexOf('startGameBoost') === -1);
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
