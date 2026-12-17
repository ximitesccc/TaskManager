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
    const json = o => JSON.stringify(o);
    const startup = [
      { pkg: 'com.chat', label: '聊天', enabled: true, restricted: false, system: false },
      { pkg: 'com.game', label: '游戏', enabled: true, restricted: false, system: false },
      { pkg: 'com.sys', label: '系统界面', enabled: true, restricted: false, system: true }
    ];
    let startupOp = null;
    const cpu = () => ({ usage: 16.4, cores: [12, 31, 17, 8, 22, 5, 39, 14], count: 8 });
    function applyStartup(enable, pkg) {
      const targets = startup.filter(item => {
        if (item.system) return false;
        if (pkg && item.pkg !== pkg) return false;
        return enable ? item.restricted : !item.restricted;
      });
      targets.forEach(item => {
        item.restricted = !enable;
      });
      const packages = new Set(targets.map(item => item.pkg)).size;
      return {
        ok: true,
        action: enable ? 'enable' : 'disable',
        changed: packages,
        failed: 0,
        packages: packages,
        method: 'shizuku',
        message: packages > 0
          ? (enable ? '已恢复 ' : '已限制 ') + packages + ' 个应用的后台自启动'
          : (enable ? '没有可恢复的自启动项' : '没有需要清理的自启动项')
      };
    }
    window.AndroidSystem = {
      getSystem() {
        return json({
          timestamp: Date.now(),
          device: { model: '22081212C', manufacturer: 'Xiaomi', android: '15', sdk: 35, uptimeSec: 123456, cores: 8 },
          cpu: { usage: 16.4, cores: [12, 31, 17, 8, 22, 5, 39, 14], count: 8 },
          memory: { total: 12 * GB, used: 7.1 * GB, available: 4.9 * GB, cached: 2.1 * GB, swapTotal: 4 * GB, swapFree: 3.3 * GB },
          storage: { total: 256 * GB, used: 152 * GB, free: 104 * GB, path: '/data' },
          battery: { level: 64, charging: false, temperature: 30.6, voltage: 4102, health: 2, status: 3 },
          thermal: { status: 0, label: '正常' },
          network: { type: 'wifi', rxRate: 1024, txRate: 2048, rxTotal: 2 * GB, txTotal: 100 * MB, downKbps: 1000, upKbps: 2000 }
        });
      },
      getProcesses() { return json({ usageAccess: false, restricted: true, realCount: 0, processes: [] }); },
      getAppHistory() { return json({ usageAccess: false, periodHours: 24, apps: [] }); },
      getStartup() { return json({ supported: true, startup: startup.map(item => Object.assign({}, item)) }); },
      getIcon() { return ''; },
      killProcess() { return json({ ok: true }); },
      openAppDetails() { return true; },
      openUsageAccessSettings() { return true; },
      setSystemBars() { },
      setBackIntercept(enabled) { window.__back.push(!!enabled); },
      getShizukuStatus() {
        return json({ installed: true, running: true, granted: true, preV11: false, version: 13, uid: 2000 });
      },
      getShizukuSnapshot(withProcesses) {
        return json({ connected: true, running: true, granted: true, uid: 2000, cpu: cpu(), usageAccess: false, realCount: 0, restricted: false, processes: withProcesses ? [] : undefined });
      },
      requestShizukuPermission() { return true; },
      openShizukuManager() { return true; },
      shizukuForceStop() { return json({ ok: true }); },
      startStartupCleanup(enable, pkg) {
        window.__calls.push(['startStartupCleanup', !!enable, pkg || '']);
        if (startupOp) return json({ running: true, started: false });
        startupOp = { until: Date.now() + 500, result: applyStartup(!!enable, pkg || '') };
        return json({ running: true, started: true });
      },
      pollStartupCleanup() {
        if (!startupOp) return json({ running: false, ready: false });
        if (Date.now() < startupOp.until) return json({ running: true, ready: false });
        const result = startupOp.result;
        startupOp = null;
        return json({ running: false, ready: true, result: result });
      }
    };
  });
  await page.goto(APP_URL);
  await page.waitForTimeout(1200);
  await page.locator('[data-action="nav"][data-page="startup"]').last().click();
  await page.waitForFunction(() => document.querySelectorAll('.startup-row').length === 3, null, { timeout: 4000 });
  await page.screenshot({ path: outPath('ui-startup-cleanup.png') });
  const initialSummary = (await page.locator('.startup-summary').innerText()).replace(/\n/g, ' ');
  console.log('summary:', initialSummary);
  console.log('initial AppOps summary:', initialSummary.includes('0 个已限制 · 2 个第三方启动项'));
  console.log('buttons:', await page.locator('.startup-action').count(), 'system row toggles:', await page.locator('.startup-row', { hasText: '系统界面' }).locator('.startup-action').count());

  await page.locator('[data-action="ask-startup-clean"]').click();
  await page.waitForTimeout(150);
  console.log('confirm shown:', await page.locator('.startup-confirm').count() === 1, 'calls before confirm:', JSON.stringify(await page.evaluate(() => window.__calls)));
  await page.screenshot({ path: outPath('ui-startup-confirm.png') });
  await page.locator('[data-action="cancel-startup-clean"]').click();
  await page.waitForTimeout(150);
  console.log('confirm cancelled:', await page.locator('.startup-confirm').count() === 0);
  await page.locator('[data-action="ask-startup-clean"]').click();
  await page.waitForTimeout(100);
  await page.locator('[data-action="confirm-startup-clean"]').click();
  await page.waitForTimeout(200);
  console.log('busy shown:', (await page.locator('.startup-summary').innerText()).replace(/\n/g, ' ').includes('正在处理'));
  await page.waitForFunction(() => !document.querySelector('.startup-busy'), null, { timeout: 5000 });
  await page.waitForTimeout(500);
  console.log('toast after bulk disable:', await page.locator('#toast').innerText());
  const disabledSummary = (await page.locator('.startup-summary').innerText()).replace(/\n/g, ' ');
  console.log('summary after disable:', disabledSummary);
  console.log('disable reflected:', disabledSummary.includes('2 个已限制 · 2 个第三方启动项'));
  console.log('rows after disable:', (await page.locator('#startupContent').innerText()).replace(/\n/g, ' ').slice(0, 220));
  console.log('calls:', JSON.stringify(await page.evaluate(() => window.__calls)));

  await page.locator('[data-action="toggle-startup"][data-pkg="com.chat"]').click();
  await page.waitForFunction(() => !document.querySelector('.startup-busy'), null, { timeout: 5000 });
  await page.waitForTimeout(500);
  console.log('toast after per-app restore:', await page.locator('#toast').innerText());
  const oneSummary = (await page.locator('.startup-summary').innerText()).replace(/\n/g, ' ');
  console.log('summary after per-app restore:', oneSummary);
  console.log('per-app restore reflected:', oneSummary.includes('1 个已限制 · 2 个第三方启动项'));

  await page.locator('[data-action="restore-startup"]').click();
  await page.waitForFunction(() => !document.querySelector('.startup-busy'), null, { timeout: 5000 });
  await page.waitForTimeout(500);
  console.log('toast after restore all:', await page.locator('#toast').innerText());
  const restoredSummary = (await page.locator('.startup-summary').innerText()).replace(/\n/g, ' ');
  console.log('summary after restore all:', restoredSummary);
  console.log('restore all reflected:', restoredSummary.includes('0 个已限制 · 2 个第三方启动项'));

  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: outPath('ui-startup-320.png') });
  console.log('320 overflow:', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
