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
    const MB = 1024 * 1024;
    const GB = MB * 1024;
    const iconSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#1f7a5c"/><text x="24" y="31" font-size="22" text-anchor="middle" fill="white" font-family="sans-serif">A</text></svg>';
    const icon = 'data:image/svg+xml;base64,' + btoa(iconSvg);
    const json = o => JSON.stringify(o);
    window.AndroidSystem = {
      getSystem() {
        const now = Date.now();
        const cores = [12, 31, 17, 8, 22, 5, 39, 14];
        return json({
          timestamp: now,
          device: { model: 'Pixel 8', manufacturer: 'Google', android: '14', sdk: 34, uptimeSec: 123456, cores: 8 },
          cpu: { usage: 17.5, cores, count: 8 },
          memory: { total: 12 * GB, used: 7.1 * GB, available: 4.9 * GB, cached: 2.4 * GB, swapTotal: 4 * GB, swapFree: 3.7 * GB },
          storage: { total: 256 * GB, used: 152 * GB, free: 104 * GB, path: '/data' },
          battery: { level: 64, charging: false, temperature: 30.6, voltage: 4102, health: 2, status: 3 },
          network: { type: 'cellular', rxRate: 240000, txRate: 45000, rxTotal: 2.1 * GB, txTotal: 140 * MB, downKbps: 150000, upKbps: 50000 }
        });
      },
      getProcesses() {
        return json({ usageAccess: false, restricted: true, realCount: 3, processes: [
          { pid: 1001, name: '任务管理器', pkg: 'com.dsh.taskmanager', cmd: 'com.dsh.taskmanager', uid: 10200, cpu: 1.2, memory: 64 * MB, state: '运行', threads: 20, cpuTimeMs: 120000, group: 'app', foreground: true, virtual: false },
          { pid: 900, name: '设置', pkg: 'com.android.settings', cmd: 'com.android.settings', uid: 1000, cpu: 0.4, memory: 88 * MB, state: '休眠', threads: 16, cpuTimeMs: 30000, group: 'background', foreground: false, virtual: false },
          { pid: 120, name: 'surfaceflinger', pkg: '', cmd: '/system/bin/surfaceflinger', uid: 1000, cpu: 0.7, memory: 32 * MB, state: '休眠', threads: 10, cpuTimeMs: 20000, group: 'system', foreground: false, virtual: false }
        ] });
      },
      getAppHistory() { return json({ usageAccess: false, periodHours: 24, apps: [] }); },
      getStartup() { return json({ supported: false, startup: [] }); },
      getIcon(pkg) { return icon; },
      killProcess(pkg, pid) { window.__calls.push(['killProcess', pkg, pid]); return json({ ok: true, message: '已请求结束后台进程' }); },
      openAppDetails(pkg) { window.__calls.push(['openAppDetails', pkg]); return true; },
      openUsageAccessSettings() { window.__calls.push(['openUsageAccessSettings']); return true; },
      setSystemBars(dark) { window.__calls.push(['setSystemBars', dark]); },
      setBackIntercept(enabled) { window.__back.push(!!enabled); }
    };
  });
  await page.goto(APP_URL);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: outPath('ui-native-processes.png') });
  console.log('hasIcon:', await page.locator('.app-icon.has-icon').count(), 'rows:', await page.locator('.process-row').count());
  console.log('notice:', (await page.locator('#processNotice').innerText()).replace(/\n/g, ' '));

  await page.locator('[data-action="nav"][data-page="history"]').last().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: outPath('ui-native-history-permission.png') });
  console.log('history notice:', (await page.locator('#historyNotice').innerText()).replace(/\n/g, ' '));
  await page.locator('[data-action="open-usage-settings"]').click();
  await page.waitForTimeout(100);

  await page.locator('[data-action="nav"][data-page="startup"]').last().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: outPath('ui-native-startup-empty.png') });
  console.log('startup:', (await page.locator('#startupContent').innerText()).replace(/\n/g, ' '));

  await page.locator('[data-action="nav"][data-page="processes"]').last().click();
  await page.waitForTimeout(700);
  const rows = page.locator('#processList .process-row');
  const texts = await rows.allInnerTexts();
  const idxSettings = texts.findIndex(t => t.includes('设置'));
  console.log('settingsRowIndex:', idxSettings);
  await rows.nth(idxSettings).click();
  await page.waitForTimeout(200);
  console.log('killDisabledOwn? later; sheet open:', await page.locator('#sheet').getAttribute('class'));
  await page.screenshot({ path: outPath('ui-native-sheet-settings.png') });
  await page.locator('[data-action="ask-kill"]').click();
  await page.waitForTimeout(150);
  await page.screenshot({ path: outPath('ui-native-confirm-kill.png') });
  await page.locator('[data-action="confirm-kill"]').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: outPath('ui-native-after-kill.png') });
  console.log('toast:', await page.locator('#toast').innerText());

  const texts2 = await page.locator('#processList .process-row').allInnerTexts();
  const idxOwn = texts2.findIndex(t => t.includes('任务管理器'));
  await page.locator('#processList .process-row').nth(idxOwn).click();
  await page.waitForTimeout(200);
  console.log('own kill disabled:', await page.locator('[data-action="ask-kill"]').isDisabled());
  await page.screenshot({ path: outPath('ui-native-own-sheet.png') });
  const handled = await page.evaluate(() => window.__handleBack());
  console.log('back handled:', handled, 'sheet class after back:', await page.locator('#sheet').getAttribute('class'));
  console.log('calls:', JSON.stringify(await page.evaluate(() => window.__calls)));
  console.log('back:', JSON.stringify(await page.evaluate(() => window.__back)));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
