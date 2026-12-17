(function () {
    'use strict';

    const OWN_PACKAGE = 'com.dsh.taskmanager';
    const APP_VERSION = '1.2.4';
    const NATIVE = !!(window.AndroidSystem && typeof window.AndroidSystem.getSystem === 'function');
    const KB = 1024;
    const MB = KB * 1024;
    const GB = MB * 1024;
    const TB = GB * 1024;
    const HISTORY_LIMIT = 60;
    const PAGES = [
        { id: 'processes', label: '进程', railLabel: '进程', title: '进程', icon: 'processes' },
        { id: 'performance', label: '性能', railLabel: '性能', title: '性能', icon: 'performance' },
        { id: 'games', label: '游戏', railLabel: '游戏模式', title: '游戏模式', icon: 'gamepad' },
        { id: 'cleanup', label: '清理', railLabel: '空间清理', title: '空间清理', icon: 'clean' },
        { id: 'history', label: '应用历史', railLabel: '应用历史记录', title: '应用历史记录', icon: 'history' },
        { id: 'startup', label: '启动', railLabel: '启动', title: '启动', icon: 'startup' },
        { id: 'details', label: '详细信息', railLabel: '详细信息', title: '详细信息', icon: 'details' }
    ];

    const ICON_PATHS = {
        processes: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
        performance: '<path d="M3 12h4l2.6-7 5 14 2.4-7H21"/>',
        gamepad: '<path d="M7.5 8.5h9a4 4 0 0 1 3.9 3.1l1.1 5.2a2.4 2.4 0 0 1-4.3 1.9L15.7 17H8.3l-1.5 1.7a2.4 2.4 0 0 1-4.3-1.9l1.1-5.2A4 4 0 0 1 7.5 8.5Z"/><path d="M8 11.5v3M6.5 13h3M15.2 12h.01M17.3 14h.01"/>',
        clean: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>',
        history: '<path d="M3.2 12a8.8 8.8 0 1 0 2.6-6.3"/><path d="M3.2 4.2v4.6h4.6"/><path d="M12 7.5V12l3 1.8"/>',
        startup: '<path d="M12 20V5"/><path d="m6.5 10.5 5.5-5.5 5.5 5.5"/><path d="M5 20h14"/>',
        details: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
        close: '<path d="M6 6l12 12M18 6 6 18"/>',
        more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
        refresh: '<path d="M20 11a8 8 0 0 0-14.1-4.1L4 8.5"/><path d="M4 4.5v4h4"/><path d="M4 13a8 8 0 0 0 14.1 4.1L20 15.5"/><path d="M20 19.5v-4h-4"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
        pause: '<rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
        play: '<path d="M8 5.2 19 12 8 18.8Z" fill="currentColor" stroke="none"/>',
        chevronDown: '<path d="m6 9 6 6 6-6"/>',
        chevronLeft: '<path d="m15 5-7 7 7 7"/>',
        arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
        arrowDown: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
        memory: '<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M8 7V4M12 7V4M16 7V4M8 20v-3M12 20v-3M16 20v-3"/>',
        storage: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
        network: '<path d="M3 9.5a14 14 0 0 1 18 0"/><path d="M6.2 13a9 9 0 0 1 11.6 0"/><path d="M9.3 16.4a4.4 4.4 0 0 1 5.4 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>',
        battery: '<rect x="3" y="8" width="15" height="9" rx="2"/><path d="M21 11v3"/><rect x="6" y="11" width="6" height="3" rx="1" fill="currentColor" stroke="none"/>',
        phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 5.5h2"/><path d="M10.5 18.5h3"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/>',
        warning: '<path d="M12 3.5 22 20H2Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>',
        external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"/>',
        stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
        bolt: '<path d="M13 2.5 4.5 13.5H11L10 21.5l8.5-11H12Z"/>',
        apps: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'
    };

    const BRAND_SVG = ''
        + '<svg viewBox="0 0 40 40" aria-hidden="true">'
        + '<rect width="40" height="40" rx="10" fill="#0B6FCE"/>'
        + '<path d="M8 22h6l3.2-9 4.6 14 3.3-7H32" fill="none" stroke="#fff" '
        + 'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
        + '</svg>';

    function svgIcon(name, cls) {
        const path = ICON_PATHS[name] || '';
        return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" '
            + 'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
            + 'stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
    }

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function clamp(value, min, max) {
        if (!isFinite(value)) return min;
        return Math.max(min, Math.min(max, value));
    }

    function trimNumber(value, digits) {
        return value.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
    }

    function fmtBytes(value, digits) {
        if (value == null || !isFinite(value) || value < 0) return '—';
        if (value < 1024) return Math.round(value) + ' B';
        const units = ['KB', 'MB', 'GB', 'TB'];
        let n = value;
        let i = -1;
        do {
            n /= 1024;
            i++;
        } while (n >= 1024 && i < units.length - 1);
        const d = digits == null ? 1 : digits;
        const useDigits = n >= 100 ? 0 : (n >= 10 ? Math.min(d, 1) : d);
        return trimNumber(n, useDigits) + ' ' + units[i];
    }

    function fmtRate(bytesPerSecond) {
        if (bytesPerSecond == null || !isFinite(bytesPerSecond) || bytesPerSecond <= 0) {
            return '0 B/s';
        }
        return fmtBytes(bytesPerSecond, 1) + '/s';
    }

    function fmtPercent(value) {
        if (value == null || !isFinite(value) || value < 0) return '—';
        if (value >= 10) return Math.round(value) + '%';
        return trimNumber(Math.round(value * 10) / 10, 1) + '%';
    }

    function fmtDuration(ms) {
        if (ms == null || !isFinite(ms) || ms <= 0) return '0 秒';
        let s = Math.round(ms / 1000);
        if (s < 60) return s + ' 秒';
        const m = Math.floor(s / 60);
        const sec = s % 60;
        if (m < 60) return sec ? m + ' 分 ' + sec + ' 秒' : m + ' 分钟';
        const h = Math.floor(m / 60);
        const min = m % 60;
        if (h < 24) return min ? h + ' 小时 ' + min + ' 分' : h + ' 小时';
        const d = Math.floor(h / 24);
        const hh = h % 24;
        return hh ? d + ' 天 ' + hh + ' 小时' : d + ' 天';
    }

    function fmtUptime(sec) {
        if (sec == null || !isFinite(sec) || sec < 0) return '—';
        if (sec < 60) return '不到 1 分钟';
        return fmtDuration(sec * 1000);
    }

    function fmtUptimeShort(sec) {
        if (sec == null || !isFinite(sec) || sec < 0) return '—';
        if (sec < 60) return '刚启动';
        const m = Math.floor(sec / 60);
        if (m < 60) return m + ' 分钟';
        const h = Math.floor(m / 60);
        if (h < 24) return h + ' 小时';
        return Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小时';
    }

    function fmtKbps(kbps) {
        if (kbps == null || !isFinite(kbps) || kbps <= 0) return '—';
        if (kbps >= 1000) return trimNumber(kbps / 1000, 1) + ' Mbps';
        return Math.round(kbps) + ' Kbps';
    }

    function fmtClockDate(ms) {
        const date = new Date(ms);
        if (!isFinite(date.getTime())) return '—';
        const now = new Date();
        const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
        const diff = Math.round((dayStart - dateStart) / 86400000);
        let day;
        if (diff === 0) day = '今天';
        else if (diff === 1) day = '昨天';
        else day = (date.getMonth() + 1) + '/' + date.getDate();
        const hh = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        return day + ' ' + hh + ':' + mm;
    }

    function formatAgo(ms) {
        if (ms == null || !isFinite(ms) || ms < 0) return '刚刚';
        const seconds = Math.floor(ms / 1000);
        if (seconds < 60) return '刚刚';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return minutes + ' 分钟前';
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return hours + ' 小时前';
        return Math.floor(hours / 24) + ' 天前';
    }

    function networkLabel(type) {
        switch (type) {
            case 'wifi':
                return 'Wi-Fi';
            case 'cellular':
                return '移动网络';
            case 'ethernet':
                return '以太网';
            case 'vpn':
                return 'VPN';
            case 'bluetooth':
                return '蓝牙';
            case 'other':
                return '其他';
            case 'none':
                return '未连接';
            default:
                return '—';
        }
    }

    function healthLabel(value) {
        switch (value) {
            case 2:
                return '良好';
            case 3:
                return '过热';
            case 4:
                return '损坏';
            case 5:
                return '过压';
            case 6:
                return '故障';
            case 7:
                return '过冷';
            default:
                return '未知';
        }
    }

    function average(list) {
        if (!list || !list.length) return null;
        let sum = 0;
        let count = 0;
        for (let i = 0; i < list.length; i++) {
            if (isFinite(list[i])) {
                sum += list[i];
                count++;
            }
        }
        return count ? sum / count : null;
    }

    function hashString(text) {
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            hash = ((hash * 31) + text.charCodeAt(i)) >>> 0;
        }
        return hash;
    }

    function monogram(name) {
        const text = String(name == null ? '?' : name).trim();
        const chars = Array.from(text);
        const letter = (chars.length ? chars[0] : '?').toUpperCase();
        const hues = [205, 265, 153, 27, 342, 181, 231, 12];
        return {
            char: letter,
            color: 'hsl(' + hues[hashString(text) % hues.length] + ' 45% 42%)'
        };
    }

    function cssVar(name) {
        const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return value || '#4cc2ff';
    }

    function themeColors() {
        return {
            accent: cssVar('--accent'),
            green: cssVar('--green'),
            amber: cssVar('--amber'),
            red: cssVar('--red'),
            violet: cssVar('--violet')
        };
    }

    function getStored(key, fallback) {
        try {
            const value = window.localStorage.getItem(key);
            return value == null ? fallback : value;
        } catch (e) {
            return fallback;
        }
    }

    function setStored(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (e) {
            // localStorage 不可用时静默降级。
        }
    }

    function selectedProcess() {
        if (!state.selectedKey) return null;
        for (let i = 0; i < state.processes.length; i++) {
            if (procKey(state.processes[i]) === state.selectedKey) return state.processes[i];
        }
        return null;
    }

    function procKey(p) {
        return String(p.pid == null ? 0 : p.pid) + '|' + String(p.pkg || '');
    }

    function currentPage() {
        for (let i = 0; i < PAGES.length; i++) {
            if (PAGES[i].id === state.page) return PAGES[i];
        }
        return PAGES[0];
    }

    function pushLimited(array, value) {
        if (value == null || !isFinite(value)) return;
        array.push(value);
        if (array.length > HISTORY_LIMIT) array.shift();
    }

    function niceMax(value) {
        if (!isFinite(value) || value <= 0) return 1;
        const exp = Math.pow(10, Math.floor(Math.log10(value)));
        const fraction = value / exp;
        let nice;
        if (fraction <= 1) nice = 1;
        else if (fraction <= 2) nice = 2;
        else if (fraction <= 5) nice = 5;
        else nice = 10;
        return nice * exp;
    }

    const el = {};
    const iconCache = new Map();
    const iconLoading = new Set();
    const iconFailed = new Set();
    const iconQueue = [];
    let iconActive = 0;
    const iconObserver = ('IntersectionObserver' in window)
        ? new IntersectionObserver(function (entries) {
            for (let i = 0; i < entries.length; i++) {
                if (!entries[i].isIntersecting) continue;
                const target = entries[i].target;
                iconObserver.unobserve(target);
                queueIcon(target.dataset.pkg);
            }
        }, { rootMargin: '90px 0px' })
        : null;

    const state = {
        page: 'processes',
        rememberPage: getStored('tm.rememberPage', '0') === '1',
        reduceMotion: getStored('tm.reduceMotion', '0') === '1',
        theme: ['auto', 'dark', 'light'].indexOf(getStored('tm.theme', 'auto')) >= 0
            ? getStored('tm.theme', 'auto') : 'auto',
        interval: [1000, 2000, 5000].indexOf(parseInt(getStored('tm.interval', '1000'), 10)) >= 0
            ? parseInt(getStored('tm.interval', '1000'), 10) : 1000,
        paused: false,
        system: null,
        lastSampleStamp: 0,
        lastProcessFetch: 0,
        lastAppFetch: 0,
        lastStartupFetch: 0,
        processes: [],
        processMeta: {
            loaded: false, usageAccess: false, restricted: false, error: null,
            realCount: 0, source: 'native'
        },
        apps: [],
        appMeta: { loaded: false, usageAccess: false, periodHours: 24, error: null },
        startup: [],
        startupMeta: { loaded: false, supported: true, error: null },
        startupBusy: false,
        startupConfirm: false,
        search: '',
        detailSearch: '',
        processRevision: 0,
        renderedProcessRevision: -1,
        renderedDetailRevision: -1,
        processSort: { key: 'cpu', dir: 'desc' },
        detailSort: { key: 'cpu', dir: 'desc' },
        collapsed: new Set(),
        selectedKey: null,
        confirmKill: false,
        sheetMode: null,
        perfFocus: null,
        error: null,
        hist: { cpu: [], mem: [], netRx: [], netTx: [], cores: [] },
        coreCount: 0,
        gameMode: getStored('tm.gameMode', '0') === '1',
        games: [],
        gamesLoaded: false,
        gamesFetching: false,
        gameError: null,
        gameRevision: 0,
        renderedGameRevision: -1,
        lastGameFetch: 0,
        gameCandidates: [],
        gameCandidatesLoaded: false,
        gameCandidatesLoading: false,
        gameCandidatesError: null,
        gameLaunching: false,
        gameBoost: {
            busy: false,
            lastFreed: parseInt(getStored('tm.lastBoostFreed', '0'), 10) || 0,
            lastAt: parseInt(getStored('tm.lastBoostAt', '0'), 10) || 0,
            lastMethod: getStored('tm.lastBoostMethod', '')
        },
        cleanup: {
            busy: false,
            lastFreed: parseInt(getStored('tm.lastCleanFreed', '0'), 10) || 0,
            lastAt: parseInt(getStored('tm.lastCleanAt', '0'), 10) || 0,
            lastMode: getStored('tm.lastCleanMode', ''),
            lastMethod: getStored('tm.lastCleanMethod', '')
        },
        shizuku: {
            loaded: false,
            installed: false,
            running: false,
            granted: false,
            preV11: false,
            version: -1,
            uid: -1,
            error: null,
            lastStatusAt: 0,
            cpuActive: false,
            snapshotError: null,
            snapshotErrorAt: 0
        }
    };
    let gameBoostPromise = null;

    // ---------------------------------------------------------------------
    // 数据适配层：真实 Android 桥接 / 浏览器演示数据
    // ---------------------------------------------------------------------

    function api(method) {
        const args = Array.prototype.slice.call(arguments, 1);
        if (!NATIVE) {
            try {
                return Promise.resolve(DEMO[method].apply(DEMO, args));
            } catch (error) {
                return Promise.reject(error);
            }
        }
        return new Promise(function (resolve, reject) {
            try {
                const raw = window.AndroidSystem[method].apply(window.AndroidSystem, args);
                if (typeof raw === 'string') {
                    if (!raw) resolve(null);
                    else resolve(JSON.parse(raw));
                } else {
                    resolve(raw);
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    function openSystemSetting(method, arg) {
        if (!NATIVE) {
            showToast('演示模式：不会打开系统设置');
            return;
        }
        try {
            const ok = arg === undefined
                ? window.AndroidSystem[method]()
                : window.AndroidSystem[method](arg);
            if (ok === false) showToast('无法打开系统设置');
        } catch (error) {
            showToast('无法打开系统设置');
        }
    }

    function killProcess(pkg, pid) {
        if (!NATIVE) {
            return Promise.resolve(DEMO.killProcess(pkg, pid));
        }
        return api('killProcess', pkg, pid);
    }

    function updateSystem(sys) {
        if (!sys || typeof sys !== 'object') return;
        state.system = Object.assign({}, state.system || {}, sys);
        const stamp = Number(sys.timestamp) || Date.now();
        if (!state.lastSampleStamp || stamp - state.lastSampleStamp >= 250 || stamp < state.lastSampleStamp) {
            pushHistories(state.system);
            state.lastSampleStamp = stamp;
        }
    }

    function pushHistories(sys) {
        const h = state.hist;
        const cpu = sys.cpu;
        if (cpu && Array.isArray(cpu.cores)) {
            const n = cpu.cores.length;
            if (h.cores.length !== n) {
                h.cores = [];
                for (let i = 0; i < n; i++) h.cores.push([]);
            }
            const allCoreValues = cpu.cores.every(function (v) {
                return typeof v === 'number' && isFinite(v) && v >= 0;
            });
            if (allCoreValues && n > 0) {
                for (let i = 0; i < n; i++) pushLimited(h.cores[i], cpu.cores[i]);
            }
            if (typeof cpu.usage === 'number' && isFinite(cpu.usage) && cpu.usage >= 0) {
                pushLimited(h.cpu, cpu.usage);
            }
            state.coreCount = n;
        }
        if (sys.memory && sys.memory.total > 0) {
            pushLimited(h.mem, clamp(sys.memory.used / sys.memory.total * 100, 0, 100));
        }
        if (sys.network) {
            pushLimited(h.netRx, Math.max(0, Number(sys.network.rxRate) || 0));
            pushLimited(h.netTx, Math.max(0, Number(sys.network.txRate) || 0));
        }
    }

    function updateProcesses(result) {
        if (!result || typeof result !== 'object') return;
        state.lastProcessFetch = Date.now();
        state.processRevision++;
        if (result.error && !(result.processes && result.processes.length)) {
            state.processMeta = {
                loaded: true,
                usageAccess: !!result.usageAccess,
                restricted: true,
                error: result.error,
                realCount: 0,
                source: 'native'
            };
            return;
        }
        state.processes = Array.isArray(result.processes) ? result.processes : [];
        state.processMeta = {
            loaded: true,
            usageAccess: !!result.usageAccess,
            restricted: !!result.restricted,
            error: null,
            realCount: Number(result.realCount) || 0,
            source: 'native'
        };
    }

    function shizukuBridgeReady() {
        return NATIVE && typeof window.AndroidSystem.getShizukuStatus === 'function';
    }

    function isShizukuActive() {
        return NATIVE && state.shizuku.running && state.shizuku.granted;
    }

    function canShizukuForceStop(p) {
        return isShizukuActive() && p && p.pkg && p.pkg !== OWN_PACKAGE
            && Number(p.uid) >= 10000;
    }

    async function refreshShizukuStatus(force) {
        if (!shizukuBridgeReady()) return false;
        const now = Date.now();
        if (!force && now - state.shizuku.lastStatusAt < 2500) return false;
        state.shizuku.lastStatusAt = now;
        try {
            const status = await api('getShizukuStatus');
            if (status && !status.error) {
                state.shizuku.installed = !!status.installed;
                state.shizuku.running = !!status.running;
                state.shizuku.granted = !!status.granted;
                state.shizuku.preV11 = !!status.preV11;
                state.shizuku.version = Number(status.version);
                if (!isFinite(state.shizuku.version)) state.shizuku.version = -1;
                state.shizuku.uid = Number(status.uid);
                if (!isFinite(state.shizuku.uid)) state.shizuku.uid = -1;
                state.shizuku.error = null;
            } else {
                state.shizuku.running = false;
                state.shizuku.granted = false;
                state.shizuku.error = (status && status.error) || '无法检测 Shizuku';
            }
            state.shizuku.loaded = true;
            if (!state.shizuku.granted) state.shizuku.cpuActive = false;
        } catch (error) {
            state.shizuku.running = false;
            state.shizuku.granted = false;
            state.shizuku.cpuActive = false;
            state.shizuku.error = '无法检测 Shizuku';
            state.shizuku.loaded = true;
        }
        return true;
    }

    function updateAppHistory(result) {
        if (!result || typeof result !== 'object') return;
        state.lastAppFetch = Date.now();
        state.appMeta = {
            loaded: true,
            usageAccess: !!result.usageAccess,
            periodHours: Number(result.periodHours) || 24,
            error: result.error || null
        };
        state.apps = Array.isArray(result.apps) ? result.apps : [];
    }

    function updateStartup(result) {
        if (!result || typeof result !== 'object') return;
        state.lastStartupFetch = Date.now();
        state.startupMeta = {
            loaded: true,
            supported: result.supported !== false,
            error: result.error || null
        };
        state.startup = Array.isArray(result.startup) ? result.startup : [];
    }

    async function loadGames(force) {
        if (state.gamesFetching) return false;
        if (!force && state.gamesLoaded
            && Date.now() - state.lastGameFetch < 10000) {
            return false;
        }
        state.gamesFetching = true;
        try {
            const result = await api('getGames');
            if (result && result.error) throw new Error(result.error);
            const games = Array.isArray(result && result.games) ? result.games.slice() : [];
            games.sort(function (a, b) {
                return String(a.label || a.pkg).localeCompare(
                    String(b.label || b.pkg), 'zh-Hans-CN');
            });
            state.games = games;
            state.gamesLoaded = true;
            state.gameError = null;
            state.lastGameFetch = Date.now();
            state.gameRevision++;
            return true;
        } catch (error) {
            if (!state.gamesLoaded) {
                state.gamesLoaded = true;
                state.gameError = '无法读取游戏列表';
                state.gameRevision++;
            }
            return false;
        } finally {
            state.gamesFetching = false;
        }
    }

    // ---------------------------------------------------------------------
    // 轮询
    // ---------------------------------------------------------------------

    let timer = null;
    let loopGen = 0;
    let polling = false;
    let toastTimer = null;
    let chartSerial = 0;

    function needsProcesses() {
        return state.page === 'processes' || state.page === 'details' || state.sheetMode === 'process';
    }

    async function tick(force) {
        if (polling) return;
        polling = true;
        try {
            let nativeSys;
            try {
                nativeSys = await api('getSystem');
            } catch (error) {
                throw new Error('读取系统信息失败');
            }
            if (nativeSys && nativeSys.error) throw new Error(nativeSys.error);
            if (!nativeSys) throw new Error('系统没有返回数据');
            const now = Date.now();

            await refreshShizukuStatus(force);
            const needProc = needsProcesses();
            const nativeProcessDue = force || !state.processMeta.loaded
                || now - state.lastProcessFetch > Math.max(state.interval * 1.35, 1500);
            const shizukuProcessDue = force || state.processMeta.source !== 'shizuku'
                || now - state.lastProcessFetch > Math.max(state.interval * 0.8, 1200);
            const wantShizukuProcesses = needProc && shizukuProcessDue;
            let shizukuSnapshot = null;
            const canTryShizuku = force || !state.shizuku.snapshotError
                || now - state.shizuku.snapshotErrorAt > 4000;
            if (shizukuBridgeReady() && state.shizuku.running
                && state.shizuku.granted && canTryShizuku) {
                try {
                    const snapshot = await api('getShizukuSnapshot', wantShizukuProcesses);
                    if (snapshot && snapshot.connected && !snapshot.error) {
                        shizukuSnapshot = snapshot;
                        state.shizuku.snapshotError = null;
                        state.shizuku.snapshotErrorAt = 0;
                    } else {
                        if (!snapshot) {
                            state.shizuku.snapshotError = 'Shizuku 没有返回数据';
                            state.shizuku.snapshotErrorAt = now;
                        } else if (!snapshot.connected) {
                            state.shizuku.running = !!snapshot.running;
                            state.shizuku.granted = false;
                            state.shizuku.cpuActive = false;
                            state.shizuku.snapshotError = null;
                            state.shizuku.snapshotErrorAt = 0;
                        } else {
                            state.shizuku.snapshotError = snapshot.error || 'Shizuku 数据读取失败';
                            state.shizuku.snapshotErrorAt = now;
                        }
                        if (snapshot && snapshot.uid) {
                            const uid = Number(snapshot.uid);
                            if (isFinite(uid)) state.shizuku.uid = uid;
                        }
                    }
                } catch (error) {
                    state.shizuku.snapshotError = 'Shizuku 数据读取失败';
                    state.shizuku.snapshotErrorAt = now;
                }
            }

            let sys = Object.assign({}, nativeSys);
            if (shizukuSnapshot && shizukuSnapshot.cpu) {
                sys.cpu = shizukuSnapshot.cpu;
                state.shizuku.cpuActive = true;
            } else if (state.shizuku.cpuActive) {
                sys.cpu = nativeSys.cpu || { usage: -1, cores: [], count: 0 };
                state.shizuku.cpuActive = false;
            }
            updateSystem(sys);
            state.error = null;

            let usedShizukuProcesses = false;
            if (needProc && wantShizukuProcesses && shizukuSnapshot
                && Array.isArray(shizukuSnapshot.processes)
                && shizukuSnapshot.processes.length > 0) {
                state.processes = shizukuSnapshot.processes;
                state.processMeta = {
                    loaded: true,
                    usageAccess: !!shizukuSnapshot.usageAccess,
                    restricted: !!shizukuSnapshot.restricted,
                    error: null,
                    realCount: Number(shizukuSnapshot.realCount)
                        || shizukuSnapshot.processes.length,
                    source: 'shizuku'
                };
                state.lastProcessFetch = now;
                usedShizukuProcesses = true;
                state.processRevision++;
            }

            if (needProc && !usedShizukuProcesses && nativeProcessDue) {
                try {
                    const result = await api('getProcesses');
                    if (result) updateProcesses(result);
                } catch (error) {
                    state.lastProcessFetch = Date.now();
                    if (!state.processMeta.loaded) {
                        state.processMeta = {
                            loaded: true, usageAccess: false, restricted: true,
                            error: '无法读取进程列表', realCount: 0, source: 'native'
                        };
                        state.processRevision++;
                    }
                }
            }
            if (state.page === 'history'
                && (force || !state.appMeta.loaded || now - state.lastAppFetch > 4500)) {
                try {
                    const result = await api('getAppHistory');
                    if (result) updateAppHistory(result);
                } catch (error) {
                    state.lastAppFetch = Date.now();
                    state.appMeta = {
                        loaded: true, usageAccess: false, periodHours: 24,
                        error: '无法读取应用历史记录'
                    };
                }
            }
            if (state.page === 'startup'
                && (force || !state.startupMeta.loaded || now - state.lastStartupFetch > 9000)) {
                try {
                    const result = await api('getStartup');
                    if (result) updateStartup(result);
                } catch (error) {
                    state.lastStartupFetch = Date.now();
                    state.startupMeta = {
                        loaded: true, supported: false, error: '无法读取启动项'
                    };
                }
            }
            if (state.page === 'games'
                && (force || !state.gamesLoaded || now - state.lastGameFetch > 10000)) {
                await loadGames(true);
            }
        } catch (error) {
            state.error = (error && error.message) ? error.message : '读取系统信息失败';
        } finally {
            polling = false;
        }
        renderAll();
    }

    function restartLoop(delay) {
        loopGen++;
        clearTimeout(timer);
        timer = null;
        if (state.paused) return;
        const gen = loopGen;
        timer = setTimeout(function () {
            timer = null;
            if (gen !== loopGen || state.paused) return;
            tick(false).then(function () {
                if (gen !== loopGen || state.paused) return;
                timer = setTimeout(function loopNext() {
                    timer = null;
                    if (gen !== loopGen || state.paused) return;
                    tick(false).then(function () {
                        if (gen !== loopGen || state.paused) return;
                        timer = setTimeout(loopNext, state.interval);
                    });
                }, state.interval);
            });
        }, delay == null ? 0 : delay);
    }

    function stopLoop() {
        loopGen++;
        clearTimeout(timer);
        timer = null;
    }

    function togglePause() {
        state.paused = !state.paused;
        if (state.paused) {
            stopLoop();
        } else {
            restartLoop(0);
        }
        renderTopbar();
        showToast(state.paused ? '已暂停自动刷新' : '已继续实时刷新');
    }

    async function refreshNow(button) {
        if (button) {
            button.classList.add('spinning');
            setTimeout(function () {
                button.classList.remove('spinning');
            }, 600);
        }
        await tick(true);
        if (!state.paused) restartLoop(state.interval);
    }

    // ---------------------------------------------------------------------
    // 导航
    // ---------------------------------------------------------------------

    function renderNav() {
        const page = state.page;
        el.railNav.innerHTML = PAGES.map(function (p) {
            const active = p.id === page;
            return '<button type="button" class="rail-item' + (active ? ' active' : '')
                + '" data-action="nav" data-page="' + p.id + '"'
                + (active ? ' aria-current="page"' : '') + '>'
                + svgIcon(p.icon) + '<span>' + p.railLabel + '</span></button>';
        }).join('');
        el.bottomNav.innerHTML = PAGES.map(function (p) {
            const active = p.id === page;
            return '<button type="button" class="nav-item' + (active ? ' active' : '')
                + '" data-action="nav" data-page="' + p.id + '"'
                + (active ? ' aria-current="page"' : '') + '>'
                + svgIcon(p.icon) + '<span>' + p.label + '</span></button>';
        }).join('');
    }

    function showSections() {
        PAGES.forEach(function (p) {
            const section = document.getElementById('page-' + p.id);
            if (section) section.classList.toggle('hidden', p.id !== state.page);
        });
    }

    function applyMotionPreference() {
        document.documentElement.classList.toggle('reduce-motion', state.reduceMotion);
    }

    function prefersReducedMotion() {
        return state.reduceMotion || !!(window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function animatePageIn() {
        if (prefersReducedMotion()) return;
        const section = document.getElementById('page-' + state.page);
        if (!section || typeof section.animate !== 'function') return;
        section.animate([
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'translateY(0)' }
        ], {
            duration: 220,
            easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
        });
    }

    function setPage(page, options) {
        if (!PAGES.some(function (p) { return p.id === page; })) return;
        const opts = options || {};
        const changed = state.page !== page;
        state.page = page;
        if (opts.perfFocus) {
            state.perfFocus = opts.perfFocus;
        } else if (changed) {
            state.perfFocus = null;
        }
        if (changed) state.startupConfirm = false;
        if (changed && state.rememberPage) setStored('tm.page', page);
        showSections();
        renderNav();
        renderTopbar();
        syncBackIntercept();
        if (changed) el.view.scrollTop = 0;
        renderAll();
        if (changed) animatePageIn();
        if (state.paused) {
            tick(true);
        } else {
            restartLoop(0);
        }
    }

    function openPerf(type) {
        if (state.page !== 'performance') {
            setPage('performance', { perfFocus: type });
            return;
        }
        state.perfFocus = type;
        renderPerformance();
        syncBackIntercept();
        el.view.scrollTop = 0;
        animatePageIn();
    }

    function closePerf() {
        state.perfFocus = null;
        renderPerformance();
        syncBackIntercept();
        el.view.scrollTop = 0;
        animatePageIn();
    }

    function syncBackIntercept() {
        if (!NATIVE) return;
        try {
            window.AndroidSystem.setBackIntercept(!!(state.sheetMode || state.perfFocus));
        } catch (e) {
            // 忽略桥接失败。
        }
    }

    window.__handleBack = function () {
        if (state.sheetMode) {
            closeSheet();
            return true;
        }
        if (state.perfFocus) {
            closePerf();
            return true;
        }
        return false;
    };

    window.__onConfigurationChanged = function () {
        applyTheme();
        renderAll();
        if (state.sheetMode) renderSheet(true);
    };

    // ---------------------------------------------------------------------
    // 顶栏、提示与统计卡片
    // ---------------------------------------------------------------------

    function renderTopbar() {
        el.liveBadge.classList.toggle('paused', state.paused);
        el.liveText.textContent = state.paused ? '已暂停' : '实时';
        el.pauseIcon.innerHTML = svgIcon(state.paused ? 'play' : 'pause');
        el.pauseBtn.setAttribute('aria-label', state.paused ? '继续刷新' : '暂停刷新');
        el.pauseBtn.title = state.paused ? '继续刷新' : '暂停刷新';
        const page = currentPage();
        el.topbarPageTitle.textContent = page.title;
        el.topbarPageIcon.innerHTML = svgIcon(page.icon);
        const device = state.system && state.system.device;
        const parts = [];
        if (device && device.android) parts.push('Android ' + device.android);
        if (device && device.model) parts.push(device.model);
        el.brandSub.textContent = parts.length ? parts.join(' · ') : 'Android 系统管理器';
        renderRailFoot();
    }

    function renderRailFoot() {
        const device = state.system && state.system.device;
        let title = 'Android 设备';
        let subtitle = '正在读取设备信息';
        if (device) {
            title = device.model || 'Android 设备';
            const bits = [];
            if (device.android) bits.push('Android ' + device.android);
            if (device.uptimeSec != null) bits.push(fmtUptimeShort(device.uptimeSec));
            subtitle = bits.join(' · ');
        }
        el.railFoot.innerHTML = '<div class="rail-device">' + svgIcon('phone')
            + '<div><strong>' + esc(title) + '</strong><small>' + esc(subtitle) + '</small></div></div>'
            + '<div class="rail-meta"><span>任务管理器</span><span>v' + APP_VERSION + '</span></div>';
    }

    function renderErrorBanner() {
        if (state.error) {
            el.errorBanner.classList.remove('hidden');
            el.errorText.textContent = state.error;
        } else {
            el.errorBanner.classList.add('hidden');
            el.errorText.textContent = '';
        }
    }

    function summaryTile(label, icon, value, meta, ratio, perf, color, small) {
        const width = ratio == null ? 0 : clamp(ratio, 0, 100);
        return '<button type="button" class="stat-tile" data-action="perf-jump" data-perf="' + perf
            + '" aria-label="查看' + label + '性能">'
            + '<div class="stat-head"><span class="stat-label">' + svgIcon(icon) + label + '</span>'
            + '<span class="stat-meta">' + esc(meta || '') + '</span></div>'
            + '<div class="stat-value' + (small ? ' small' : '') + '">' + esc(value) + '</div>'
            + '<span class="stat-bar' + (ratio == null ? ' dim' : '') + '">'
            + '<i style="width:' + width.toFixed(1) + '%;background:' + color + '"></i></span>'
            + '</button>';
    }

    function tile(label, icon, value, meta, ratio, perf, color, small) {
        return summaryTile(label, icon, value, meta, ratio, perf, color, small);
    }

    function renderSummary() {
        const s = state.system;
        if (!s) {
            el.processSummary.innerHTML = tile('CPU', 'cpu', '—', '读取中', 0, 'cpu', 'var(--accent)', false)
                + tile('内存', 'memory', '—', '读取中', 0, 'memory', 'var(--violet)', false)
                + tile('存储', 'storage', '—', '读取中', 0, 'storage', 'var(--green)', false)
                + tile('网络', 'network', '—', '读取中', null, 'network', 'var(--accent)', true);
            return;
        }
        const cpu = s.cpu || {};
        const mem = s.memory || {};
        const storage = s.storage || {};
        const net = s.network || {};
        const cores = cpu.count || (s.device && s.device.cores) || 0;
        const cpuUsage = typeof cpu.usage === 'number' ? cpu.usage : -1;
        const memPct = mem.total > 0 ? mem.used / mem.total * 100 : 0;
        const storagePct = storage.total > 0 ? storage.used / storage.total * 100 : 0;
        const netValue = net.type === 'none' ? '未连接' : '↓ ' + fmtRate(net.rxRate);
        const netMeta = net.type === 'none'
            ? '—'
            : '↑ ' + fmtRate(net.txRate) + ' · ' + networkLabel(net.type);
        el.processSummary.innerHTML =
            tile('CPU', 'cpu', fmtPercent(cpuUsage), cores ? cores + ' 核' : '—',
                cpuUsage >= 0 ? cpuUsage : 0, 'cpu', 'var(--accent)', false)
            + tile('内存', 'memory', fmtPercent(memPct),
                fmtBytes(mem.used) + ' / ' + fmtBytes(mem.total),
                memPct, 'memory', 'var(--violet)', false)
            + tile('存储', 'storage', fmtPercent(storagePct),
                fmtBytes(storage.used) + ' / ' + fmtBytes(storage.total),
                storagePct, 'storage', 'var(--green)', false)
            + tile('网络', 'network', netValue, netMeta, null, 'network', 'var(--accent)', true);
    }

    // ---------------------------------------------------------------------
    // 进程渲染
    // ---------------------------------------------------------------------

    function matchProcess(p, query) {
        if (!query) return true;
        const fields = [p.name, p.pkg, p.cmd, p.pid, p.uid, p.state];
        for (let i = 0; i < fields.length; i++) {
            if (fields[i] != null && String(fields[i]).toLowerCase().includes(query)) return true;
        }
        return false;
    }

    function sortProcesses(list, sort, filter) {
        const query = (filter || '').trim().toLowerCase();
        const filtered = query ? list.filter(function (p) {
            return matchProcess(p, query);
        }) : list.slice();
        const dir = sort.dir === 'asc' ? 1 : -1;
        filtered.sort(function (a, b) {
            if (sort.key === 'name') {
                return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN') * dir;
            }
            if (sort.key === 'pid') {
                return ((Number(a.pid) || 0) - (Number(b.pid) || 0)) * dir;
            }
            if (sort.key === 'memory') {
                return ((Number(a.memory) || 0) - (Number(b.memory) || 0)) * dir;
            }
            return ((Number(a.cpu) || 0) - (Number(b.cpu) || 0)) * dir;
        });
        return filtered;
    }

    function updateSortMarks(head, sort) {
        if (!head) return;
        const marks = head.querySelectorAll('[data-sort-mark]');
        for (let i = 0; i < marks.length; i++) {
            const mark = marks[i];
            const button = mark.closest('[data-key]');
            const key = button ? button.dataset.key : '';
            const active = key === sort.key;
            if (button) {
                button.classList.toggle('active', active);
                if (active) button.setAttribute('aria-sort', sort.dir === 'asc' ? 'ascending' : 'descending');
                else button.removeAttribute('aria-sort');
            }
            mark.innerHTML = active ? svgIcon(sort.dir === 'asc' ? 'arrowUp' : 'arrowDown') : '';
        }
    }

    function syncSearchClear() {
        el.processClear.classList.toggle('hidden', state.search.length === 0);
        el.detailClear.classList.toggle('hidden', state.detailSearch.length === 0);
    }

    function skeletonRows(count) {
        let html = '';
        const widths = ['72%', '58%', '80%', '66%', '76%', '62%'];
        for (let i = 0; i < count; i++) {
            html += '<div class="skeleton-row">'
                + '<div class="skeleton ic-sq"></div>'
                + '<div style="min-width:0"><div class="skeleton line" style="width:'
                + widths[i % widths.length] + '"></div>'
                + '<div class="skeleton line tiny" style="margin-top:6px;width:40%"></div></div>'
                + '<div class="skeleton pill"></div><div class="skeleton pill"></div></div>';
        }
        return html;
    }

    function listSkeleton(rows) {
        let html = '';
        for (let i = 0; i < rows; i++) {
            html += '<div class="skeleton-row" style="grid-template-columns:30px minmax(0,1fr) 70px;padding:9px 13px">'
                + '<div class="skeleton ic-sq"></div>'
                + '<div style="min-width:0"><div class="skeleton line" style="width:'
                + ['66%', '52%', '74%', '58%'][i % 4] + '"></div>'
                + '<div class="skeleton line tiny" style="margin-top:6px;width:38%"></div></div>'
                + '<div class="skeleton pill"></div></div>';
        }
        return '<div class="list-card">' + html + '</div>';
    }

    function emptyState(icon, title, hint, actionHtml) {
        return '<div class="empty">' + svgIcon(icon)
            + '<strong>' + esc(title) + '</strong>'
            + '<p>' + esc(hint) + '</p>'
            + (actionHtml || '') + '</div>';
    }

    function iconHtml(name, pkg, cls) {
        const classes = cls || 'app-icon';
        const mono = monogram(name);
        const monoHtml = '<span class="mono" style="background:' + mono.color + '">'
            + esc(mono.char) + '</span>';
        const cached = pkg ? iconCache.get(pkg) : null;
        if (cached) {
            return '<span class="' + classes + ' has-icon" data-pkg="' + esc(pkg) + '">'
                + '<img src="' + cached + '" alt="">' + monoHtml + '</span>';
        }
        return '<span class="' + classes + '" data-pkg="' + esc(pkg || '') + '">'
            + monoHtml + '</span>';
    }

    function queueIcon(pkg) {
        if (!NATIVE || !pkg || iconCache.has(pkg) || iconLoading.has(pkg) || iconFailed.has(pkg)) return;
        iconLoading.add(pkg);
        iconQueue.push(pkg);
        pumpIcons();
    }

    function pumpIcons() {
        if (!NATIVE) return;
        while (iconActive < 3 && iconQueue.length) {
            const pkg = iconQueue.shift();
            iconActive++;
            setTimeout(function () {
                let data = '';
                try {
                    data = window.AndroidSystem.getIcon(pkg) || '';
                } catch (error) {
                    data = '';
                }
                if (data) applyLoadedIcon(pkg, data);
                else iconFailed.add(pkg);
                iconLoading.delete(pkg);
                iconActive--;
                pumpIcons();
            }, 0);
        }
    }

    function applyLoadedIcon(pkg, data) {
        iconCache.set(pkg, data);
        iconFailed.delete(pkg);
        const nodes = document.querySelectorAll('.app-icon[data-pkg]');
        for (let i = 0; i < nodes.length; i++) {
            if (nodes[i].dataset.pkg !== pkg) continue;
            nodes[i].classList.add('has-icon');
            nodes[i].innerHTML = '<img src="' + data + '" alt="">';
        }
    }

    function observeIcons(root) {
        if (!NATIVE || !iconObserver || !root) return;
        const nodes = root.querySelectorAll('.app-icon[data-pkg]');
        for (let i = 0; i < nodes.length; i++) {
            const pkg = nodes[i].dataset.pkg;
            if (!pkg || iconCache.has(pkg) || iconLoading.has(pkg) || iconFailed.has(pkg)) continue;
            iconObserver.observe(nodes[i]);
        }
    }

    function rowSubtitle(p) {
        if (p.virtual) return '最近使用 · ' + (p.pkg || '');
        if (p.pkg) {
            if (p.cmd && p.cmd !== p.pkg) return p.cmd;
            return p.pkg;
        }
        if (p.cmd) return p.cmd;
        return 'PID ' + (p.pid || '—');
    }

    function processRowHtml(p, maxMem) {
        const key = procKey(p);
        const selected = key === state.selectedKey;
        const cpu = p.virtual ? null : (Number(p.cpu) || 0);
        const memory = p.virtual ? null : (Number(p.memory) || 0);
        const cpuAlpha = cpu && cpu > 0 ? Math.min(0.42, Math.sqrt(clamp(cpu, 0, 100) / 100) * 0.42) : 0;
        const memAlpha = (memory && maxMem > 0)
            ? Math.min(0.34, Math.sqrt(memory / maxMem) * 0.34) : 0;
        const cpuText = p.virtual ? '—' : fmtPercent(cpu);
        const memText = p.virtual ? '—' : fmtBytes(memory);
        return '<button type="button" class="process-row' + (selected ? ' selected' : '')
            + '" data-action="open-process" data-key="' + esc(key) + '">'
            + '<span class="process-main">' + iconHtml(p.name, p.pkg, 'app-icon')
            + '<span class="process-name"><strong>' + esc(p.name || '未命名进程') + '</strong>'
            + '<small>' + esc(rowSubtitle(p)) + '</small></span></span>'
            + '<span class="cell-wrap"><span class="cell-value" style="background:rgba(var(--heat-cpu),'
            + cpuAlpha.toFixed(2) + ')">' + cpuText + '</span></span>'
            + '<span class="cell-wrap"><span class="cell-value" style="background:rgba(var(--heat-mem),'
            + memAlpha.toFixed(2) + ')">' + memText + '</span></span>'
            + '</button>';
    }

    function renderProcessNotice() {
        if (!state.processMeta.loaded) {
            el.processNotice.innerHTML = '';
            el.processFootnote.textContent = '';
            el.processFootnote.classList.add('hidden');
            return;
        }
        el.processFootnote.classList.remove('hidden');
        if (isShizukuActive() && state.shizuku.snapshotError) {
            el.processNotice.innerHTML = '<div class="notice compact bad">' + svgIcon('warning')
                + '<p>Shizuku 已授权，但读取失败：' + esc(state.shizuku.snapshotError) + '</p>'
                + '<button type="button" class="link-btn" data-action="open-shizuku">详情</button></div>';
            el.processFootnote.textContent =
                '可以打开 Shizuku 增强查看具体错误，或重新启动 Shizuku 后重试。';
            return;
        }
        if (state.processMeta.source === 'shizuku' && isShizukuActive()) {
            const mode = state.shizuku.uid === 0 ? 'root' : 'shell';
            el.processNotice.innerHTML = '<div class="notice compact shizuku">' + svgIcon('bolt')
                + '<p>Shizuku 已连接（' + mode + '），正在读取全部可见进程与 CPU 数据。</p>'
                + '<button type="button" class="link-btn" data-action="open-shizuku">详情</button></div>';
            el.processFootnote.textContent =
                'Shizuku 已启用：进程和 CPU 数据以 shell/root 身份读取。'
                + '结束任务会强制停止普通应用；系统核心应用不会被强制停止。';
            return;
        }
        if (state.processMeta.error) {
            el.processNotice.innerHTML = '<div class="notice compact">' + svgIcon('warning')
                + '<p>' + esc(state.processMeta.error) + '，当前显示的内容可能不完整。</p></div>';
            el.processFootnote.textContent =
                '「结束任务」只能结束后台进程，前台应用可在应用信息中强制停止。';
            return;
        }
        if (state.processMeta.restricted) {
            el.processNotice.innerHTML = '<div class="notice compact">' + svgIcon('info')
                + '<p>系统限制了进程可见性，仅显示当前应用可访问的进程与应用。</p>'
                + (NATIVE
                    ? '<button type="button" class="link-btn" data-action="open-shizuku">用 Shizuku 解锁</button>'
                    : '')
                + '</div>';
            el.processFootnote.textContent =
                '系统限制了第三方应用读取其他应用的完整进程信息时，只显示可访问的进程。'
                + '「结束任务」只能结束后台进程，前台应用可在应用信息中强制停止。';
            return;
        }
        el.processNotice.innerHTML = '';
        el.processFootnote.textContent =
            '“结束任务”只会请求结束后台进程；前台应用可能需要在应用信息中强制停止。';
    }

    function renderProcessList() {
        updateSortMarks(el.processTableHead, state.processSort);
        state.renderedProcessRevision = state.processRevision;
        if (!state.processMeta.loaded) {
            el.processList.innerHTML = skeletonRows(6);
            return;
        }
        if (state.processMeta.error && state.processes.length === 0) {
            el.processList.innerHTML = emptyState('warning', '无法读取进程',
                '系统拒绝了进程读取请求。请重试或稍后再试。',
                '<button type="button" class="btn small secondary" data-action="refresh">重试</button>');
            return;
        }
        const query = state.search.trim().toLowerCase();
        const sorted = sortProcesses(state.processes, state.processSort, query);
        if (!sorted.length) {
            if (query) {
                el.processList.innerHTML = emptyState('search', '没有匹配的进程',
                    '换一个关键词，或者清除当前搜索。',
                    '<button type="button" class="btn small secondary" data-action="clear-process-search">清除搜索</button>');
            } else {
                el.processList.innerHTML = emptyState('processes', '暂无可显示的进程',
                    state.processMeta.restricted
                        ? '可以前往「应用历史」查看最近使用过的应用。'
                        : '系统暂时没有返回进程数据。');
            }
            return;
        }
        const maxMem = sorted.reduce(function (max, p) {
            return p.virtual ? max : Math.max(max, Number(p.memory) || 0);
        }, 0);
        const groups = [
            { key: 'app', label: '应用' },
            { key: 'background', label: '后台进程' },
            { key: 'system', label: '系统进程' }
        ];
        let html = '';
        groups.forEach(function (group) {
            const items = sorted.filter(function (p) {
                return (p.group || 'background') === group.key;
            });
            if (!items.length) return;
            const collapsed = state.collapsed.has(group.key) && !query;
            let cpuSum = 0;
            let memSum = 0;
            items.forEach(function (p) {
                if (!p.virtual) {
                    cpuSum += Number(p.cpu) || 0;
                    memSum += Number(p.memory) || 0;
                }
            });
            html += '<button type="button" class="group-head' + (collapsed ? ' collapsed' : '')
                + '" data-action="toggle-group" data-group="' + group.key + '" aria-expanded="'
                + (collapsed ? 'false' : 'true') + '">'
                + '<span class="group-chevron">' + svgIcon('chevronDown') + '</span>'
                + '<span>' + group.label + '</span>'
                + '<span class="group-count">' + items.length + '</span>'
                + '<span class="group-summary">CPU ' + fmtPercent(cpuSum)
                + ' · ' + fmtBytes(memSum) + '</span></button>';
            if (!collapsed) {
                html += items.map(function (p) {
                    return processRowHtml(p, maxMem);
                }).join('');
            }
        });
        el.processList.innerHTML = html;
        observeIcons(el.processList);
    }

    function detailRowHtml(p) {
        return '<button type="button" class="process-row detail-row'
            + (procKey(p) === state.selectedKey ? ' selected' : '')
            + '" data-action="open-process" data-key="' + esc(procKey(p)) + '">'
            + '<span class="process-main">' + iconHtml(p.name, p.pkg, 'app-icon app-icon-sm')
            + '<span class="process-name"><strong>' + esc(p.name || '未命名进程') + '</strong>'
            + '<small>' + esc((p.state || '未知') + ' · UID ' + (p.uid == null ? '—' : p.uid)) + '</small>'
            + '</span></span>'
            + '<span class="cell-wrap"><span class="cell-value plain">' + esc(p.pid || '—') + '</span></span>'
            + '<span class="cell-wrap"><span class="cell-value plain">' + fmtPercent(p.cpu) + '</span></span>'
            + '<span class="cell-wrap"><span class="cell-value plain">' + fmtBytes(p.memory) + '</span></span>'
            + '</button>';
    }

    function renderDetails() {
        updateSortMarks(el.detailTableHead, state.detailSort);
        state.renderedDetailRevision = state.processRevision;
        const real = state.processes.filter(function (p) { return !p.virtual; });
        if (!state.processMeta.loaded) {
            el.detailList.innerHTML = skeletonRows(7);
            el.detailFootnote.textContent = '正在读取进程…';
            return;
        }
        const list = sortProcesses(real, state.detailSort, state.detailSearch);
        const query = state.detailSearch.trim();
        if (!list.length) {
            const title = query ? '没有匹配的进程' : '没有可显示的进程';
            const hint = query
                ? '换一个关键词，或者清除当前搜索。'
                : (state.processMeta.restricted
                    ? '当前系统限制了第三方应用读取其他进程。'
                    : '系统暂时没有返回进程数据。');
            el.detailList.innerHTML = emptyState('details', title, hint,
                query ? '<button type="button" class="btn small secondary" data-action="clear-detail-search">清除搜索</button>' : '');
            el.detailFootnote.textContent = query
                ? '匹配 0 / 共 0 个可见进程'
                : '共 0 个可见进程';
            return;
        }
        el.detailList.innerHTML = list.map(detailRowHtml).join('');
        observeIcons(el.detailList);
        el.detailFootnote.textContent = query
            ? '匹配 ' + list.length + ' / 共 ' + real.length + ' 个可见进程'
            : '共 ' + real.length + ' 个可见进程'
                + (state.processMeta.restricted ? ' · 系统限制了部分进程的可见性' : '');
    }

    // ---------------------------------------------------------------------
    // 图表
    // ---------------------------------------------------------------------

    function chartSvg(seriesInput, options) {
        const opts = options || {};
        const W = 600;
        const H = opts.height || 64;
        const padY = 5;
        const list = (Array.isArray(seriesInput) && seriesInput.length)
            ? (typeof seriesInput[0] === 'object' && !Array.isArray(seriesInput[0])
                ? seriesInput
                : [{ values: seriesInput, color: opts.color || cssVar('--accent'), fill: true }])
            : [];
        let max = opts.max;
        if (!max) {
            let m = 0;
            list.forEach(function (s) {
                (s.values || []).forEach(function (v) {
                    if (typeof v === 'number' && isFinite(v)) m = Math.max(m, v);
                });
            });
            max = m > 0 ? niceMax(m * 1.1) : 1;
        }
        const top = max > 0 ? max : 1;
        let grids = '';
        if (opts.grid !== false) {
            [0, 0.25, 0.5, 0.75, 1].forEach(function (t) {
                const y = padY + t * (H - padY * 2);
                grids += '<line class="chart-grid" x1="0" x2="' + W + '" y1="'
                    + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
            });
        }
        let defs = '';
        let paths = '';
        list.forEach(function (s) {
            const values = (s.values || []).filter(function (v) {
                return typeof v === 'number' && isFinite(v);
            });
            if (!values.length) return;
            const color = s.color || cssVar('--accent');
            const n = values.length;
            function xAt(i) {
                return n === 1 ? W / 2 : (i * W) / (n - 1);
            }
            function yAt(v) {
                return H - padY - (Math.max(0, Math.min(v, top)) / top) * (H - padY * 2);
            }
            const points = values.map(function (v, i) {
                return xAt(i).toFixed(2) + ',' + yAt(v).toFixed(2);
            });
            const line = 'M' + points.join(' L');
            if (s.fill !== false) {
                const id = 'tmChart' + (++chartSerial);
                defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">'
                    + '<stop offset="0" stop-color="' + color + '" stop-opacity="'
                    + (s.fillOpacity == null ? 0.22 : s.fillOpacity) + '"/>'
                    + '<stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient>';
                paths += '<path d="' + line + ' L' + xAt(n - 1).toFixed(2) + ',' + (H - padY)
                    + ' L' + xAt(0).toFixed(2) + ',' + (H - padY) + ' Z" fill="url(#' + id + ')"/>';
            }
            paths += '<path class="chart-line" d="' + line + '" stroke="' + color
                + '" stroke-width="' + (s.strokeWidth || opts.strokeWidth || 2) + '"/>';
            if (n === 1) {
                paths += '<circle cx="' + xAt(0).toFixed(2) + '" cy="' + yAt(values[0]).toFixed(2)
                    + '" r="2.6" fill="' + color + '"/>';
            }
        });
        return '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H
            + '" preserveAspectRatio="none" aria-hidden="true"><defs>' + defs
            + '</defs>' + grids + paths + '</svg>';
    }

    function chartFrame(series, max, labels, options) {
        const opts = Object.assign({ height: 200 }, options || {});
        return '<div class="chart-card"><div class="chart-frame"><div class="chart-y">'
            + labels.map(function (label) {
                return '<span>' + esc(label) + '</span>';
            }).join('')
            + '</div><div class="chart-plot">' + chartSvg(series, Object.assign({}, opts, { max: max }))
            + '</div></div></div>';
    }

    function percentLabels() {
        return ['100%', '75%', '50%', '25%', '0%'];
    }

    function statTiles(items) {
        return '<div class="stat-grid">' + items.map(function (item) {
            return '<div class="detail-stat"><span>' + esc(item[0]) + '</span><strong>'
                + esc(item[1] == null ? '—' : item[1]) + '</strong></div>';
        }).join('') + '</div>';
    }

    function compositionBar(title, usedLabel, usedValue, freeLabel, freeValue, ratio, color) {
        const pct = clamp(ratio, 0, 100);
        return '<div class="composition"><div class="composition-title">' + esc(title) + '</div>'
            + '<div class="usage-bar"><i style="width:' + pct.toFixed(1) + '%;background:' + color
            + '"></i><i style="width:' + (100 - pct).toFixed(1) + '%;background:var(--surface-3)"></i></div>'
            + '<div class="legend"><span><i class="legend-dot" style="background:' + color + '"></i>'
            + esc(usedLabel) + ' <b>' + esc(usedValue) + '</b></span>'
            + '<span><i class="legend-dot" style="background:var(--surface-3)"></i>'
            + esc(freeLabel) + ' <b>' + esc(freeValue) + '</b></span></div></div>';
    }

    function perfSkeletonHtml() {
        let html = '<div class="perf-grid">';
        for (let i = 0; i < 5; i++) {
            html += '<div class="perf-card' + (i === 0 ? ' cpu-card' : '') + '">'
                + '<div class="skeleton line" style="width:54px"></div>'
                + '<div class="skeleton" style="flex:1;min-height:' + (i === 0 ? '96px' : '50px')
                + ';margin-top:10px"></div>'
                + '<div class="skeleton line tiny" style="margin-top:8px;width:46%"></div></div>';
        }
        return html + '</div>';
    }

    // ---------------------------------------------------------------------
    // 性能页
    // ---------------------------------------------------------------------

    function renderPerformance() {
        if (!el.perfContent) return;
        const s = state.system;
        const device = s && s.device;
        el.perfUptime.textContent = device && device.uptimeSec != null
            ? '已运行 ' + fmtUptime(device.uptimeSec) : '';
        if (!s) {
            el.perfContent.innerHTML = perfSkeletonHtml();
            return;
        }
        if (state.perfFocus) {
            el.perfContent.innerHTML = perfDetailHtml(state.perfFocus);
        } else {
            el.perfContent.innerHTML = perfGridHtml();
        }
    }

    function perfGridHtml() {
        const s = state.system;
        const cpu = s.cpu || {};
        const mem = s.memory || {};
        const storage = s.storage || {};
        const net = s.network || {};
        const battery = s.battery || {};
        const C = themeColors();
        const h = state.hist;
        const cpuPct = typeof cpu.usage === 'number' && cpu.usage >= 0 ? cpu.usage : 0;
        const memPct = mem.total > 0 ? mem.used / mem.total * 100 : 0;
        const storagePct = storage.total > 0 ? storage.used / storage.total * 100 : 0;
        const batteryPct = battery.level >= 0 ? battery.level : 0;
        const avgCpu = average(h.cpu);
        const coreCount = cpu.count || (s.device && s.device.cores) || 0;
        const n = Number(net.rxRate) || 0;
        const t = Number(net.txRate) || 0;
        const cpuChart = chartSvg([{ values: h.cpu, color: C.accent, fill: true }], { max: 100, height: 96 });
        const memChart = chartSvg([{ values: h.mem, color: C.violet, fill: true }], { max: 100, height: 64 });
        const netChartMax = niceMax(Math.max(n, t, 1, ...h.netRx, ...h.netTx) * 1.15);
        const netChart = chartSvg([
            { values: h.netRx, color: C.accent, fill: true, fillOpacity: 0.14 },
            { values: h.netTx, color: C.green, fill: false }
        ], { max: netChartMax, height: 64 });
        const cpuCard = '<button type="button" class="perf-card cpu-card" data-action="open-perf" data-perf="cpu">'
            + '<div class="perf-head"><span class="perf-title">' + svgIcon('cpu') + 'CPU</span>'
            + '<span class="perf-percent">' + fmtPercent(cpu.usage) + '</span></div>'
            + '<div class="perf-chart">' + cpuChart + '</div>'
            + '<div class="perf-foot"><span>' + (coreCount || '—') + ' 个逻辑核心</span>'
            + '<span>平均 ' + (avgCpu == null ? '—' : fmtPercent(avgCpu)) + '</span></div></button>';
        const memoryCard = '<button type="button" class="perf-card" data-action="open-perf" data-perf="memory">'
            + '<div class="perf-head"><span class="perf-title">' + svgIcon('memory') + '内存</span>'
            + '<span class="perf-percent">' + fmtPercent(memPct) + '</span></div>'
            + '<div class="perf-chart">' + memChart + '</div>'
            + '<div class="perf-foot"><span>已用 ' + fmtBytes(mem.used) + '</span>'
            + '<span>可用 ' + fmtBytes(mem.available) + '</span></div></button>';
        const storageCard = '<button type="button" class="perf-card" data-action="open-perf" data-perf="storage">'
            + '<div class="perf-head"><span class="perf-title">' + svgIcon('storage') + '存储</span>'
            + '<span class="perf-percent">' + fmtPercent(storagePct) + '</span></div>'
            + '<div class="perf-chart" style="display:flex;align-items:center">'
            + '<div class="perf-bar" style="width:100%;margin:0;background:var(--surface-3)">'
            + '<i style="width:' + clamp(storagePct, 0, 100).toFixed(1) + '%;background:' + C.green
            + '"></i></div></div>'
            + '<div class="perf-foot"><span>已用 ' + fmtBytes(storage.used) + '</span>'
            + '<span>可用 ' + fmtBytes(storage.free) + '</span></div></button>';
        const networkCard = '<button type="button" class="perf-card" data-action="open-perf" data-perf="network">'
            + '<div class="perf-head"><span class="perf-title">' + svgIcon('network') + '网络</span>'
            + '<span class="perf-percent small">' + (net.type === 'none' ? '未连接' : '↓ ' + fmtRate(n))
            + '</span></div>'
            + '<div class="perf-chart">' + netChart + '</div>'
            + '<div class="perf-foot"><span>' + (net.type === 'none' ? '无活动连接' : '↑ ' + fmtRate(t))
            + '</span><span>' + networkLabel(net.type) + '</span></div></button>';
        const batteryCard = '<button type="button" class="perf-card" data-action="open-perf" data-perf="battery">'
            + '<div class="perf-head"><span class="perf-title">' + svgIcon('battery') + '电池</span>'
            + '<span class="perf-percent">' + fmtPercent(battery.level) + '</span></div>'
            + '<div class="perf-chart" style="display:flex;align-items:center">'
            + '<div class="perf-bar" style="width:100%;margin:0;background:var(--surface-3)">'
            + '<i style="width:' + clamp(batteryPct, 0, 100).toFixed(1) + '%;background:'
            + (batteryPct <= 15 ? C.red : batteryPct <= 30 ? C.amber : C.green) + '"></i></div></div>'
            + '<div class="perf-foot"><span>'
            + (battery.temperature > 0 ? fmtTemp(battery.temperature) : '温度 —') + '</span>'
            + '<span>' + (battery.charging ? '充电中' : '使用中') + '</span></div></button>';
        return '<div class="perf-grid">' + cpuCard + memoryCard + storageCard + networkCard
            + batteryCard + '</div>';
    }

    function fmtTemp(value) {
        if (value == null || !isFinite(value) || value <= 0) return '—';
        return trimNumber(value, 1) + '°C';
    }

    function perfDetailHeader(icon, title, big, sub, smallValue) {
        return '<div class="perf-detail-head"><div class="perf-detail-title">' + svgIcon(icon)
            + '<div><small>性能</small><h2>' + esc(title) + '</h2></div></div>'
            + '<div class="perf-detail-value' + (smallValue ? ' smaller' : '') + '">' + esc(big)
            + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>';
    }

    function backButtonHtml() {
        return '<button type="button" class="back-btn" data-action="perf-back">'
            + svgIcon('chevronLeft') + '性能</button>';
    }

    function perfDetailHtml(type) {
        const s = state.system;
        const C = themeColors();
        const h = state.hist;
        const head = backButtonHtml();
        if (type === 'cpu') {
            const cpu = s.cpu || {};
            const coresNow = Array.isArray(cpu.cores) ? cpu.cores : [];
            const maxCore = coresNow.reduce(function (max, v) {
                return (typeof v === 'number' && v > max) ? v : max;
            }, -1);
            const coreHtml = h.cores.length
                ? '<div><div class="core-title">各核心</div><div class="core-grid">'
                    + h.cores.map(function (series, i) {
                        const now = coresNow[i];
                        const value = (typeof now === 'number' && now >= 0) ? now
                            : (series.length ? series[series.length - 1] : -1);
                        return '<div class="core-card"><div class="core-head"><span>核心 ' + (i + 1)
                            + '</span><span>' + fmtPercent(value) + '</span></div>'
                            + '<div class="core-chart">'
                            + chartSvg([{ values: series, color: C.accent, fill: true }],
                                { max: 100, grid: false, height: 44 })
                            + '</div></div>';
                    }).join('') + '</div></div>'
                : '';
            return '<div class="perf-detail">' + head
                + perfDetailHeader('cpu', 'CPU', fmtPercent(cpu.usage), '总体使用率')
                + chartFrame([{ values: h.cpu, color: C.accent, fill: true }], 100, percentLabels())
                + statTiles([
                    ['当前使用率', fmtPercent(cpu.usage)],
                    ['逻辑核心', String(cpu.count || (s.device && s.device.cores) || '—')],
                    ['近期平均', h.cpu.length ? fmtPercent(average(h.cpu)) : '—'],
                    ['最高核心', maxCore >= 0 ? fmtPercent(maxCore) : '—']
                ])
                + coreHtml + '</div>';
        }
        if (type === 'memory') {
            const mem = s.memory || {};
            const total = Number(mem.total) || 0;
            const used = Number(mem.used) || 0;
            const pct = total > 0 ? used / total * 100 : 0;
            const swapUsed = mem.swapTotal > 0
                ? Math.max(0, mem.swapTotal - (Number(mem.swapFree) || 0)) : null;
            return '<div class="perf-detail">' + head
                + perfDetailHeader('memory', '内存', fmtPercent(pct), '已用 ' + fmtBytes(mem.used))
                + chartFrame([{ values: h.mem, color: C.violet, fill: true }], 100, percentLabels())
                + statTiles([
                    ['使用中', fmtBytes(mem.used)],
                    ['可用', fmtBytes(mem.available)],
                    ['缓存', fmtBytes(mem.cached)],
                    ['交换已用', swapUsed == null ? '—' : fmtBytes(swapUsed)]
                ])
                + compositionBar('内存组成', '使用中', fmtBytes(mem.used), '可用',
                    fmtBytes(mem.available), pct, C.violet) + '</div>';
        }
        if (type === 'storage') {
            const storage = s.storage || {};
            const total = Number(storage.total) || 0;
            const used = Number(storage.used) || 0;
            const pct = total > 0 ? used / total * 100 : 0;
            return '<div class="perf-detail">' + head
                + perfDetailHeader('storage', '存储', fmtPercent(pct), '已用 ' + fmtBytes(storage.used))
                + compositionBar('数据分区容量', '已用', fmtBytes(storage.used), '可用',
                    fmtBytes(storage.free), pct, C.green)
                + statTiles([
                    ['已用', fmtBytes(storage.used)],
                    ['可用', fmtBytes(storage.free)],
                    ['总计', fmtBytes(storage.total)],
                    ['使用率', fmtPercent(pct)]
                ]) + '</div>';
        }
        if (type === 'network') {
            const net = s.network || {};
            const rx = Number(net.rxRate) || 0;
            const tx = Number(net.txRate) || 0;
            const maxRate = niceMax(Math.max(rx, tx, 1, ...h.netRx, ...h.netTx) * 1.15);
            const labels = [1, 0.75, 0.5, 0.25, 0].map(function (t) {
                return fmtRate(maxRate * t);
            });
            const link = net.downKbps > 0
                ? fmtKbps(net.downKbps) + ' / ' + fmtKbps(net.upKbps) : '—';
            return '<div class="perf-detail">' + head
                + perfDetailHeader('network', '网络',
                    net.type === 'none' ? '未连接' : '↓ ' + fmtRate(rx),
                    net.type === 'none' ? '' : '↑ ' + fmtRate(tx), true)
                + chartFrame([
                    { values: h.netRx, color: C.accent, fill: true, fillOpacity: 0.14 },
                    { values: h.netTx, color: C.green, fill: false }
                ], maxRate, labels)
                + statTiles([
                    ['连接类型', networkLabel(net.type)],
                    ['下载速率', fmtRate(rx)],
                    ['上传速率', fmtRate(tx)],
                    ['链路带宽', link],
                    ['累计接收', fmtBytes(net.rxTotal)],
                    ['累计发送', fmtBytes(net.txTotal)]
                ]) + '</div>';
        }
        if (type === 'battery') {
            const b = s.battery || {};
            const level = b.level >= 0 ? b.level : 0;
            return '<div class="perf-detail">' + head
                + perfDetailHeader('battery', '电池', fmtPercent(b.level),
                    b.charging ? '充电中' : '使用中')
                + compositionBar('电量', '剩余', fmtPercent(b.level), '已消耗',
                    fmtPercent(b.level >= 0 ? 100 - b.level : null), level, C.green)
                + statTiles([
                    ['电量', fmtPercent(b.level)],
                    ['温度', fmtTemp(b.temperature)],
                    ['状态', b.charging ? '充电中' : '使用中'],
                    ['健康', healthLabel(b.health)],
                    ['电压', b.voltage > 0 ? trimNumber(b.voltage / 1000, 2) + ' V' : '—']
                ]) + '</div>';
        }
        return '<div class="perf-detail">' + head
            + perfDetailHeader('performance', '性能', '', '')
            + emptyState('performance', '没有这个性能项目', '返回性能页查看其他指标。') + '</div>';
    }

    // ---------------------------------------------------------------------
    // 应用历史与启动
    // ---------------------------------------------------------------------

    function renderHistory() {
        const meta = state.appMeta;
        if (!meta.loaded) {
            el.historyNotice.innerHTML = '';
            el.historyContent.innerHTML = listSkeleton(5);
            return;
        }
        if (!meta.usageAccess) {
            el.historyNotice.innerHTML = '<div class="notice accent">' + svgIcon('history')
                + '<p><strong>需要「使用情况访问权限」</strong><br>授权后才能读取各应用在前台的使用时长和最近使用时间。</p>'
                + '<button type="button" class="btn small primary" data-action="open-usage-settings">去开启</button></div>';
            el.historyContent.innerHTML = '<div class="card">'
                + emptyState('history', '应用历史暂不可用',
                    '在系统设置中为任务管理器开启使用情况访问权限，返回后会自动刷新。')
                + '</div>';
            return;
        }
        el.historyNotice.innerHTML = '';
        if (!state.apps.length) {
            el.historyContent.innerHTML = '<div class="card">'
                + emptyState('history', '最近 ' + meta.periodHours + ' 小时没有应用使用记录',
                    '使用几个应用后再回来看看。')
                + '</div>';
            return;
        }
        const rows = state.apps.map(function (app) {
            const icon = iconHtml(app.label || app.pkg, app.pkg, 'app-icon');
            const active = app.active ? '<span class="chip tiny accent">正在使用</span>' : '';
            return '<div class="history-row">'
                + '<div class="history-main">' + icon + '<div>'
                + '<strong>' + esc(app.label || app.pkg) + '</strong>'
                + '<small>' + (Number(app.launches) || 0) + ' 次启动 · 上次使用 '
                + esc(fmtClockDate(app.lastUsed)) + '</small></div></div>'
                + '<div class="history-usage"><strong>' + esc(fmtDuration(app.foregroundTime))
                + '</strong>' + active + '</div></div>';
        }).join('');
        el.historyContent.innerHTML = '<div class="list-card">'
            + '<div class="list-head"><span>应用</span><span>前台使用时长</span></div>'
            + rows + '</div>';
        observeIcons(el.historyContent);
    }

    function startupSummaryHtml() {
        const active = isShizukuActive();
        const busy = state.startupBusy;
        const third = state.startup.filter(function (item) { return !item.system; });
        const restricted = third.filter(function (item) { return item.restricted; }).length;
        const restorable = third.length - restricted;
        const systemCount = state.startup.filter(function (item) {
            return item.system;
        }).length;
        let actions;
        if (busy) {
            actions = '<div class="startup-actions"><span class="startup-busy">正在处理自启动…</span></div>';
        } else if (state.startupConfirm && active && restorable > 0) {
            actions = '<div class="startup-confirm"><p>将限制 <b>' + restorable
                + '</b> 个第三方应用的后台运行，以阻止它们随开机自动启动；系统应用不受影响。</p>'
                + '<div class="startup-actions">'
                + '<button type="button" class="btn small primary" data-action="confirm-startup-clean">确认限制</button>'
                + '<button type="button" class="btn small secondary" data-action="cancel-startup-clean">取消</button>'
                + '</div></div>';
        } else {
            const canClean = active && restorable > 0;
            const canRestore = active && restorable < third.length;
            actions = '<div class="startup-actions">'
                + '<button type="button" class="btn small primary" data-action="ask-startup-clean"'
                + (canClean ? '' : ' disabled') + '>限制自启动</button>'
                + '<button type="button" class="btn small secondary" data-action="restore-startup"'
                + (canRestore ? '' : ' disabled') + '>恢复自启动</button>'
                + '</div>';
        }
        let note;
        if (active) {
            note = '通过 Android AppOps 限制第三方应用的后台运行来阻止开机自启；'
                + '不修改启动接收器组件，可能影响通知和后台同步，可随时恢复。';
        } else if (shizukuBridgeReady()) {
            note = '修改开机自启动需要 Shizuku，请先在设置 → Shizuku 增强中连接。';
        } else {
            note = '浏览器预览：自启动清理需要安装 APK 并连接 Shizuku。';
        }
        return '<div class="startup-summary"><div class="startup-summary-head">'
            + '<div class="startup-summary-title"><span>自启动清理</span>'
            + '<strong>' + restricted + ' 个已限制 · ' + third.length + ' 个第三方启动项</strong>'
            + '<small>' + restorable + ' 个可限制'
            + (systemCount ? ' · ' + systemCount + ' 个系统应用不处理' : '') + '</small>'
            + '</div>' + actions + '</div>'
            + '<p class="startup-note">' + note + '</p></div>';
    }

    async function pollStartupCleanup(timeoutMs) {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            await waitMs(180);
            let poll = null;
            try {
                poll = await api('pollStartupCleanup');
            } catch (error) {
                poll = null;
            }
            if (poll && poll.ready && poll.result) return poll.result;
            if (poll && !poll.running) return null;
        }
        return null;
    }

    function runStartupChange(enable, pkg) {
        if (state.startupBusy) return Promise.resolve(null);
        if (!isShizukuActive()) {
            showToast('修改开机自启动需要 Shizuku');
            return Promise.resolve(null);
        }
        state.startupBusy = true;
        state.startupConfirm = false;
        if (state.page === 'startup') renderStartup();
        return (async function () {
            await waitMs(30);
            let result = null;
            try {
                const start = await api('startStartupCleanup', !!enable, pkg || '');
                if (start && (start.started || start.running)) {
                    result = await pollStartupCleanup(60000);
                } else if (start && start.message) {
                    result = start;
                }
            } catch (error) {
                result = null;
            }
            state.startupBusy = false;
            if (result && result.ok) {
                showToast(result.message || '自启动已修改');
            } else {
                showToast((result && result.message) || '修改自启动失败，请稍后再试');
            }
            if (state.page === 'startup') renderStartup();
            tick(true);
            return result;
        })();
    }

    function renderStartup() {
        const meta = state.startupMeta;
        if (!meta.loaded) {
            el.startupContent.innerHTML = listSkeleton(5);
            return;
        }
        if (!meta.supported) {
            el.startupContent.innerHTML = '<div class="card">'
                + emptyState('warning', '无法读取启动项',
                    meta.error || '当前设备限制了开机自启动组件的查询。')
                + '</div>';
            return;
        }
        if (!state.startup.length) {
            el.startupContent.innerHTML = '<div class="card">'
                + emptyState('startup', '未发现开机自启项',
                    '没有检测到声明了开机启动接收器的可启动应用。')
                + '</div>';
            return;
        }
        const shizuku = isShizukuActive();
        const rows = state.startup.map(function (item) {
            const label = item.label || item.pkg;
            const restricted = !!item.restricted;
            const canToggle = shizuku && !item.system;
            return '<div class="startup-row">'
                + '<button type="button" class="startup-main" data-action="open-app-info" data-pkg="'
                + esc(item.pkg) + '">'
                + iconHtml(item.label || item.pkg, item.pkg, 'app-icon app-icon-sm')
                + '<span class="startup-info"><strong>' + esc(label) + '</strong>'
                + '<small>' + esc(item.pkg) + '</small></span>'
                + '<span class="startup-tags">'
                + (item.system
                    ? (item.enabled
                        ? '<span class="chip tiny green">已启用</span>'
                        : '<span class="chip tiny">已停用</span>')
                    : (restricted
                        ? '<span class="chip tiny green">已限制</span>'
                        : '<span class="chip tiny">可自启</span>'))
                + (item.system
                    ? '<span class="chip tiny violet">系统</span>'
                    : '<span class="chip tiny">第三方</span>')
                + '</span>' + svgIcon('external') + '</button>'
                + (canToggle
                    ? '<button type="button" class="btn small secondary startup-action" '
                        + 'data-action="toggle-startup" data-pkg="' + esc(item.pkg) + '" '
                        + 'data-enable="' + (restricted ? '1' : '0') + '" '
                        + (state.startupBusy ? 'disabled ' : '')
                        + 'aria-label="' + (restricted ? '恢复' : '限制') + ' '
                        + esc(label) + '的自启动">' + (restricted ? '恢复' : '限制') + '</button>'
                    : '')
                + '</div>';
        }).join('');
        el.startupContent.innerHTML = startupSummaryHtml() + '<div class="list-card">'
            + '<div class="list-head"><span>应用</span><span>开机启动</span></div>'
            + rows + '</div>';
        observeIcons(el.startupContent);
    }

    // ---------------------------------------------------------------------
    // 游戏模式
    // ---------------------------------------------------------------------

    function gameSkeletonHtml() {
        let html = '';
        for (let i = 0; i < 4; i++) {
            html += '<div class="game-card game-card-skeleton">'
                + '<div class="skeleton" style="width:46px;height:46px;border-radius:12px"></div>'
                + '<div class="skeleton line" style="width:68%;margin-top:11px"></div>'
                + '<div class="skeleton line tiny" style="width:42%;margin-top:6px"></div>'
                + '</div>';
        }
        return html;
    }

    function renderGameHero() {
        if (!el.gameHero) return;
        const mem = state.system && state.system.memory;
        const cpu = state.system && state.system.cpu;
        const thermal = state.system && state.system.thermal;
        const hasMemory = mem && mem.total > 0;
        const free = hasMemory ? Number(mem.available) : null;
        const freePct = hasMemory ? clamp(free / mem.total * 100, 0, 100) : 0;
        el.gameMemoryValue.textContent = free != null ? fmtBytes(free) : '—';
        el.gameMemoryBar.style.width = freePct.toFixed(1) + '%';
        if (el.gameUsedValue) {
            el.gameUsedValue.textContent = hasMemory
                ? fmtPercent(mem.used / mem.total * 100) : '—';
        }
        if (el.gameCpuValue) {
            el.gameCpuValue.textContent = cpu && typeof cpu.usage === 'number'
                ? fmtPercent(cpu.usage) : '—';
        }
        if (el.gameThermalValue) {
            const status = thermal && typeof thermal.status === 'number'
                ? thermal.status : -1;
            el.gameThermalValue.textContent = thermal && thermal.label
                ? thermal.label : '—';
            el.gameThermalValue.classList.toggle('warn', status >= 1 && status < 3);
            el.gameThermalValue.classList.toggle('bad', status >= 3);
        }
        if (el.gameChannelValue) {
            el.gameChannelValue.textContent = isShizukuActive()
                ? 'Shizuku ' + (state.shizuku.uid === 0 ? 'root' : 'shell')
                : (NATIVE ? '普通模式' : '演示模式');
        }
        el.gameModeSwitch.classList.toggle('on', state.gameMode);
        el.gameModeSwitch.setAttribute('aria-checked', state.gameMode ? 'true' : 'false');
        el.gameHero.classList.toggle('active', state.gameMode);
        el.gameBoostBtn.disabled = state.gameBoost.busy;
        el.gameBoostBtn.classList.toggle('busy', state.gameBoost.busy);
        el.gameBoostLabel.textContent = state.gameBoost.busy ? '加速中…' : '一键加速';

        let sub;
        if (state.gameBoost.busy) {
            sub = '正在清理后台进程…';
        } else if (!state.system) {
            sub = '正在读取系统内存…';
        } else if (state.gameBoost.lastAt) {
            const ago = formatAgo(Date.now() - state.gameBoost.lastAt);
            sub = state.gameBoost.lastFreed > 0
                ? '上次加速释放 ' + fmtBytes(state.gameBoost.lastFreed) + ' · ' + ago
                : '上次已清理后台 · ' + ago;
        } else if (state.gameMode) {
            sub = '游戏模式已开启，从本页启动游戏前会自动加速';
        } else {
            sub = '开启自动加速后，从本页启动游戏前会自动清理后台';
        }
        el.gameHeroSub.textContent = sub;
    }

    function renderGameList() {
        if (!el.gameGrid) return;
        state.renderedGameRevision = state.gameRevision;
        el.gameCount.textContent = state.games.length ? String(state.games.length) : '';
        if (!state.gamesLoaded) {
            el.gameGrid.innerHTML = gameSkeletonHtml();
            return;
        }
        if (!state.games.length) {
            const title = state.gameError ? '无法读取游戏列表' : '还没有游戏';
            const hint = state.gameError
                ? '请稍后重试，或从应用列表手动添加。'
                : '自动识别到的游戏会出现在这里，也可以从应用列表手动添加。';
            el.gameGrid.innerHTML = emptyState(
                'gamepad',
                title,
                hint,
                state.gameError ? ''
                    : '<button type="button" class="btn small secondary" data-action="open-add-game">'
                        + svgIcon('plus') + '添加游戏</button>'
            );
            return;
        }
        const cards = state.games.map(function (game) {
            const pinned = !!game.pinned;
            const label = game.label || game.pkg;
            return '<div class="game-card' + (pinned ? ' pinned' : '') + '">'
                + '<button type="button" class="game-card-main" data-action="launch-game" data-pkg="'
                + esc(game.pkg) + '">'
                + iconHtml(label, game.pkg, 'app-icon app-icon-lg')
                + '<span class="game-card-name">' + esc(label) + '</span>'
                + '<span class="game-card-meta">' + (state.gameMode ? '加速启动' : '启动') + '</span>'
                + '</button>'
                + (pinned
                    ? '<button type="button" class="game-card-remove" data-action="remove-game" data-pkg="'
                        + esc(game.pkg) + '" aria-label="移除' + esc(label) + '">'
                        + svgIcon('close') + '</button>'
                    : '')
                + '</div>';
        }).join('');
        el.gameGrid.innerHTML = cards;
        observeIcons(el.gameGrid);
    }

    function addGameSheetHtml() {
        let body;
        let hasCandidates = false;
        if (state.gameCandidatesLoading || !state.gameCandidatesLoaded) {
            body = listSkeleton(4);
        } else if (state.gameCandidatesError) {
            body = emptyState('warning', '无法读取应用列表',
                state.gameCandidatesError);
        } else {
            const existing = new Set(state.games.map(function (game) { return game.pkg; }));
            const candidates = state.gameCandidates.filter(function (app) {
                return app && app.pkg && !existing.has(app.pkg) && !app.game;
            });
            hasCandidates = candidates.length > 0;
            if (!hasCandidates) {
                body = emptyState('gamepad', '没有可添加的应用',
                    '所有可启动应用都已经在游戏列表里了。');
            } else {
                body = '<div id="gameCandidateList">' + candidates.map(function (app) {
                    const label = app.label || app.pkg;
                    const search = (label + ' ' + app.pkg).toLowerCase();
                    return '<button type="button" class="candidate-row" data-action="pin-game" '
                        + 'data-pkg="' + esc(app.pkg) + '" data-search="' + esc(search) + '">'
                        + iconHtml(label, app.pkg, 'app-icon')
                        + '<span class="candidate-info"><strong>' + esc(label) + '</strong>'
                        + '<small>' + esc(app.pkg) + '</small></span>'
                        + '<span class="candidate-add">' + svgIcon('plus') + '</span></button>';
                }).join('') + '</div>'
                    + '<div class="empty hidden" id="gameCandidateNone">'
                    + svgIcon('search') + '<strong>没有匹配的应用</strong>'
                    + '<p>换一个关键词试试。</p></div>';
            }
        }
        return '<div class="sheet-grab"></div>'
            + '<div class="sheet-head"><div class="sheet-title"><h3>添加游戏</h3>'
            + '<p>从应用列表中选择要加入游戏模式的应用</p></div>'
            + '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="关闭">'
            + svgIcon('close') + '</button></div>'
            + (hasCandidates
                ? '<label class="search-box sheet-search">' + svgIcon('search')
                    + '<input id="gameAppSearch" type="search" placeholder="搜索应用" '
                    + 'autocomplete="off" autocapitalize="off" spellcheck="false"></label>'
                : '')
            + body;
    }

    function openAddGameSheet() {
        state.gameCandidates = [];
        state.gameCandidatesLoaded = false;
        state.gameCandidatesLoading = true;
        state.gameCandidatesError = null;
        openSheet('add-game');
        api('getLaunchableApps').then(function (result) {
            if (result && result.error) throw new Error(result.error);
            state.gameCandidates = Array.isArray(result && result.apps)
                ? result.apps : [];
        }).catch(function () {
            state.gameCandidatesError = '读取应用列表失败';
        }).then(function () {
            state.gameCandidatesLoaded = true;
            state.gameCandidatesLoading = false;
            if (state.sheetMode === 'add-game') renderSheet(true);
        });
    }

    function toggleGameMode() {
        state.gameMode = !state.gameMode;
        setStored('tm.gameMode', state.gameMode ? '1' : '0');
        state.gameRevision++;
        showToast(state.gameMode
            ? '游戏模式已开启：从本页启动游戏前自动加速'
            : '游戏模式已关闭');
        renderAll();
    }

    function waitMs(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    async function pollGameBoostResult(timeoutMs) {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            await waitMs(120);
            let poll = null;
            try {
                poll = await api('pollGameBoost');
            } catch (error) {
                poll = null;
            }
            if (poll && poll.ready && poll.result) return poll.result;
            if (poll && !poll.running) return null;
        }
        return null;
    }

    function boostGame(auto) {
        if (gameBoostPromise) return gameBoostPromise;
        gameBoostPromise = (async function () {
            if (state.gameBoost.busy) return null;
            state.gameBoost.busy = true;
            renderGameHero();
            await waitMs(40);
            let result = null;
            try {
                const start = await api('startGameBoost');
                if (start && (start.started || start.running)) {
                    result = await pollGameBoostResult(9000);
                } else if (start && start.message) {
                    result = start;
                }
            } catch (error) {
                result = null;
            }
            state.gameBoost.busy = false;
            if (result && result.ok) {
                state.gameBoost.lastFreed = Number(result.freedBytes) || 0;
                state.gameBoost.lastAt = Date.now();
                state.gameBoost.lastMethod = result.method || '';
                setStored('tm.lastBoostFreed', String(state.gameBoost.lastFreed));
                setStored('tm.lastBoostAt', String(state.gameBoost.lastAt));
                setStored('tm.lastBoostMethod', state.gameBoost.lastMethod);
                if (!auto) {
                    showToast(state.gameBoost.lastFreed > 0
                        ? '已释放 ' + fmtBytes(state.gameBoost.lastFreed) + ' 内存'
                        : (result.message || '已清理后台'));
                }
            } else if (!auto) {
                showToast((result && result.message) || '加速超时，请稍后再试');
            }
            renderGameHero();
            if (!auto) tick(true);
            return result;
        })();
        return gameBoostPromise.finally(function () {
            gameBoostPromise = null;
        });
    }

    async function launchGame(pkg) {
        if (state.gameLaunching) return;
        state.gameLaunching = true;
        try {
            if (state.gameMode) {
                await boostGame(true);
            } else if (gameBoostPromise) {
                // 已有手动加速在跑时不抢先启动游戏，避免后台清理误伤刚拉起的游戏。
                await gameBoostPromise;
            }
            const result = await api('launchApp', pkg);
            if (result && result.ok) {
                if (!NATIVE) showToast('演示模式：已模拟启动游戏');
            } else {
                showToast((result && result.message) || '无法启动这个游戏');
            }
        } catch (error) {
            showToast('启动游戏失败');
        } finally {
            state.gameLaunching = false;
        }
    }

    async function pinGame(pkg) {
        let result = null;
        try {
            result = await api('setPinnedGame', pkg, true);
        } catch (error) {
            result = null;
        }
        if (!result || !result.ok) {
            showToast((result && result.message) || '添加游戏失败');
            return;
        }
        closeSheet();
        showToast('已添加到游戏列表');
        await loadGames(true);
        renderAll();
    }

    async function removeGame(pkg) {
        const game = state.games.filter(function (item) {
            return item.pkg === pkg;
        })[0];
        if (!game || !game.pinned) return;
        let result = null;
        try {
            result = await api('setPinnedGame', pkg, false);
        } catch (error) {
            result = null;
        }
        if (!result || !result.ok) {
            showToast((result && result.message) || '移除失败');
            return;
        }
        showToast('已从游戏列表移除');
        await loadGames(true);
        renderAll();
    }

    function refreshGamesNow(button) {
        if (button) {
            button.classList.add('spinning');
            setTimeout(function () { button.classList.remove('spinning'); }, 600);
        }
        loadGames(true).then(function () {
            renderAll();
            if (state.sheetMode === 'add-game') renderSheet(true);
        });
    }

    // ---------------------------------------------------------------------
    // 空间清理
    // ---------------------------------------------------------------------

    function renderCleanup() {
        if (!el.cleanupFree) return;
        const storage = state.system && state.system.storage;
        const hasStorage = storage && storage.total > 0;
        const freePct = hasStorage
            ? clamp(storage.free / storage.total * 100, 0, 100) : 0;
        el.cleanupFree.textContent = hasStorage ? fmtBytes(storage.free) : '—';
        el.cleanupBar.style.width = freePct.toFixed(1) + '%';
        el.cleanupTotal.textContent = hasStorage ? fmtBytes(storage.total) : '—';
        el.cleanupUsed.textContent = hasStorage ? fmtBytes(storage.used) : '—';
        const shizuku = isShizukuActive();
        el.cleanupChannel.textContent = shizuku ? 'Shizuku' : '仅本应用';
        el.cleanupMainBtn.disabled = state.cleanup.busy;
        el.cleanupMainLabel.textContent = state.cleanup.busy
            ? '清理中…'
            : (shizuku ? '清理全部缓存' : '清理本应用缓存');
        el.cleanupOwnRow.classList.toggle('hidden', !shizuku);
        el.cleanupOwnBtn.disabled = state.cleanup.busy;
        el.cleanupHint.textContent = shizuku
            ? '已连接 Shizuku：将清理所有应用的临时缓存，不会删除应用数据。'
            : '未连接 Shizuku：当前只能清理本应用缓存；开启 Shizuku 后可清理其它应用缓存。';
        let sub;
        if (state.cleanup.busy) {
            sub = '正在清理缓存，请稍候…';
        } else if (state.cleanup.lastAt) {
            const ago = formatAgo(Date.now() - state.cleanup.lastAt);
            sub = state.cleanup.lastFreed > 0
                ? '上次清理释放 ' + fmtBytes(state.cleanup.lastFreed) + ' · ' + ago
                : '上次已清理缓存 · ' + ago;
        } else if (hasStorage) {
            sub = '共 ' + fmtBytes(storage.total) + ' · 已用 ' + fmtBytes(storage.used);
        } else {
            sub = '正在读取存储信息…';
        }
        el.cleanupSub.textContent = sub;
    }

    async function pollStorageCleanup(timeoutMs) {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            await waitMs(150);
            let poll = null;
            try {
                poll = await api('pollStorageCleanup');
            } catch (error) {
                poll = null;
            }
            if (poll && poll.ready && poll.result) return poll.result;
            if (poll && !poll.running) return null;
        }
        return null;
    }

    function runCleanup(allApps) {
        if (state.cleanup.busy) return Promise.resolve(null);
        state.cleanup.busy = true;
        renderCleanup();
        return (async function () {
            await waitMs(30);
            let result = null;
            try {
                const start = await api('startStorageCleanup', !!allApps);
                if (start && (start.started || start.running)) {
                    result = await pollStorageCleanup(35000);
                } else if (start && start.message) {
                    result = start;
                }
            } catch (error) {
                result = null;
            }
            state.cleanup.busy = false;
            if (result && result.ok) {
                state.cleanup.lastFreed = Number(result.freedBytes) || 0;
                state.cleanup.lastAt = Date.now();
                state.cleanup.lastMode = result.mode || (allApps ? 'all' : 'own');
                state.cleanup.lastMethod = result.method || '';
                setStored('tm.lastCleanFreed', String(state.cleanup.lastFreed));
                setStored('tm.lastCleanAt', String(state.cleanup.lastAt));
                setStored('tm.lastCleanMode', state.cleanup.lastMode);
                setStored('tm.lastCleanMethod', state.cleanup.lastMethod);
                showToast((result.message || '缓存已清理')
                    + (state.cleanup.lastFreed > 0
                        ? '，释放 ' + fmtBytes(state.cleanup.lastFreed) : ''));
            } else {
                showToast((result && result.message) || '清理超时，请稍后再试');
            }
            renderCleanup();
            tick(true);
            return result;
        })();
    }

    // ---------------------------------------------------------------------
    // Sheet：进程详情 / 选项
    // ---------------------------------------------------------------------

    function openSheet(mode) {
        state.sheetMode = mode;
        renderSheet(true);
        el.sheet.classList.add('open');
        el.sheetBackdrop.classList.add('open');
        syncBackIntercept();
    }

    function closeSheet() {
        if (!state.sheetMode) return;
        state.sheetMode = null;
        state.confirmKill = false;
        state.selectedKey = null;
        el.sheet.classList.remove('open');
        el.sheetBackdrop.classList.remove('open');
        const rows = document.querySelectorAll('.process-row.selected');
        for (let i = 0; i < rows.length; i++) rows[i].classList.remove('selected');
        syncBackIntercept();
    }

    function renderSheet(resetScroll) {
        if (!state.sheetMode) return;
        let html = '';
        if (state.sheetMode === 'process') {
            const p = selectedProcess();
            if (!p) {
                closeSheet();
                return;
            }
            html = processSheetHtml(p);
        } else if (state.sheetMode === 'settings') {
            html = settingsSheetHtml();
        } else if (state.sheetMode === 'shizuku') {
            html = shizukuSheetHtml();
        } else if (state.sheetMode === 'add-game') {
            html = addGameSheetHtml();
        } else {
            return;
        }
        const oldScroll = resetScroll ? 0 : el.sheet.scrollTop;
        el.sheet.innerHTML = html;
        el.sheet.scrollTop = oldScroll;
        observeIcons(el.sheet);
    }

    function processSheetHtml(p) {
        const canInfo = !!p.pkg;
        const canKill = !!p.pkg && p.pkg !== OWN_PACKAGE;
        const forceStop = canKill && canShizukuForceStop(p);
        const killLabel = forceStop ? '强制停止' : '结束任务';
        const groupChip = p.group === 'app'
            ? '<span class="chip accent">前台应用</span>'
            : (p.group === 'background'
                ? '<span class="chip">后台进程</span>'
                : '<span class="chip">系统进程</span>');
        let subtitle = p.pkg || p.cmd || '系统进程';
        if (p.pkg && p.cmd && p.cmd !== p.pkg) subtitle = p.cmd;
        const actionButtons = '<div class="sheet-actions">'
            + '<button type="button" class="btn danger" data-action="ask-kill"'
            + (canKill ? '' : ' disabled') + '>' + svgIcon('stop') + killLabel + '</button>'
            + '<button type="button" class="btn secondary" data-action="open-app-info" data-pkg="'
            + esc(p.pkg || '') + '"' + (canInfo ? '' : ' disabled') + '>'
            + svgIcon('external') + '应用信息</button></div>';
        const confirm = '<div class="confirm-box">'
            + '<div class="confirm-head">' + svgIcon('warning')
            + '<div><strong>' + killLabel + '「' + esc(p.name || '该进程') + '」？</strong>'
            + '<p>' + (forceStop
                ? 'Shizuku 将以 shell/root 权限强制停止该应用，未保存的数据可能丢失。'
                : 'Android 只允许普通应用结束后台进程。前台应用可能继续运行，'
                    + '可在应用信息中强制停止。')
            + '</p></div></div>'
            + '<div class="confirm-actions">'
            + '<button type="button" class="btn secondary" data-action="cancel-kill">取消</button>'
            + '<button type="button" class="btn danger" data-action="confirm-kill">'
            + killLabel + '</button>'
            + '</div></div>';
        let note = 'Android 只允许普通应用结束后台进程；前台应用可能继续运行，'
            + '可前往「应用信息」强制停止。';
        if (!p.pkg) note = '系统进程没有应用包名，无法从任务管理器中结束。';
        if (p.pkg === OWN_PACKAGE) note = '不能结束任务管理器自身。';
        if (forceStop) {
            note = 'Shizuku 已连接，将以 shell/root 权限强制停止该应用；未保存的数据可能丢失。';
        } else if (isShizukuActive() && p.pkg && p.pkg !== OWN_PACKAGE
            && Number(p.uid) < 10000) {
            note = '为保持系统稳定，Shizuku 不会强制停止系统核心应用，只使用普通结束后台进程。';
        }
        const chips = groupChip
            + (p.virtual ? '<span class="chip violet">最近使用</span>' : '')
            + (forceStop ? '<span class="chip green">Shizuku</span>' : '')
            + '<span class="chip">PID ' + (p.pid || '—') + '</span>';
        return '<div class="sheet-grab"></div>'
            + '<div class="sheet-head">' + iconHtml(p.name, p.pkg, 'app-icon app-icon-lg')
            + '<div class="sheet-title"><h3>' + esc(p.name || '未命名进程') + '</h3>'
            + '<p>' + esc(subtitle) + '</p></div>'
            + '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="关闭">'
            + svgIcon('close') + '</button></div>'
            + '<div class="sheet-chips">' + chips + '</div>'
            + '<div class="detail-stats">'
            + '<div class="detail-stat"><span>CPU</span><strong>'
            + (p.virtual ? '—' : fmtPercent(p.cpu)) + '</strong></div>'
            + '<div class="detail-stat"><span>内存</span><strong>'
            + (p.virtual ? '—' : fmtBytes(p.memory)) + '</strong></div>'
            + '<div class="detail-stat"><span>CPU 时间</span><strong>'
            + (p.virtual ? '—' : fmtDuration(p.cpuTimeMs)) + '</strong></div>'
            + '<div class="detail-stat"><span>线程</span><strong>'
            + (p.virtual ? '—' : (p.threads == null ? '—' : p.threads)) + '</strong></div>'
            + '<div class="detail-stat"><span>UID</span><strong>'
            + (p.uid == null || p.uid < 0 ? '—' : p.uid) + '</strong></div>'
            + '<div class="detail-stat"><span>状态</span><strong>'
            + esc(p.virtual ? '最近使用' : (p.state || '—')) + '</strong></div>'
            + '</div>'
            + (state.confirmKill ? confirm : actionButtons)
            + '<p class="sheet-note">' + esc(note) + '</p>';
    }

    function shizukuStatusText() {
        if (!shizukuBridgeReady()) return '不可用';
        const s = state.shizuku;
        if (!s.loaded) return '正在检测…';
        if (s.error) return s.error;
        if (s.granted && s.running) return '已连接 · ' + (s.uid === 0 ? 'root' : 'shell');
        if (s.running) return s.preV11 ? '版本过低' : '等待授权';
        if (s.installed) return '服务未运行';
        return '未安装';
    }

    function shizukuSheetHtml() {
        const s = state.shizuku;
        let tone = 'pending';
        let icon = 'info';
        let title = '正在检测 Shizuku…';
        let desc = '正在查找 Shizuku 服务。';
        let buttons = [];

        if (!shizukuBridgeReady()) {
            title = '当前环境不支持';
            desc = 'Shizuku 仅在安装的 APK 中可用。';
        } else if (!s.loaded) {
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        } else if (s.error) {
            tone = 'bad';
            icon = 'warning';
            title = '无法检测 Shizuku';
            desc = s.error + '。请确认 Shizuku 正在运行后重新检测。';
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        } else if (s.running && s.preV11) {
            tone = 'bad';
            icon = 'warning';
            title = 'Shizuku 版本过低';
            desc = '需要 Shizuku v11 或更高版本。请更新 Shizuku 后重试。';
            if (s.installed) buttons.push({ action: 'open-shizuku-manager', label: '打开 Shizuku', cls: 'secondary' });
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        } else if (s.running && s.granted) {
            if (s.snapshotError) {
                tone = 'bad';
                icon = 'warning';
                title = '已授权，但数据读取异常';
                desc = 'Shizuku 已连接，但读取命令失败：' + s.snapshotError
                    + '。可尝试重新启动 Shizuku 或更换版本。';
            } else {
                tone = 'good';
                icon = 'bolt';
                title = 'Shizuku 已连接';
                const mode = s.uid === 0 ? 'root' : 'shell';
                desc = '已通过 ' + mode + ' 身份读取，全部进程和 CPU 数据可用'
                    + (s.version > 0 ? ' · 服务版本 ' + s.version : '') + '。';
            }
            if (s.installed) buttons.push({ action: 'open-shizuku-manager', label: '打开 Shizuku', cls: 'secondary' });
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        } else if (s.running) {
            title = 'Shizuku 已运行，等待授权';
            desc = '点击“授权 Shizuku”，在 Shizuku 弹窗中允许本应用使用 shell 权限。';
            buttons.push({ action: 'request-shizuku', label: '授权 Shizuku', cls: 'primary' });
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        } else if (s.installed) {
            title = 'Shizuku 未运行';
            desc = 'Shizuku 已安装但服务未启动。请先打开 Shizuku，通过无线调试或 root 启动服务，再回到这里。';
            buttons.push({ action: 'open-shizuku-manager', label: '打开 Shizuku', cls: 'primary' });
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        } else {
            title = '未安装 Shizuku';
            desc = '未检测到 Shizuku。请先安装 Shizuku，并在无线调试或 root 模式下启动服务。';
            buttons.push({ action: 'refresh-shizuku', label: '重新检测', cls: 'secondary' });
        }

        return '<div class="sheet-grab"></div>'
            + '<div class="sheet-head"><div class="sheet-title"><h3>Shizuku 增强</h3>'
            + '<p>读取被 Android 限制的进程、CPU，并强制停止普通应用</p></div>'
            + '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="关闭">'
            + svgIcon('close') + '</button></div>'
            + '<div class="shizuku-status ' + tone + '">'
            + '<span class="shizuku-status-icon">' + svgIcon(icon) + '</span>'
            + '<div><strong>' + esc(title) + '</strong><p>' + esc(desc) + '</p></div></div>'
            + '<div class="shizuku-actions">'
            + buttons.map(function (button) {
                return '<button type="button" class="btn ' + button.cls + '" data-action="'
                    + button.action + '">' + button.label + '</button>';
            }).join('')
            + '</div>'
            + '<div class="menu-section">'
            + '<div class="menu-label">开启步骤</div>'
            + '<ol class="tip-list">'
            + '<li>安装 Shizuku，并通过无线调试或 root 启动服务。</li>'
            + '<li>回到任务管理器，点击“授权 Shizuku”，在弹窗中允许。</li>'
            + '<li>授权后会自动连接到全部进程和 CPU 数据，无需重启本应用。</li>'
            + '</ol></div>'
            + '<p class="sheet-note">授权后，任务管理器会以 Shizuku 的 shell/root 身份读取 /proc、'
            + '执行结束任务，所有数据只在本机使用。为保持系统稳定，强制停止仅支持普通应用'
            + '（UID ≥ 10000），不会强制停止系统核心应用。'
            + 'Android 的系统限制可能影响 Shizuku 连接；若失败可尝试重新启动 Shizuku。</p>';
    }

    function openShizukuSheet() {
        state.confirmKill = false;
        openSheet('shizuku');
        if (shizukuBridgeReady()) {
            refreshShizukuStatus(true).then(function () {
                if (state.sheetMode === 'shizuku') renderSheet(false);
            });
        }
    }

    function requestShizukuPermission() {
        if (!shizukuBridgeReady()) {
            showToast('当前环境不支持 Shizuku');
            return;
        }
        try {
            const ok = window.AndroidSystem.requestShizukuPermission();
            if (!ok) {
                showToast('Shizuku 未运行或版本过低');
                return;
            }
            showToast('已请求 Shizuku 授权，请在弹窗中允许');
            setTimeout(function () {
                refreshShizukuStatus(true).then(function () {
                    renderAll();
                    if (state.sheetMode) renderSheet(false);
                });
            }, 1500);
            setTimeout(function () {
                refreshShizukuStatus(true).then(function () {
                    if (state.shizuku.granted) tick(true);
                    else if (state.sheetMode) renderSheet(false);
                });
            }, 4200);
        } catch (error) {
            showToast('无法请求 Shizuku 授权');
        }
    }

    function openShizukuManager() {
        if (!NATIVE) {
            showToast('演示模式：没有 Shizuku');
            return;
        }
        try {
            const ok = window.AndroidSystem.openShizukuManager();
            if (!ok) showToast('无法打开 Shizuku，请确认已安装');
        } catch (error) {
            showToast('无法打开 Shizuku');
        }
    }

    function refreshShizukuNow() {
        if (!shizukuBridgeReady()) return;
        refreshShizukuStatus(true).then(function () {
            renderAll();
            if (state.sheetMode) renderSheet(false);
        });
    }

    function settingsSheetHtml() {
        const intervals = [1000, 2000, 5000];
        const themes = [['auto', '跟随系统'], ['dark', '深色'], ['light', '浅色']];
        return '<div class="sheet-grab"></div>'
            + '<div class="sheet-head"><div class="sheet-title"><h3>设置</h3>'
            + '<p>基础功能与关于</p></div>'
            + '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="关闭">'
            + svgIcon('close') + '</button></div>'
            + '<div class="menu-section first"><div class="menu-label">刷新速度</div><div class="segmented">'
            + intervals.map(function (v) {
                return '<button type="button" class="' + (state.interval === v ? 'active' : '')
                    + '" data-action="set-interval" data-value="' + v + '">' + (v / 1000) + ' 秒</button>';
            }).join('') + '</div></div>'
            + '<div class="menu-section"><div class="menu-label">外观</div><div class="segmented">'
            + themes.map(function (item) {
                return '<button type="button" class="' + (state.theme === item[0] ? 'active' : '')
                    + '" data-action="set-theme" data-value="' + item[0] + '">' + item[1] + '</button>';
            }).join('') + '</div></div>'
            + '<div class="menu-section"><div class="menu-label">使用</div>'
            + '<div class="setting-row"><div><strong>记住上次页面</strong>'
            + '<small>下次打开任务管理器时回到上次停留的页面</small></div>'
            + '<button type="button" class="toggle ' + (state.rememberPage ? 'on' : '') + '" '
            + 'role="switch" aria-checked="' + (state.rememberPage ? 'true' : 'false') + '" '
            + 'aria-label="记住上次页面" data-action="toggle-remember-page"><i></i></button></div>'
            + '<div class="setting-row"><div><strong>减少动画</strong>'
            + '<small>关闭页面切换和导航动效；系统开启减少动态效果时也会生效</small></div>'
            + '<button type="button" class="toggle ' + (state.reduceMotion ? 'on' : '') + '" '
            + 'role="switch" aria-checked="' + (state.reduceMotion ? 'true' : 'false') + '" '
            + 'aria-label="减少动画" data-action="toggle-reduce-motion"><i></i></button></div>'
            + '</div>'
            + (shizukuBridgeReady()
                ? '<div class="menu-section"><div class="menu-label">Shizuku 增强</div>'
                    + '<div class="menu-action-row"><div><strong>' + esc(shizukuStatusText())
                    + '</strong><small>读取全部进程、CPU 与强制停止普通应用</small></div>'
                    + '<button type="button" class="btn small secondary" data-action="open-shizuku">'
                    + '管理</button></div></div>'
                : '')
            + '<div class="menu-section"><div class="menu-label">数据来源</div>'
            + '<p class="menu-about">'
            + (NATIVE
                ? 'CPU、内存、存储、网络、电池和进程来自 Android 系统接口与 /proc；'
                    + '应用历史来自系统使用情况统计。应用没有网络权限。'
                : '浏览器预览使用演示数据；安装 APK 后读取真实系统信息。')
            + '</p></div>'
            + '<div class="menu-section"><div class="menu-label">关于</div>'
            + '<div class="about-head">'
            + '<span class="brand-mark about-logo" aria-hidden="true">' + BRAND_SVG + '</span>'
            + '<div class="about-title"><strong>任务管理器</strong>'
            + '<span>版本 ' + APP_VERSION + '</span></div></div>'
            + '<div class="about-authors"><span>作者</span>'
            + '<span class="author-chip">deepseek</span>'
            + '<span class="author-chip">ximites</span></div>'
            + '</div>';
    }

    function openSettings() {
        state.confirmKill = false;
        openSheet('settings');
        if (shizukuBridgeReady()) {
            refreshShizukuStatus(true).then(function () {
                if (state.sheetMode === 'settings') renderSheet(false);
            });
        }
    }

    function showToast(message) {
        if (!el.toast) return;
        el.toast.textContent = message;
        el.toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            el.toast.classList.remove('show');
        }, 2600);
    }

    async function doKill() {
        const p = selectedProcess();
        if (!p) {
            closeSheet();
            return;
        }
        let result;
        try {
            if (canShizukuForceStop(p)) {
                result = await api('shizukuForceStop', p.pkg);
            } else {
                result = await killProcess(p.pkg || '', p.pid || 0);
            }
        } catch (error) {
            result = { ok: false, message: '结束进程失败' };
        }
        closeSheet();
        if (result && result.ok) {
            showToast(result.message || '已请求结束后台进程');
        } else {
            showToast((result && result.message) || '无法结束该进程');
        }
        setTimeout(function () {
            tick(true);
        }, 320);
    }

    // ---------------------------------------------------------------------
    // 主题
    // ---------------------------------------------------------------------

    function currentThemeIsDark() {
        if (state.theme === 'dark') return true;
        if (state.theme === 'light') return false;
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function applyTheme() {
        const dark = currentThemeIsDark();
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', dark ? '#1B1D21' : '#F3F3F3');
        if (NATIVE) {
            try {
                window.AndroidSystem.setSystemBars(dark);
            } catch (e) {
                // 忽略桥接失败。
            }
        }
    }

    function systemThemeChanged() {
        if (state.theme !== 'auto') return;
        applyTheme();
        renderAll();
        if (state.sheetMode) renderSheet(true);
    }

    // ---------------------------------------------------------------------
    // 渲染入口
    // ---------------------------------------------------------------------

    function renderCurrentPage() {
        if (state.page === 'processes') {
            renderSummary();
            renderProcessNotice();
            if (state.processRevision !== state.renderedProcessRevision) {
                renderProcessList();
            }
        } else if (state.page === 'performance') {
            renderPerformance();
        } else if (state.page === 'games') {
            renderGameHero();
            if (state.gameRevision !== state.renderedGameRevision) {
                renderGameList();
            }
        } else if (state.page === 'cleanup') {
            renderCleanup();
        } else if (state.page === 'history') {
            renderHistory();
        } else if (state.page === 'startup') {
            renderStartup();
        } else if (state.page === 'details') {
            if (state.processRevision !== state.renderedDetailRevision) {
                renderDetails();
            }
        }
    }

    function renderAll() {
        renderTopbar();
        renderErrorBanner();
        renderCurrentPage();
        if (state.sheetMode === 'process') {
            if (!selectedProcess()) closeSheet();
            else renderSheet(false);
        } else if (state.sheetMode === 'shizuku') {
            renderSheet(false);
        }
    }

    // ---------------------------------------------------------------------
    // 事件
    // ---------------------------------------------------------------------

    function setSort(which, key) {
        const sort = state[which];
        if (sort.key === key) {
            sort.dir = sort.dir === 'asc' ? 'desc' : 'asc';
        } else {
            sort.key = key;
            sort.dir = (key === 'name' || key === 'pid') ? 'asc' : 'desc';
        }
        if (which === 'processSort') renderProcessList();
        else renderDetails();
    }

    function handleAction(action, target) {
        switch (action) {
            case 'nav':
                setPage(target.dataset.page);
                break;
            case 'pause':
                togglePause();
                break;
            case 'refresh':
                refreshNow(target.closest('.icon-btn'));
                break;
            case 'open-settings':
                openSettings();
                break;
            case 'toggle-remember-page':
                toggleRememberPage(target);
                break;
            case 'toggle-reduce-motion':
                toggleReduceMotion(target);
                break;
            case 'toggle-game-mode':
                toggleGameMode();
                break;
            case 'boost-game':
                boostGame(false);
                break;
            case 'launch-game':
                launchGame(target.dataset.pkg);
                break;
            case 'open-add-game':
                openAddGameSheet();
                break;
            case 'refresh-games':
                refreshGamesNow(target.closest('.icon-btn'));
                break;
            case 'pin-game':
                pinGame(target.dataset.pkg);
                break;
            case 'remove-game':
                removeGame(target.dataset.pkg);
                break;
            case 'cleanup-main':
                runCleanup(isShizukuActive());
                break;
            case 'cleanup-own':
                runCleanup(false);
                break;
            case 'open-storage-settings':
                openSystemSetting('openStorageSettings');
                break;
            case 'ask-startup-clean':
                if (!state.startupBusy && isShizukuActive()) {
                    state.startupConfirm = true;
                    renderStartup();
                }
                break;
            case 'confirm-startup-clean':
                runStartupChange(false, '');
                break;
            case 'cancel-startup-clean':
                state.startupConfirm = false;
                renderStartup();
                break;
            case 'restore-startup':
                runStartupChange(true, '');
                break;
            case 'toggle-startup':
                runStartupChange(target.dataset.enable === '1', target.dataset.pkg || '');
                break;
            case 'close-sheet':
                closeSheet();
                break;
            case 'open-shizuku':
                openShizukuSheet();
                break;
            case 'refresh-shizuku':
                refreshShizukuNow();
                break;
            case 'request-shizuku':
                requestShizukuPermission();
                break;
            case 'open-shizuku-manager':
                openShizukuManager();
                break;
            case 'clear-process-search':
                state.search = '';
                el.processSearch.value = '';
                el.processClear.classList.add('hidden');
                renderProcessList();
                el.processSearch.focus();
                break;
            case 'clear-detail-search':
                state.detailSearch = '';
                el.detailSearch.value = '';
                el.detailClear.classList.add('hidden');
                renderDetails();
                el.detailSearch.focus();
                break;
            case 'sort-process':
                setSort('processSort', target.dataset.key);
                break;
            case 'sort-detail':
                setSort('detailSort', target.dataset.key);
                break;
            case 'toggle-group':
                if (state.collapsed.has(target.dataset.group)) {
                    state.collapsed.delete(target.dataset.group);
                } else {
                    state.collapsed.add(target.dataset.group);
                }
                renderProcessList();
                break;
            case 'open-process':
                state.selectedKey = target.dataset.key;
                state.confirmKill = false;
                document.querySelectorAll('.process-row').forEach(function (row) {
                    row.classList.toggle('selected', row.dataset.key === state.selectedKey);
                });
                openSheet('process');
                break;
            case 'perf-jump':
                openPerf(target.dataset.perf);
                break;
            case 'open-perf':
                openPerf(target.dataset.perf);
                break;
            case 'perf-back':
                closePerf();
                break;
            case 'ask-kill':
                state.confirmKill = true;
                renderSheet(true);
                break;
            case 'cancel-kill':
                state.confirmKill = false;
                renderSheet(true);
                break;
            case 'confirm-kill':
                doKill();
                break;
            case 'open-usage-settings':
                openSystemSetting('openUsageAccessSettings');
                break;
            case 'open-app-info':
                openSystemSetting('openAppDetails', target.dataset.pkg || '');
                break;
            case 'set-interval':
                setIntervalValue(parseInt(target.dataset.value, 10));
                break;
            case 'set-theme':
                setTheme(target.dataset.value);
                break;
            default:
                break;
        }
    }

    function setIntervalValue(value) {
        if ([1000, 2000, 5000].indexOf(value) < 0) return;
        state.interval = value;
        setStored('tm.interval', String(value));
        if (!state.paused) restartLoop(state.interval);
        if (state.sheetMode === 'settings') renderSheet(true);
    }

    function setTheme(value) {
        if (['auto', 'dark', 'light'].indexOf(value) < 0) return;
        state.theme = value;
        setStored('tm.theme', value);
        applyTheme();
        renderAll();
        if (state.sheetMode) renderSheet(true);
    }

    function toggleRememberPage(button) {
        state.rememberPage = !state.rememberPage;
        setStored('tm.rememberPage', state.rememberPage ? '1' : '0');
        if (state.rememberPage) setStored('tm.page', state.page);
        if (button) {
            button.classList.toggle('on', state.rememberPage);
            button.setAttribute('aria-checked', state.rememberPage ? 'true' : 'false');
        }
        showToast(state.rememberPage
            ? '已开启：下次打开回到上次页面'
            : '已关闭：下次打开进入进程页');
    }

    function toggleReduceMotion(button) {
        state.reduceMotion = !state.reduceMotion;
        setStored('tm.reduceMotion', state.reduceMotion ? '1' : '0');
        applyMotionPreference();
        if (button) {
            button.classList.toggle('on', state.reduceMotion);
            button.setAttribute('aria-checked', state.reduceMotion ? 'true' : 'false');
        }
        showToast(state.reduceMotion ? '已减少界面动画' : '已恢复界面动画');
    }

    function bindEvents() {
        document.addEventListener('click', function (event) {
            if (event.target === el.sheetBackdrop) {
                closeSheet();
                return;
            }
            const target = event.target.closest('[data-action]');
            if (!target) return;
            handleAction(target.dataset.action, target);
        });

        el.processSearch.addEventListener('input', function (event) {
            state.search = event.target.value;
            syncSearchClear();
            renderProcessList();
        });
        el.detailSearch.addEventListener('input', function (event) {
            state.detailSearch = event.target.value;
            syncSearchClear();
            renderDetails();
        });
        document.addEventListener('input', function (event) {
            if (!event.target || event.target.id !== 'gameAppSearch') return;
            const query = event.target.value.trim().toLowerCase();
            let visible = 0;
            const rows = document.querySelectorAll('#gameCandidateList .candidate-row');
            for (let i = 0; i < rows.length; i++) {
                const show = !query || (rows[i].dataset.search || '').includes(query);
                rows[i].classList.toggle('hidden', !show);
                if (show) visible++;
            }
            const none = document.getElementById('gameCandidateNone');
            if (none) none.classList.toggle('hidden', visible > 0);
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                if (state.sheetMode) closeSheet();
                else if (state.perfFocus) closePerf();
            }
        });
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) {
                if (NATIVE) {
                    refreshShizukuStatus(true).then(function () {
                        tick(true);
                    });
                } else if (state.page === 'history' || state.page === 'startup') {
                    tick(true);
                }
            }
        });
        window.addEventListener('focus', function () {
            if (NATIVE) {
                refreshShizukuStatus(true).then(function () {
                    tick(true);
                });
            } else if (state.page === 'history' || state.page === 'startup') {
                tick(true);
            }
        });
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        if (media.addEventListener) media.addEventListener('change', systemThemeChanged);
        else if (media.addListener) media.addListener(systemThemeChanged);
    }

    window.__onResume = function () {
        if (!NATIVE) return;
        refreshShizukuStatus(true).then(function () {
            tick(true);
        });
    };

    function cacheElements() {
        el.railNav = document.getElementById('railNav');
        el.bottomNav = document.getElementById('bottomNav');
        el.railFoot = document.getElementById('railFoot');
        el.railBrandMark = document.getElementById('railBrandMark');
        el.brandMarkMobile = document.getElementById('brandMarkMobile');
        el.brandSub = document.getElementById('brandSub');
        el.topbarPageTitle = document.getElementById('topbarPageTitle');
        el.topbarPageIcon = document.getElementById('topbarPageIcon');
        el.liveBadge = document.getElementById('liveBadge');
        el.liveText = document.getElementById('liveText');
        el.pauseBtn = document.getElementById('pauseBtn');
        el.pauseIcon = document.getElementById('pauseIcon');
        el.demoBanner = document.getElementById('demoBanner');
        el.errorBanner = document.getElementById('errorBanner');
        el.errorText = document.getElementById('errorText');
        el.view = document.getElementById('view');
        el.processSummary = document.getElementById('processSummary');
        el.processNotice = document.getElementById('processNotice');
        el.processFootnote = document.getElementById('processFootnote');
        el.processList = document.getElementById('processList');
        el.processSearch = document.getElementById('processSearch');
        el.processClear = document.getElementById('processClear');
        el.processTableHead = document.getElementById('processTableHead');
        el.detailSearch = document.getElementById('detailSearch');
        el.detailClear = document.getElementById('detailClear');
        el.detailList = document.getElementById('detailList');
        el.detailFootnote = document.getElementById('detailFootnote');
        el.detailTableHead = document.getElementById('detailTableHead');
        el.perfContent = document.getElementById('perfContent');
        el.perfUptime = document.getElementById('perfUptime');
        el.gameHero = document.getElementById('gameHero');
        el.gameModeSwitch = document.getElementById('gameModeSwitch');
        el.gameMemoryValue = document.getElementById('gameMemoryValue');
        el.gameHeroSub = document.getElementById('gameHeroSub');
        el.gameMemoryBar = document.getElementById('gameMemoryBar');
        el.gameCpuValue = document.getElementById('gameCpuValue');
        el.gameUsedValue = document.getElementById('gameUsedValue');
        el.gameThermalValue = document.getElementById('gameThermalValue');
        el.gameChannelValue = document.getElementById('gameChannelValue');
        el.gameBoostBtn = document.getElementById('gameBoostBtn');
        el.gameBoostLabel = document.getElementById('gameBoostLabel');
        el.gameCount = document.getElementById('gameCount');
        el.gameGrid = document.getElementById('gameGrid');
        el.cleanupFree = document.getElementById('cleanupFree');
        el.cleanupSub = document.getElementById('cleanupSub');
        el.cleanupBar = document.getElementById('cleanupBar');
        el.cleanupTotal = document.getElementById('cleanupTotal');
        el.cleanupUsed = document.getElementById('cleanupUsed');
        el.cleanupChannel = document.getElementById('cleanupChannel');
        el.cleanupMainBtn = document.getElementById('cleanupMainBtn');
        el.cleanupMainLabel = document.getElementById('cleanupMainLabel');
        el.cleanupHint = document.getElementById('cleanupHint');
        el.cleanupOwnRow = document.getElementById('cleanupOwnRow');
        el.cleanupOwnBtn = document.getElementById('cleanupOwnBtn');
        el.historyNotice = document.getElementById('historyNotice');
        el.historyContent = document.getElementById('historyContent');
        el.startupContent = document.getElementById('startupContent');
        el.sheet = document.getElementById('sheet');
        el.sheetBackdrop = document.getElementById('sheetBackdrop');
        el.toast = document.getElementById('toast');
    }

    async function boot() {
        cacheElements();
        el.railBrandMark.innerHTML = BRAND_SVG;
        el.brandMarkMobile.innerHTML = BRAND_SVG;
        const iconSlots = document.querySelectorAll('[data-icon]');
        for (let i = 0; i < iconSlots.length; i++) {
            iconSlots[i].innerHTML = svgIcon(iconSlots[i].dataset.icon);
        }
        el.demoBanner.classList.toggle('hidden', NATIVE);
        applyMotionPreference();
        if (state.rememberPage) {
            const savedPage = getStored('tm.page', 'processes');
            if (PAGES.some(function (p) { return p.id === savedPage; })) {
                state.page = savedPage;
            }
        }
        applyTheme();
        showSections();
        renderNav();
        renderTopbar();
        syncSearchClear();
        bindEvents();
        renderAll();
        await tick(true);
        animatePageIn();
        if (!state.paused) restartLoop(state.interval);
    }

    // ---------------------------------------------------------------------
    // 浏览器演示数据
    // ---------------------------------------------------------------------

    const DEMO = (function () {
        const demoStartedAt = Date.now();
        const totalMem = 12 * GB;
        const totalStorage = 256 * GB;
        const totalSwap = 4 * GB;
        let demoProcesses = [
            {
                pid: 4281, name: '浏览器', pkg: 'com.demo.browser', cmd: 'com.demo.browser',
                uid: 10231, baseCpu: 11.5, wave: 3.2, phase: 0.4, memory: 512 * MB,
                state: '运行', threads: 38, cpuTimeMs: 182 * 60000, group: 'app', foreground: true
            },
            {
                pid: 2710, name: '系统界面', pkg: 'com.android.systemui', cmd: 'com.android.systemui',
                uid: 1000, baseCpu: 2.4, wave: 0.8, phase: 1.1, memory: 268 * MB,
                state: '运行', threads: 42, cpuTimeMs: 342 * 60000, group: 'app', foreground: true
            },
            {
                pid: 6032, name: '相机', pkg: 'com.demo.camera', cmd: 'com.demo.camera',
                uid: 10242, baseCpu: 4.2, wave: 2.1, phase: 2.3, memory: 326 * MB,
                state: '休眠', threads: 31, cpuTimeMs: 48 * 60000, group: 'background'
            },
            {
                pid: 5901, name: '音乐', pkg: 'com.demo.music', cmd: 'com.demo.music',
                uid: 10218, baseCpu: 1.3, wave: 0.7, phase: 0.7, memory: 196 * MB,
                state: '休眠', threads: 24, cpuTimeMs: 26 * 60000, group: 'background'
            },
            {
                pid: 5122, name: '相册', pkg: 'com.demo.gallery', cmd: 'com.demo.gallery',
                uid: 10254, baseCpu: 0.8, wave: 0.5, phase: 3.1, memory: 174 * MB,
                state: '休眠', threads: 18, cpuTimeMs: 14 * 60000, group: 'background'
            },
            {
                pid: 6344, name: '应用商店', pkg: 'com.demo.store', cmd: 'com.demo.store',
                uid: 10263, baseCpu: 1.6, wave: 0.9, phase: 1.8, memory: 208 * MB,
                state: '休眠', threads: 27, cpuTimeMs: 31 * 60000, group: 'background'
            },
            {
                pid: 4488, name: '输入法', pkg: 'com.demo.ime', cmd: 'com.demo.ime',
                uid: 10226, baseCpu: 0.6, wave: 0.4, phase: 2.6, memory: 112 * MB,
                state: '休眠', threads: 16, cpuTimeMs: 9 * 60000, group: 'background'
            },
            {
                pid: 3789, name: '云同步服务', pkg: 'com.demo.cloud', cmd: 'com.demo.cloud',
                uid: 10271, baseCpu: 0.4, wave: 0.3, phase: 0.2, memory: 84 * MB,
                state: '休眠', threads: 13, cpuTimeMs: 4 * 60000, group: 'background'
            },
            {
                pid: 812, name: 'surfaceflinger', pkg: '', cmd: '/system/bin/surfaceflinger',
                uid: 1000, baseCpu: 1.8, wave: 0.5, phase: 1.4, memory: 52 * MB,
                state: '休眠', threads: 14, cpuTimeMs: 66 * 60000, group: 'system'
            },
            {
                pid: 1021, name: 'system_server', pkg: '', cmd: 'system_server',
                uid: 1000, baseCpu: 3.2, wave: 0.9, phase: 2.2, memory: 236 * MB,
                state: '休眠', threads: 87, cpuTimeMs: 121 * 60000, group: 'system'
            },
            {
                pid: 1, name: 'init', pkg: '', cmd: '/system/bin/init',
                uid: 0, baseCpu: 0.1, wave: 0.05, phase: 0.4, memory: 12 * MB,
                state: '休眠', threads: 1, cpuTimeMs: 60000, group: 'system'
            }
        ];
        const demoApps = [
            { pkg: 'com.demo.browser', label: '浏览器', foregroundTime: 2 * 3600000 + 14 * 60000, launches: 7, lastUsedOffset: 3 * 60000, active: true },
            { pkg: 'com.demo.camera', label: '相机', foregroundTime: 23 * 60000, launches: 3, lastUsedOffset: 2 * 3600000 },
            { pkg: 'com.demo.music', label: '音乐', foregroundTime: 47 * 60000, launches: 4, lastUsedOffset: 5 * 3600000 },
            { pkg: 'com.demo.gallery', label: '相册', foregroundTime: 18 * 60000, launches: 2, lastUsedOffset: 7 * 3600000 },
            { pkg: 'com.demo.store', label: '应用商店', foregroundTime: 9 * 60000, launches: 2, lastUsedOffset: 9 * 3600000 },
            { pkg: 'com.demo.notes', label: '备忘录', foregroundTime: 6 * 60000, launches: 3, lastUsedOffset: 14 * 3600000 },
            { pkg: 'com.demo.maps', label: '地图', foregroundTime: 4 * 60000, launches: 1, lastUsedOffset: 20 * 3600000 }
        ];
        const demoStartup = [
            { pkg: 'com.demo.cloud', label: '云同步服务', enabled: true, system: false },
            { pkg: 'com.demo.music', label: '音乐', enabled: true, system: false },
            { pkg: 'com.demo.browser', label: '浏览器', enabled: true, system: false },
            { pkg: 'com.demo.ime', label: '输入法', enabled: true, system: false },
            { pkg: 'com.demo.camera', label: '相机', enabled: false, system: false },
            { pkg: 'com.demo.store', label: '应用商店', enabled: false, system: false },
            { pkg: 'com.android.systemui', label: '系统界面', enabled: true, system: true }
        ];
        const demoGameApps = [
            { pkg: 'com.demo.game.star', label: '星穹远征', game: true, system: false },
            { pkg: 'com.demo.game.tank', label: '重装突围', game: true, system: false },
            { pkg: 'com.demo.game.racer', label: '赛道疾风', game: true, system: false }
        ];
        const demoOtherApps = [
            { pkg: 'com.demo.browser', label: '浏览器', game: false, system: false },
            { pkg: 'com.demo.camera', label: '相机', game: false, system: false },
            { pkg: 'com.demo.music', label: '音乐', game: false, system: false },
            { pkg: 'com.demo.gallery', label: '相册', game: false, system: false },
            { pkg: 'com.demo.store', label: '应用商店', game: false, system: false },
            { pkg: 'com.demo.notes', label: '备忘录', game: false, system: false },
            { pkg: 'com.demo.maps', label: '地图', game: false, system: false },
            { pkg: 'com.demo.ime', label: '输入法', game: false, system: false }
        ];
        const demoPinnedGames = new Set();
        let demoBoost = null;
        let demoStorageFreed = 0;
        let demoCleanup = null;

        function systemSnapshot() {
            const t = Date.now() / 1000;
            const cores = [];
            for (let i = 0; i < 8; i++) {
                cores.push(clamp(20 + 9 * Math.sin(t / 7 + i * 0.9)
                    + 4 * Math.sin(t / 2.1 + i * 1.7) + (Math.random() - 0.5) * 3, 1, 96));
            }
            const cpuUsage = cores.reduce(function (a, b) { return a + b; }, 0) / cores.length;
            const usedMem = totalMem * (0.62 + 0.018 * Math.sin(t / 19));
            const availableMem = totalMem - usedMem;
            const usedStorage = Math.max(0, totalStorage * 0.618 - demoStorageFreed);
            const rxRate = 1.15 * MB + Math.sin(t / 3.2) * 260 * KB + Math.random() * 80 * KB;
            const txRate = 76 * KB + Math.sin(t / 4.5) * 20 * KB + Math.random() * 10 * KB;
            return {
                timestamp: Date.now(),
                device: {
                    model: '演示设备', manufacturer: 'Demo', android: '14', sdk: 34,
                    uptimeSec: 2 * 86400 + 7 * 3600 + 22 * 60
                        + Math.floor((Date.now() - demoStartedAt) / 1000),
                    cores: 8
                },
                cpu: {
                    usage: Math.round(cpuUsage * 10) / 10,
                    cores: cores.map(function (v) { return Math.round(v * 10) / 10; }),
                    count: 8
                },
                memory: {
                    total: totalMem,
                    used: usedMem,
                    available: availableMem,
                    cached: 2.9 * GB,
                    swapTotal: totalSwap,
                    swapFree: totalSwap * 0.84
                },
                storage: {
                    total: totalStorage,
                    used: usedStorage,
                    free: totalStorage - usedStorage,
                    path: '/data'
                },
                battery: {
                    level: 78,
                    charging: true,
                    temperature: 31.4 + 0.4 * Math.sin(t / 30),
                    voltage: 4312,
                    health: 2,
                    status: 2
                },
                thermal: { status: 0, label: '正常' },
                network: {
                    type: 'wifi',
                    rxRate: Math.max(0, rxRate),
                    txRate: Math.max(0, txRate),
                    rxTotal: 5.2 * GB,
                    txTotal: 386 * MB,
                    downKbps: 866000,
                    upKbps: 433000
                }
            };
        }

        function processSnapshot() {
            const t = Date.now() / 1000;
            return {
                usageAccess: true,
                restricted: false,
                realCount: demoProcesses.length,
                processes: demoProcesses.map(function (p) {
                    const cpu = clamp(p.baseCpu + Math.sin(t / 6.5 + p.phase) * p.wave
                        + (Math.random() - 0.5) * 1.2, 0.05, 99);
                    return {
                        pid: p.pid,
                        name: p.name,
                        pkg: p.pkg,
                        cmd: p.cmd,
                        uid: p.uid,
                        cpu: Math.round(cpu * 10) / 10,
                        memory: Math.round(p.memory * (0.985 + 0.015 * Math.sin(t / 13 + p.phase))),
                        state: p.state,
                        threads: p.threads,
                        cpuTimeMs: p.cpuTimeMs
                            + Math.max(0, Date.now() - demoStartedAt) / 1000 * cpu * 10,
                        group: p.group,
                        foreground: !!p.foreground,
                        virtual: false
                    };
                })
            };
        }

        return {
            getSystem: function () {
                return systemSnapshot();
            },
            getProcesses: function () {
                return processSnapshot();
            },
            getAppHistory: function () {
                return {
                    usageAccess: true,
                    periodHours: 24,
                    apps: demoApps.map(function (app) {
                        return {
                            pkg: app.pkg,
                            label: app.label,
                            foregroundTime: app.foregroundTime,
                            lastUsed: Date.now() - app.lastUsedOffset,
                            launches: app.launches,
                            active: !!app.active && demoProcesses.some(function (p) {
                                return p.pkg === app.pkg;
                            })
                        };
                    })
                };
            },
            getStartup: function () {
                return { supported: true, startup: demoStartup };
            },
            getGames: function () {
                const games = demoGameApps.map(function (game) {
                    return {
                        pkg: game.pkg,
                        label: game.label,
                        pinned: false,
                        detected: true
                    };
                });
                demoPinnedGames.forEach(function (pkg) {
                    const app = demoOtherApps.filter(function (item) {
                        return item.pkg === pkg;
                    })[0];
                    if (!app) return;
                    games.push({
                        pkg: app.pkg,
                        label: app.label,
                        pinned: true,
                        detected: false
                    });
                });
                return { games: games };
            },
            getLaunchableApps: function () {
                return {
                    apps: demoGameApps.concat(demoOtherApps).map(function (app) {
                        return {
                            pkg: app.pkg,
                            label: app.label,
                            game: !!app.game,
                            system: !!app.system
                        };
                    })
                };
            },
            setPinnedGame: function (pkg, pinned) {
                const exists = demoGameApps.concat(demoOtherApps).some(function (app) {
                    return app.pkg === pkg;
                });
                if (!exists) return { ok: false, message: '演示模式：没有这个应用' };
                if (pinned) demoPinnedGames.add(pkg);
                else demoPinnedGames.delete(pkg);
                return { ok: true, pinned: !!pinned };
            },
            launchApp: function () {
                return { ok: true };
            },
            startGameBoost: function () {
                if (demoBoost && demoBoost.running) {
                    return { running: true, started: false };
                }
                const snapshot = systemSnapshot();
                const freed = Math.round((680 + Math.random() * 220) * MB);
                demoBoost = {
                    running: true,
                    until: Date.now() + 450,
                    result: {
                        ok: true,
                        before: snapshot.memory.available,
                        after: Math.min(snapshot.memory.total,
                            snapshot.memory.available + freed),
                        freedBytes: freed,
                        method: 'standard',
                        message: '演示模式：已模拟清理后台'
                    }
                };
                return { running: true, started: true };
            },
            pollGameBoost: function () {
                if (!demoBoost) return { running: false, ready: false };
                if (Date.now() < demoBoost.until) {
                    return { running: true, ready: false };
                }
                const result = demoBoost.result;
                demoBoost = null;
                return { running: false, ready: true, result: result };
            },
            startStorageCleanup: function (allApps) {
                if (demoCleanup && demoCleanup.running) {
                    return { running: true, started: false };
                }
                const snapshot = systemSnapshot();
                const freed = allApps
                    ? Math.round((480 + Math.random() * 260) * MB)
                    : Math.round((24 + Math.random() * 42) * MB);
                demoCleanup = {
                    running: true,
                    until: Date.now() + 500,
                    freed: freed,
                    result: {
                        ok: true,
                        before: snapshot.storage.free,
                        after: Math.min(snapshot.storage.total,
                            snapshot.storage.free + freed),
                        freedBytes: freed,
                        ownFreedBytes: freed,
                        mode: allApps ? 'all' : 'own',
                        method: 'own',
                        message: allApps
                            ? '演示模式：未连接 Shizuku，只清理了本应用缓存'
                            : '演示模式：已清理本应用缓存'
                    }
                };
                return { running: true, started: true };
            },
            pollStorageCleanup: function () {
                if (!demoCleanup) return { running: false, ready: false };
                if (Date.now() < demoCleanup.until) {
                    return { running: true, ready: false };
                }
                const freed = demoCleanup.freed;
                const result = demoCleanup.result;
                demoStorageFreed += freed;
                demoCleanup = null;
                return { running: false, ready: true, result: result };
            },
            killProcess: function (pkg, pid) {
                const before = demoProcesses.length;
                demoProcesses = demoProcesses.filter(function (p) {
                    if (pkg && p.pkg === pkg && (!pid || p.pid === pid)) return false;
                    return true;
                });
                return {
                    ok: demoProcesses.length < before,
                    message: demoProcesses.length < before
                        ? '演示模式：已请求结束后台进程'
                        : '演示模式：没有找到这个进程'
                };
            },
            getIcon: function () {
                return '';
            }
        };
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
