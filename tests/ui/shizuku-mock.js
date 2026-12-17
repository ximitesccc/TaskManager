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
    window.__shizukuState = { installed: true, running: false, granted: false, preV11: false, version: 13, uid: 2000 };
    const MB = 1024 * 1024;
    const GB = MB * 1024;
    const iconSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#1f7a5c"/><text x="24" y="31" font-size="22" text-anchor="middle" fill="white" font-family="sans-serif">A</text></svg>';
    const icon = 'data:image/svg+xml;base64,' + btoa(iconSvg);
    const json = o => JSON.stringify(o);
    const shizukuProcs = [
      { pid: 345, name: '任务管理器', pkg: 'com.dsh.taskmanager', cmd: 'com.dsh.taskmanager', uid: 10177, cpu: 1.2, memory: 285 * MB, state: '运行', threads: 22, cpuTimeMs: 120000, group: 'app', foreground: true, virtual: false },
      { pid: 2201, name: '微信', pkg: 'com.tencent.mm', cmd: 'com.tencent.mm', uid: 10200, cpu: 4.8, memory: 612 * MB, state: '休眠', threads: 64, cpuTimeMs: 360000, group: 'background', foreground: false, virtual: false },
      { pid: 900, name: '设置', pkg: 'com.android.settings', cmd: 'com.android.settings', uid: 1000, cpu: 0.4, memory: 88 * MB, state: '休眠', threads: 16, cpuTimeMs: 30000, group: 'background', foreground: false, virtual: false },
      { pid: 1021, name: 'system_server', pkg: '', cmd: 'system_server', uid: 1000, cpu: 3.2, memory: 236 * MB, state: '休眠', threads: 87, cpuTimeMs: 121000, group: 'system', foreground: false, virtual: false },
      { pid: 812, name: 'surfaceflinger', pkg: '', cmd: '/system/bin/surfaceflinger', uid: 1000, cpu: 1.8, memory: 52 * MB, state: '休眠', threads: 14, cpuTimeMs: 66000, group: 'system', foreground: false, virtual: false },
      { pid: 410, name: 'logd', pkg: '', cmd: '/system/bin/logd', uid: 1036, cpu: 0.2, memory: 18 * MB, state: '休眠', threads: 8, cpuTimeMs: 12000, group: 'system', foreground: false, virtual: false }
    ];
    const nativeProcs = [
      { pid: 345, name: '任务管理器', pkg: 'com.dsh.taskmanager', cmd: 'com.dsh.taskmanager', uid: 10177, cpu: 0, memory: 285 * MB, state: '运行', threads: 22, cpuTimeMs: 120000, group: 'app', foreground: true, virtual: false }
    ];
    const cpu = () => ({ usage: 23.4, cores: [12, 31, 17, 8, 22, 5, 39, 14], count: 8 });
    let mockCleanup = null;
    window.AndroidSystem = {
      getSystem() {
        return json({
          timestamp: Date.now(),
          device: { model: '22081212C', manufacturer: 'Xiaomi', android: '15', sdk: 35, uptimeSec: 98765, cores: 8 },
          cpu: { usage: -1, cores: [-1, -1, -1, -1, -1, -1, -1, -1], count: 8 },
          memory: { total: 10.9 * GB, used: 7.7 * GB, available: 3.2 * GB, cached: 2.1 * GB, swapTotal: 4 * GB, swapFree: 3.3 * GB },
          storage: { total: 224 * GB, used: 194 * GB, free: 30 * GB, path: '/data' },
          battery: { level: 72, charging: true, temperature: 31.2, voltage: 4200, health: 2, status: 2 },
          network: { type: 'wifi', rxRate: 123 * 1024, txRate: 8.2 * MB, rxTotal: 2.1 * GB, txTotal: 140 * MB, downKbps: 866000, upKbps: 433000 }
        });
      },
      getProcesses() {
        return json({ usageAccess: false, restricted: true, realCount: 1, processes: nativeProcs });
      },
      getAppHistory() { return json({ usageAccess: false, periodHours: 24, apps: [] }); },
      getStartup() { return json({ supported: false, startup: [] }); },
      getIcon(pkg) { return icon; },
      killProcess(pkg, pid) { window.__calls.push(['killProcess', pkg, pid]); return json({ ok: true, message: '已请求结束后台进程' }); },
      openAppDetails(pkg) { window.__calls.push(['openAppDetails', pkg]); return true; },
      openUsageAccessSettings() { window.__calls.push(['openUsageAccessSettings']); return true; },
      setSystemBars(dark) { window.__calls.push(['setSystemBars', dark]); },
      setBackIntercept(enabled) { window.__back.push(!!enabled); },
      getShizukuStatus() {
        const s = window.__shizukuState;
        return json({ installed: s.installed, running: s.running, granted: s.running && s.granted, preV11: s.preV11, version: s.running ? s.version : -1, uid: s.running && s.granted ? s.uid : -1 });
      },
      requestShizukuPermission() { window.__calls.push(['requestShizukuPermission']); return true; },
      openShizukuManager() { window.__calls.push(['openShizukuManager']); return true; },
      getShizukuSnapshot(withProcesses) {
        const s = window.__shizukuState;
        if (!s.running || !s.granted) return json({ connected: false, running: s.running, granted: false });
        const o = { connected: true, running: true, granted: true, uid: s.uid, cpu: cpu(), usageAccess: false, realCount: shizukuProcs.length, restricted: false };
        if (withProcesses) o.processes = shizukuProcs;
        return json(o);
      },
      shizukuForceStop(pkg) {
        window.__calls.push(['shizukuForceStop', pkg]);
        return json({ ok: true, message: '已通过 Shizuku 强制停止' });
      },
      startStorageCleanup(allApps) {
        window.__calls.push(['startStorageCleanup', !!allApps]);
        if (mockCleanup) return json({ running: true, started: false });
        mockCleanup = { allApps: !!allApps, until: Date.now() + 500 };
        return json({ running: true, started: true });
      },
      pollStorageCleanup() {
        if (!mockCleanup) return json({ running: false, ready: false });
        if (Date.now() < mockCleanup.until) return json({ running: true, ready: false });
        const allApps = mockCleanup.allApps;
        mockCleanup = null;
        return json({
          running: false, ready: true,
          result: {
            ok: true,
            before: 30 * GB, after: 30.5 * GB,
            freedBytes: 520 * MB, ownFreedBytes: 32 * MB,
            mode: allApps ? 'all' : 'own',
            method: allApps ? 'shizuku' : 'own',
            message: allApps ? '已清理所有应用缓存' : '已清理本应用缓存'
          }
        });
      },
      openStorageSettings() {
        window.__calls.push(['openStorageSettings']);
        return true;
      }
    };
    window.__back = [];
  });
  await page.goto(APP_URL);
  await page.waitForTimeout(1600);
  console.log('initial notice:', (await page.locator('#processNotice').innerText()).replace(/\n/g, ' '));
  await page.screenshot({ path: outPath('ui-shizuku-cta.png') });

  await page.locator('#processNotice [data-action="open-shizuku"]').click();
  await page.waitForTimeout(500);
  console.log('not-running sheet:', (await page.locator('#sheet').innerText()).replace(/\n/g, ' ').slice(0, 200));
  await page.screenshot({ path: outPath('ui-shizuku-not-running.png') });
  await page.locator('[data-action="open-shizuku-manager"]').click();

  await page.evaluate(() => { window.__shizukuState.running = true; });
  await page.locator('[data-action="refresh-shizuku"]').click();
  await page.waitForTimeout(700);
  console.log('waiting sheet:', (await page.locator('#sheet').innerText()).replace(/\n/g, ' ').slice(0, 200));
  await page.screenshot({ path: outPath('ui-shizuku-waiting.png') });
  await page.locator('[data-action="request-shizuku"]').click();

  await page.evaluate(() => { window.__shizukuState.granted = true; });
  await page.waitForTimeout(2600);
  console.log('granted sheet:', (await page.locator('#sheet').innerText()).replace(/\n/g, ' ').slice(0, 220));
  await page.screenshot({ path: outPath('ui-shizuku-granted.png') });
  await page.locator('[data-action="close-sheet"]').click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: outPath('ui-shizuku-processes.png') });
  console.log('after shizuku notice:', (await page.locator('#processNotice').innerText()).replace(/\n/g, ' '));
  console.log('cpu summary:', await page.locator('#processSummary .stat-value').first().innerText());
  console.log('rows:', await page.locator('#processList .process-row').count());

  await page.locator('[data-action="open-settings"]').click();
  await page.waitForTimeout(500);
  console.log('settings:', (await page.locator('#sheet').innerText()).replace(/\n/g, ' ').slice(-220));
  await page.screenshot({ path: outPath('ui-shizuku-menu.png') });
  await page.locator('#sheet [data-action="close-sheet"]').click();
  await page.waitForTimeout(200);

  await page.locator('[data-action="nav"][data-page="details"]').last().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: outPath('ui-shizuku-details.png') });
  console.log('detail rows:', await page.locator('#detailList .process-row').count());
  const wechat = page.locator('#detailList .process-row', { hasText: '微信' });
  await wechat.click();
  await page.waitForTimeout(300);
  console.log('wechat sheet:', (await page.locator('#sheet').innerText()).replace(/\n/g, ' ').slice(0, 220));
  await page.screenshot({ path: outPath('ui-shizuku-wechat.png') });
  await page.locator('[data-action="ask-kill"]').click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: outPath('ui-shizuku-confirm.png') });
  await page.locator('[data-action="confirm-kill"]').click();
  await page.waitForTimeout(800);
  console.log('toast:', await page.locator('#toast').innerText());
  console.log('calls:', JSON.stringify(await page.evaluate(() => window.__calls)));

  if (await page.locator('#sheet.open').count()) {
    await page.locator('#sheet [data-action="close-sheet"]').click();
    await page.waitForTimeout(250);
  }
  await page.locator('[data-action="nav"][data-page="cleanup"]').last().click();
  await page.waitForTimeout(900);
  console.log('cleanup channel:', await page.locator('#cleanupChannel').innerText());
  console.log('cleanup main label:', await page.locator('#cleanupMainLabel').innerText());
  console.log('own cleanup row visible:', await page.locator('#cleanupOwnRow').isVisible());
  await page.waitForFunction(() => !document.getElementById('toast').classList.contains('show'), null, { timeout: 4500 });
  await page.screenshot({ path: outPath('ui-cleanup-shizuku.png') });
  await page.locator('#cleanupMainBtn').click();
  await page.waitForFunction(() => document.getElementById('cleanupMainBtn').disabled, null, { timeout: 1000 });
  await page.waitForFunction(() => !document.getElementById('cleanupMainBtn').disabled, null, { timeout: 5000 });
  await page.waitForTimeout(250);
  console.log('cleanup toast:', await page.locator('#toast').innerText());
  await page.locator('[data-action="open-storage-settings"]').click();
  await page.waitForTimeout(200);
  console.log('cleanup calls:', JSON.stringify(await page.evaluate(() => window.__calls.filter(call => String(call[0]).toLowerCase().includes('cleanup') || call[0] === 'openStorageSettings'))));
  console.log('errors:', JSON.stringify(errors, null, 2));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
