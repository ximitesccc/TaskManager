package com.dsh.taskmanager;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.TrafficStats;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.PowerManager;
import android.os.Process;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.Settings;
import android.system.Os;
import android.system.OsConstants;
import android.system.StructStat;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileReader;
import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;

import rikka.shizuku.Shizuku;
import rikka.shizuku.ShizukuRemoteProcess;

/**
 * 任务管理器的主界面。
 *
 * 界面用 WebView 渲染，系统数据通过下面的 JavascriptInterface 读取。
 * 所有系统调用都做了兜底：Android 不同版本对不同 /proc 文件的可见性不一样，
 * 一个指标读不到不应该让整个页面变成空白。
 */
public class MainActivity extends Activity {

    private static final long USAGE_CACHE_MS = 4000L;
    private static final long APP_CACHE_MS = 30000L;
    private static final long USAGE_WINDOW_MS = 24L * 60L * 60L * 1000L;
    private static final int MAX_PROCESSES = 260;
    private static final String SHIZUKU_PACKAGE = "moe.shizuku.privileged.api";
    private static final int SHIZUKU_REQUEST_CODE = 6412;
    private static final String GAME_PREFS = "taskmanager_games";
    private static final String GAME_PINS_KEY = "pinned_games";
    private static final String STARTUP_PREFS = "taskmanager_startup";
    private static final String STARTUP_RESTRICTED_KEY = "restricted_apps";

    private static class BootReceiverInfo {
        String pkg;
        String component;
        boolean enabled;
        boolean explicitlyDisabled;
        boolean system;
    }

    private WebView webView;
    private volatile boolean backIntercept = false;

    private int clockTicks = 100;
    private long pageSize = 4096L;

    // CPU 采样
    private long prevCpuTotal = -1;
    private long prevCpuIdle = -1;
    private long[] prevCoreTotal = null;
    private long[] prevCoreIdle = null;
    private double lastCpuUsage = -1;
    private double[] lastCoreUsage = new double[0];

    // 每进程 CPU 采样
    private long prevProcTotalTicks = -1;
    private final Map<Integer, Long> prevProcTicks = new HashMap<>();
    private final Map<Integer, Double> lastProcCpu = new HashMap<>();

    // 网络采样
    private long prevRxBytes = -1;
    private long prevTxBytes = -1;
    private long prevNetAt = -1;

    // 应用与包缓存
    private final Map<String, String> labelCache = new HashMap<>();
    private final Map<String, String> iconCache = new LinkedHashMap<String, String>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, String> eldest) {
            return size() > 300;
        }
    };
    private Set<String> installedPackages = null;
    private long installedPackagesAt = 0;
    private Set<String> launchablePackages = null;
    private long launchablePackagesAt = 0;

    // 使用情况统计缓存
    private Map<String, UsageAgg> usageMap = new HashMap<>();
    private Set<String> activePackages = new HashSet<>();
    private boolean usageAccess = false;
    private long usageCacheAt = 0;

    // Shizuku 数据通道（通过 shell/root 身份读取被 Android 屏蔽的数据）
    private Method shizukuNewProcessMethod = null;
    private long shPrevCpuTotal = -1;
    private long shPrevCpuIdle = -1;
    private long[] shPrevCoreTotal = null;
    private long[] shPrevCoreIdle = null;
    private double shLastCpuUsage = -1;
    private double[] shLastCoreUsage = new double[0];
    private long shPrevProcTotalTicks = -1;
    private final Map<Integer, Long> shPrevProcTicks = new HashMap<>();
    private final Map<Integer, Double> shLastProcCpu = new HashMap<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            clockTicks = (int) Os.sysconf(OsConstants._SC_CLK_TCK);
            if (clockTicks <= 0) clockTicks = 100;
        } catch (Throwable ignored) {
            clockTicks = 100;
        }
        try {
            pageSize = Os.sysconf(OsConstants._SC_PAGESIZE);
            if (pageSize <= 0) pageSize = 4096L;
        } catch (Throwable ignored) {
            pageSize = 4096L;
        }

        getWindow().setStatusBarColor(0xFF1B1D21);
        getWindow().setNavigationBarColor(0xFF1B1D21);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF1B1D21);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                settings.setAlgorithmicDarkeningAllowed(false);
            } else {
                // Android 13 之前没有 algorithmic darkening API。
                settings.setForceDark(WebSettings.FORCE_DARK_OFF);
            }
        } catch (Throwable ignored) {
        }

        webView.addJavascriptInterface(new Bridge(), "AndroidSystem");
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        setContentView(webView);
        webView.loadUrl("file:///android_asset/index.html");
        applySystemBars(isSystemDark());
    }

    private boolean isSystemDark() {
        return (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applySystemBars(boolean dark) {
        int color = dark ? 0xFF1B1D21 : 0xFFF3F3F3;
        Window window = getWindow();
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            int flags = window.getDecorView().getSystemUiVisibility();
            int mask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                    | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            window.getDecorView().setSystemUiVisibility(dark ? (flags & ~mask) : (flags | mask));
        }
        if (webView != null) webView.setBackgroundColor(color);
    }

    @Override
    public void onBackPressed() {
        if (backIntercept && webView != null) {
            webView.evaluateJavascript(
                    "(window.__handleBack && window.__handleBack()) ? '1' : '0'",
                    value -> {
                        if (!"1".equals(value)) finish();
                    });
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.evaluateJavascript(
                    "window.__onResume && window.__onResume()", null);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (webView != null) {
            webView.evaluateJavascript(
                    "window.__onConfigurationChanged && window.__onConfigurationChanged()",
                    null);
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidSystem");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    // ---------------------------------------------------------------------
    // WebView bridge
    // ---------------------------------------------------------------------

    private class Bridge {

        private final Object gameBoostLock = new Object();
        private boolean gameBoostRunning = false;
        private String gameBoostResult = null;
        private final Object storageCleanupLock = new Object();
        private boolean storageCleanupRunning = false;
        private String storageCleanupResult = null;
        private final Object startupCleanupLock = new Object();
        private boolean startupCleanupRunning = false;
        private String startupCleanupResult = null;

        @JavascriptInterface
        public String getSystem() {
            synchronized (MainActivity.this) {
                try {
                    JSONObject root = new JSONObject();
                    root.put("timestamp", System.currentTimeMillis());
                    try {
                        root.put("device", buildDevice());
                    } catch (Throwable ignored) {
                    }
                    try {
                        root.put("cpu", buildCpu());
                    } catch (Throwable ignored) {
                    }
                    try {
                        root.put("memory", buildMemory());
                    } catch (Throwable ignored) {
                    }
                    try {
                        root.put("storage", buildStorage());
                    } catch (Throwable ignored) {
                    }
                    try {
                        root.put("battery", buildBattery());
                    } catch (Throwable ignored) {
                    }
                    try {
                        root.put("thermal", buildThermal());
                    } catch (Throwable ignored) {
                    }
                    try {
                        root.put("network", buildNetwork());
                    } catch (Throwable ignored) {
                    }
                    return root.toString();
                } catch (Throwable t) {
                    return errorJson("读取系统信息失败");
                }
            }
        }

        @JavascriptInterface
        public String getProcesses() {
            synchronized (MainActivity.this) {
                try {
                    ensureUsage();
                    return buildProcesses().toString();
                } catch (Throwable t) {
                    try {
                        JSONObject o = new JSONObject();
                        o.put("error", "读取进程失败");
                        o.put("usageAccess", usageAccess);
                        o.put("restricted", true);
                        o.put("processes", new JSONArray());
                        return o.toString();
                    } catch (Exception ignored) {
                        return "{}";
                    }
                }
            }
        }

        @JavascriptInterface
        public String getAppHistory() {
            synchronized (MainActivity.this) {
                try {
                    ensureUsage();
                    JSONObject root = new JSONObject();
                    root.put("usageAccess", usageAccess);
                    root.put("periodHours", 24);
                    JSONArray apps = new JSONArray();
                    if (usageAccess) {
                        Set<String> launchable = getLaunchablePackages();
                        List<Map.Entry<String, UsageAgg>> entries =
                                new ArrayList<>(usageMap.entrySet());
                        Collections.sort(entries, (a, b) -> Long.compare(
                                b.getValue().totalFg, a.getValue().totalFg));
                        for (Map.Entry<String, UsageAgg> entry : entries) {
                            String pkg = entry.getKey();
                            UsageAgg agg = entry.getValue();
                            if (!launchable.contains(pkg) && !agg.active) continue;
                            if (agg.totalFg <= 0 && agg.launches <= 0) continue;
                            JSONObject app = new JSONObject();
                            app.put("pkg", pkg);
                            app.put("label", getLabel(pkg));
                            app.put("foregroundTime", agg.totalFg);
                            app.put("lastUsed", agg.lastUsed);
                            app.put("launches", agg.launches);
                            app.put("active", agg.active);
                            apps.put(app);
                            if (apps.length() >= 60) break;
                        }
                    }
                    root.put("apps", apps);
                    return root.toString();
                } catch (Throwable t) {
                    return errorJson("读取应用历史失败");
                }
            }
        }

        @JavascriptInterface
        public String getStartup() {
            synchronized (MainActivity.this) {
                JSONObject root = new JSONObject();
                try {
                    root.put("supported", true);
                    Set<String> launchable = getLaunchablePackages();
                    Set<String> restrictedPackages = getStartupRestrictedPackages();
                    Map<String, List<BootReceiverInfo>> groups = new LinkedHashMap<>();
                    for (BootReceiverInfo info : queryBootReceivers()) {
                        if (info.pkg == null || info.pkg.equals(getPackageName())) continue;
                        if (!launchable.contains(info.pkg)) continue;
                        List<BootReceiverInfo> group = groups.get(info.pkg);
                        if (group == null) {
                            group = new ArrayList<>();
                            groups.put(info.pkg, group);
                        }
                        group.add(info);
                    }
                    List<JSONObject> sorted = new ArrayList<>();
                    for (Map.Entry<String, List<BootReceiverInfo>> entry : groups.entrySet()) {
                        boolean enabled = false;
                        boolean restorable = false;
                        boolean system = false;
                        for (BootReceiverInfo info : entry.getValue()) {
                            if (info.enabled) enabled = true;
                            if (info.explicitlyDisabled) restorable = true;
                            if (info.system) system = true;
                        }
                        JSONObject item = new JSONObject();
                        item.put("pkg", entry.getKey());
                        item.put("label", getLabel(entry.getKey()));
                        item.put("enabled", enabled);
                        item.put("restorable", restorable);
                        item.put("restricted", !system
                                && restrictedPackages.contains(entry.getKey()));
                        item.put("system", system);
                        item.put("receiver", entry.getValue().get(0).component);
                        sorted.add(item);
                    }
                    Collections.sort(sorted, (a, b) -> {
                        boolean ae = a.optBoolean("enabled", true);
                        boolean be = b.optBoolean("enabled", true);
                        if (ae != be) return ae ? -1 : 1;
                        return a.optString("label", "").compareToIgnoreCase(
                                b.optString("label", ""));
                    });
                    JSONArray out = new JSONArray();
                    for (JSONObject item : sorted) {
                        out.put(item);
                        if (out.length() >= 120) break;
                    }
                    root.put("startup", out);
                } catch (Throwable t) {
                    try {
                        root.put("supported", false);
                        root.put("startup", new JSONArray());
                    } catch (Exception ignored) {
                    }
                }
                return root.toString();
            }
        }

        @JavascriptInterface
        public String getIcon(String pkg) {
            if (pkg == null || pkg.isEmpty()) return "";
            synchronized (MainActivity.this) {
                String cached = iconCache.get(pkg);
                if (cached != null) return cached;
            }
            Bitmap bitmap = null;
            try {
                Drawable drawable = getPackageManager().getApplicationIcon(pkg);
                int size = 96;
                bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
                Canvas canvas = new Canvas(bitmap);
                drawable.setBounds(0, 0, size, size);
                drawable.draw(canvas);
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
                String data = "data:image/png;base64,"
                        + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                synchronized (MainActivity.this) {
                    iconCache.put(pkg, data);
                }
                return data;
            } catch (Throwable t) {
                return "";
            } finally {
                if (bitmap != null) bitmap.recycle();
            }
        }

        @JavascriptInterface
        public String killProcess(String pkg, int pid) {
            JSONObject result = new JSONObject();
            try {
                if (pkg == null || pkg.isEmpty()) {
                    result.put("ok", false);
                    result.put("message", "只能结束后台应用进程");
                    return result.toString();
                }
                if (pkg.equals(getPackageName())) {
                    result.put("ok", false);
                    result.put("message", "不能结束任务管理器自身");
                    return result.toString();
                }
                ActivityManager am =
                        (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                if (am == null) {
                    result.put("ok", false);
                    result.put("message", "系统服务不可用");
                    return result.toString();
                }
                am.killBackgroundProcesses(pkg);
                result.put("ok", true);
                result.put("message", "已请求结束后台进程");
                return result.toString();
            } catch (Throwable t) {
                try {
                    result.put("ok", false);
                    result.put("message", "结束进程失败，系统拒绝了请求");
                } catch (Exception ignored) {
                }
                return result.toString();
            }
        }

        @JavascriptInterface
        public String getGames() {
            synchronized (MainActivity.this) {
                try {
                    return buildGames().toString();
                } catch (Throwable t) {
                    return errorJson("读取游戏列表失败");
                }
            }
        }

        @JavascriptInterface
        public String getLaunchableApps() {
            synchronized (MainActivity.this) {
                try {
                    return buildLaunchableApps().toString();
                } catch (Throwable t) {
                    return errorJson("读取应用列表失败");
                }
            }
        }

        @JavascriptInterface
        public String setPinnedGame(String pkg, boolean pinned) {
            JSONObject result = new JSONObject();
            try {
                if (pkg == null || !pkg.matches("[A-Za-z0-9._]+")
                        || pkg.equals(getPackageName())
                        || getPackageManager().getLaunchIntentForPackage(pkg) == null) {
                    result.put("ok", false);
                    result.put("message", "无法添加这个应用");
                    return result.toString();
                }
                Set<String> pins = getPinnedGames();
                if (pinned) pins.add(pkg);
                else pins.remove(pkg);
                getSharedPreferences(GAME_PREFS, MODE_PRIVATE).edit()
                        .putStringSet(GAME_PINS_KEY, pins)
                        .apply();
                result.put("ok", true);
                result.put("pinned", pinned);
                return result.toString();
            } catch (Throwable t) {
                try {
                    result.put("ok", false);
                    result.put("message", "保存游戏列表失败");
                } catch (Exception ignored) {
                }
                return result.toString();
            }
        }

        @JavascriptInterface
        public String launchApp(String pkg) {
            JSONObject result = new JSONObject();
            try {
                if (pkg == null || !pkg.matches("[A-Za-z0-9._]+")) {
                    result.put("ok", false);
                    result.put("message", "无法启动该应用");
                    return result.toString();
                }
                final Intent launch = getPackageManager().getLaunchIntentForPackage(pkg);
                if (launch == null) {
                    result.put("ok", false);
                    result.put("message", "找不到这个应用的启动入口");
                    return result.toString();
                }
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> {
                    try {
                        startActivity(launch);
                    } catch (Throwable ignored) {
                    }
                });
                result.put("ok", true);
                return result.toString();
            } catch (Throwable t) {
                try {
                    result.put("ok", false);
                    result.put("message", "启动失败");
                } catch (Exception ignored) {
                }
                return result.toString();
            }
        }

        @JavascriptInterface
        public String startGameBoost() {
            JSONObject response = new JSONObject();
            try {
                synchronized (gameBoostLock) {
                    if (gameBoostRunning) {
                        response.put("running", true);
                        response.put("started", false);
                        return response.toString();
                    }
                    gameBoostRunning = true;
                    gameBoostResult = null;
                }
                Thread worker = new Thread(() -> {
                    String output;
                    try {
                        output = performGameBoost();
                    } catch (Throwable t) {
                        output = gameBoostFailure("加速失败，请稍后再试");
                    }
                    synchronized (gameBoostLock) {
                        gameBoostResult = output;
                        gameBoostRunning = false;
                    }
                }, "taskmanager-game-boost");
                worker.setDaemon(true);
                try {
                    worker.start();
                } catch (Throwable t) {
                    synchronized (gameBoostLock) {
                        gameBoostRunning = false;
                        gameBoostResult = null;
                    }
                    response.put("running", false);
                    response.put("started", false);
                    response.put("message", "无法启动加速");
                    return response.toString();
                }
                response.put("running", true);
                response.put("started", true);
                return response.toString();
            } catch (Throwable t) {
                synchronized (gameBoostLock) {
                    gameBoostRunning = false;
                }
                try {
                    response.put("running", false);
                    response.put("started", false);
                    response.put("message", "无法启动加速");
                } catch (Exception ignored) {
                }
                return response.toString();
            }
        }

        @JavascriptInterface
        public String pollGameBoost() {
            JSONObject response = new JSONObject();
            try {
                boolean running;
                String result = null;
                synchronized (gameBoostLock) {
                    running = gameBoostRunning;
                    if (!running && gameBoostResult != null) {
                        result = gameBoostResult;
                        gameBoostResult = null;
                    }
                }
                response.put("running", running);
                response.put("ready", result != null);
                if (result != null) {
                    response.put("result", new JSONObject(result));
                }
                return response.toString();
            } catch (Throwable t) {
                try {
                    response.put("running", false);
                    response.put("ready", false);
                    response.put("message", "读取加速结果失败");
                } catch (Exception ignored) {
                }
                return response.toString();
            }
        }

        private String gameBoostFailure(String message) {
            try {
                JSONObject result = new JSONObject();
                result.put("ok", false);
                result.put("message", message);
                return result.toString();
            } catch (Exception ignored) {
                return "{\"ok\":false,\"message\":\"加速失败\"}";
            }
        }

        private String performGameBoost() {
            try {
                long before = readAvailableMemoryBytes();
                boolean usedShizuku = false;
                try {
                    if (Shizuku.pingBinder() && !Shizuku.isPreV11()
                            && Shizuku.checkSelfPermission()
                            == PackageManager.PERMISSION_GRANTED) {
                        ShellResult shell =
                                runShizukuCommand("am kill-all 2>&1", 2);
                        usedShizuku = shell.exitCode == 0;
                    }
                } catch (Throwable ignored) {
                }
                if (!usedShizuku) {
                    try {
                        ActivityManager am =
                                (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                        if (am != null) {
                            Set<String> packages = getInstalledPackages();
                            for (String pkg : packages) {
                                if (pkg == null || pkg.equals(getPackageName())) continue;
                                try {
                                    ApplicationInfo info =
                                            getPackageManager().getApplicationInfo(pkg, 0);
                                    if (info.uid < 10000) continue;
                                    am.killBackgroundProcesses(pkg);
                                } catch (Throwable ignored) {
                                }
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                }
                try {
                    Thread.sleep(350);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                long after = readAvailableMemoryBytes();
                JSONObject result = new JSONObject();
                result.put("ok", true);
                result.put("before", before);
                result.put("after", after);
                result.put("freedBytes", before >= 0 && after >= 0
                        ? Math.max(0, after - before) : 0);
                result.put("method", usedShizuku ? "shizuku" : "standard");
                result.put("message", usedShizuku
                        ? "已通过 Shizuku 清理后台" : "已清理后台内存");
                return result.toString();
            } catch (Throwable t) {
                return gameBoostFailure("加速失败，请稍后再试");
            }
        }

        @JavascriptInterface
        public String startStorageCleanup(boolean allApps) {
            JSONObject response = new JSONObject();
            try {
                synchronized (storageCleanupLock) {
                    if (storageCleanupRunning) {
                        response.put("running", true);
                        response.put("started", false);
                        return response.toString();
                    }
                    storageCleanupRunning = true;
                    storageCleanupResult = null;
                }
                Thread worker = new Thread(() -> {
                    String output;
                    try {
                        output = performStorageCleanup(allApps);
                    } catch (Throwable t) {
                        output = storageCleanupFailure("清理失败，请稍后再试");
                    }
                    synchronized (storageCleanupLock) {
                        storageCleanupResult = output;
                        storageCleanupRunning = false;
                    }
                }, "taskmanager-storage-cleanup");
                worker.setDaemon(true);
                try {
                    worker.start();
                } catch (Throwable t) {
                    synchronized (storageCleanupLock) {
                        storageCleanupRunning = false;
                        storageCleanupResult = null;
                    }
                    response.put("running", false);
                    response.put("started", false);
                    response.put("message", "无法启动空间清理");
                    return response.toString();
                }
                response.put("running", true);
                response.put("started", true);
                return response.toString();
            } catch (Throwable t) {
                synchronized (storageCleanupLock) {
                    storageCleanupRunning = false;
                }
                try {
                    response.put("running", false);
                    response.put("started", false);
                    response.put("message", "无法启动空间清理");
                } catch (Exception ignored) {
                }
                return response.toString();
            }
        }

        @JavascriptInterface
        public String pollStorageCleanup() {
            JSONObject response = new JSONObject();
            try {
                boolean running;
                String result = null;
                synchronized (storageCleanupLock) {
                    running = storageCleanupRunning;
                    if (!running && storageCleanupResult != null) {
                        result = storageCleanupResult;
                        storageCleanupResult = null;
                    }
                }
                response.put("running", running);
                response.put("ready", result != null);
                if (result != null) {
                    response.put("result", new JSONObject(result));
                }
                return response.toString();
            } catch (Throwable t) {
                try {
                    response.put("running", false);
                    response.put("ready", false);
                    response.put("message", "读取清理结果失败");
                } catch (Exception ignored) {
                }
                return response.toString();
            }
        }

        private String storageCleanupFailure(String message) {
            try {
                JSONObject result = new JSONObject();
                result.put("ok", false);
                result.put("message", message);
                return result.toString();
            } catch (Exception ignored) {
                return "{\"ok\":false,\"message\":\"清理失败\"}";
            }
        }

        private String performStorageCleanup(boolean allApps) {
            try {
                long before = readFreeStorageBytes();
                boolean usedShizuku = false;
                if (allApps) {
                    try {
                        if (Shizuku.pingBinder() && !Shizuku.isPreV11()
                                && Shizuku.checkSelfPermission()
                                == PackageManager.PERMISSION_GRANTED) {
                            ShellResult shell =
                                    runShizukuCommand("pm trim-caches 999999999999 2>&1", 20);
                            usedShizuku = shell.exitCode == 0;
                        }
                    } catch (Throwable ignored) {
                    }
                }
                long ownFreed = 0;
                try {
                    ownFreed = clearOwnCache();
                } catch (Throwable ignored) {
                }
                try {
                    Thread.sleep(350);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                long after = readFreeStorageBytes();
                JSONObject result = new JSONObject();
                result.put("ok", true);
                result.put("before", before);
                result.put("after", after);
                result.put("freedBytes", before >= 0 && after >= 0
                        ? Math.max(0, after - before) : 0);
                result.put("ownFreedBytes", ownFreed);
                result.put("mode", allApps ? "all" : "own");
                result.put("method", usedShizuku ? "shizuku" : "own");
                if (usedShizuku) {
                    result.put("message", "已清理所有应用缓存");
                } else if (allApps) {
                    result.put("message", "未连接 Shizuku 或清理失败，只清理了本应用缓存");
                } else {
                    result.put("message", "已清理本应用缓存");
                }
                return result.toString();
            } catch (Throwable t) {
                return storageCleanupFailure("清理失败，请稍后再试");
            }
        }

        private long clearOwnCache() {
            long freed = 0;
            try {
                freed += deleteContents(getCacheDir());
            } catch (Throwable ignored) {
            }
            try {
                freed += deleteContents(getExternalCacheDir());
            } catch (Throwable ignored) {
            }
            return freed;
        }

        private long deleteContents(File directory) {
            if (directory == null || !directory.exists()) return 0;
            File[] children;
            try {
                children = directory.listFiles();
            } catch (Throwable t) {
                return 0;
            }
            if (children == null) return 0;
            long deleted = 0;
            for (File child : children) {
                try {
                    if (child.isDirectory()) {
                        deleted += deleteContents(child);
                    }
                    long length = child.isFile() ? child.length() : 0;
                    if (child.delete()) deleted += length;
                } catch (Throwable ignored) {
                }
            }
            return deleted;
        }

        @JavascriptInterface
        public String startStartupCleanup(boolean enable, String pkg) {
            JSONObject response = new JSONObject();
            try {
                synchronized (startupCleanupLock) {
                    if (startupCleanupRunning) {
                        response.put("running", true);
                        response.put("started", false);
                        return response.toString();
                    }
                    startupCleanupRunning = true;
                    startupCleanupResult = null;
                }
                Thread worker = new Thread(() -> {
                    String output;
                    try {
                        output = performStartupChange(enable, pkg);
                    } catch (Throwable t) {
                        output = startupCleanupFailure("修改自启动失败，请稍后再试");
                    }
                    synchronized (startupCleanupLock) {
                        startupCleanupResult = output;
                        startupCleanupRunning = false;
                    }
                }, "taskmanager-startup");
                worker.setDaemon(true);
                try {
                    worker.start();
                } catch (Throwable t) {
                    synchronized (startupCleanupLock) {
                        startupCleanupRunning = false;
                        startupCleanupResult = null;
                    }
                    response.put("running", false);
                    response.put("started", false);
                    response.put("message", "无法启动自启动清理");
                    return response.toString();
                }
                response.put("running", true);
                response.put("started", true);
                return response.toString();
            } catch (Throwable t) {
                synchronized (startupCleanupLock) {
                    startupCleanupRunning = false;
                }
                try {
                    response.put("running", false);
                    response.put("started", false);
                    response.put("message", "无法启动自启动清理");
                } catch (Exception ignored) {
                }
                return response.toString();
            }
        }

        @JavascriptInterface
        public String pollStartupCleanup() {
            JSONObject response = new JSONObject();
            try {
                boolean running;
                String result = null;
                synchronized (startupCleanupLock) {
                    running = startupCleanupRunning;
                    if (!running && startupCleanupResult != null) {
                        result = startupCleanupResult;
                        startupCleanupResult = null;
                    }
                }
                response.put("running", running);
                response.put("ready", result != null);
                if (result != null) {
                    response.put("result", new JSONObject(result));
                }
                return response.toString();
            } catch (Throwable t) {
                try {
                    response.put("running", false);
                    response.put("ready", false);
                    response.put("message", "读取自启动结果失败");
                } catch (Exception ignored) {
                }
                return response.toString();
            }
        }

        private String startupCleanupFailure(String message) {
            try {
                JSONObject result = new JSONObject();
                result.put("ok", false);
                result.put("message", message);
                return result.toString();
            } catch (Exception ignored) {
                return "{\"ok\":false,\"message\":\"修改自启动失败\"}";
            }
        }

        private String performStartupChange(boolean enable, String pkg) {
            try {
                if (!(Shizuku.pingBinder() && !Shizuku.isPreV11()
                        && Shizuku.checkSelfPermission()
                        == PackageManager.PERMISSION_GRANTED)) {
                    return startupCleanupFailure("修改自启动需要 Shizuku");
                }
                String target = pkg == null ? "" : pkg.trim();
                if (!target.isEmpty() && !target.matches("[A-Za-z0-9._]+")) {
                    return startupCleanupFailure("无效的应用包名");
                }
                Set<String> launchable = getLaunchablePackages();
                Map<String, Boolean> thirdParty = new LinkedHashMap<>();
                Set<String> bootPackages = new HashSet<>();
                for (BootReceiverInfo info : queryBootReceivers()) {
                    if (info.pkg == null || info.pkg.equals(getPackageName())) continue;
                    if (!launchable.contains(info.pkg)) continue;
                    bootPackages.add(info.pkg);
                    if (!info.system) thirdParty.put(info.pkg, Boolean.TRUE);
                }
                Set<String> records = getStartupRestrictedPackages();
                List<String> targets = new ArrayList<>();
                if (!target.isEmpty()) {
                    if (!bootPackages.contains(target)) {
                        return startupCleanupFailure("没有找到这个应用的开机启动接收器");
                    }
                    if (!thirdParty.containsKey(target)) {
                        return startupCleanupFailure("系统应用的自启动不会被修改");
                    }
                    if (enable) {
                        if (!records.contains(target)) {
                            return startupCleanupFailure("这个应用没有由本应用限制自启动");
                        }
                    } else if (records.contains(target)) {
                        return startupCleanupFailure("这个应用的自启动已经受限");
                    }
                    targets.add(target);
                } else if (enable) {
                    targets.addAll(records);
                    targets.retainAll(getInstalledPackages());
                    if (targets.isEmpty()) {
                        return startupCleanupFailure("没有可恢复的自启动项");
                    }
                } else {
                    for (String candidate : thirdParty.keySet()) {
                        if (!records.contains(candidate)) targets.add(candidate);
                    }
                    if (targets.isEmpty()) {
                        return startupCleanupFailure("没有需要清理的自启动项");
                    }
                }
                int changed = 0;
                int failed = 0;
                for (String targetPkg : targets) {
                    boolean ok = setStartupBackgroundRestriction(targetPkg, !enable);
                    if (ok) {
                        changed++;
                        if (enable) records.remove(targetPkg);
                        else records.add(targetPkg);
                    } else {
                        failed++;
                    }
                }
                if (changed > 0) saveStartupRestrictedPackages(records);
                JSONObject result = new JSONObject();
                result.put("ok", changed > 0);
                result.put("action", enable ? "enable" : "disable");
                result.put("changed", changed);
                result.put("failed", failed);
                result.put("packages", changed);
                result.put("method", "shizuku");
                String message;
                if (changed > 0) {
                    message = (enable ? "已恢复 " : "已限制 ")
                            + changed + " 个应用的后台自启动";
                    if (failed > 0) message += "，另有 " + failed + " 项失败";
                } else if (failed > 0) {
                    message = "设置后台限制失败，系统可能限制了 AppOps 修改";
                } else {
                    message = enable ? "没有可恢复的自启动项" : "没有需要清理的自启动项";
                }
                result.put("message", message);
                return result.toString();
            } catch (Throwable t) {
                return startupCleanupFailure("修改自启动失败，请稍后再试");
            }
        }

        private boolean setStartupBackgroundRestriction(String pkg, boolean restrict) {
            String quoted = shellQuote(pkg);
            String mode = restrict ? "ignore" : "allow";
            String command = "cmd appops set --user 0 " + quoted
                    + " RUN_ANY_IN_BACKGROUND " + mode + " 2>&1; "
                    + "echo '@@DSH_APPOP@@'; "
                    + "cmd appops get --user 0 " + quoted
                    + " RUN_ANY_IN_BACKGROUND 2>&1";
            try {
                ShellResult result = runShizukuCommand(command, 8);
                if (!startupCommandOk(result)) return false;
                String text = String.valueOf(result.stdout);
                int marker = text.indexOf("@@DSH_APPOP@@");
                if (marker < 0) return false;
                String readback = text.substring(marker + 13).toLowerCase(Locale.ROOT);
                if (restrict) return readback.contains("ignore");
                return readback.contains("allow")
                        || readback.contains("default")
                        || readback.contains("foreground");
            } catch (Throwable ignored) {
                return false;
            }
        }

        private boolean startupCommandOk(ShellResult result) {
            if (result == null || result.exitCode != 0) return false;
            String output = (String.valueOf(result.stdout) + "\n"
                    + String.valueOf(result.stderr)).toLowerCase(Locale.ROOT);
            return !output.contains("error:")
                    && !output.contains("exception")
                    && !output.contains("illegal")
                    && !output.contains("denied")
                    && !output.contains("unknown command")
                    && !output.contains("not found");
        }

        private String shellQuote(String value) {
            if (value == null) return "''";
            return "'" + value.replace("'", "'\\''") + "'";
        }

        @JavascriptInterface
        public String getShizukuStatus() {
            synchronized (MainActivity.this) {
                try {
                    return buildShizukuStatus().toString();
                } catch (Throwable t) {
                    return errorJson("无法检测 Shizuku");
                }
            }
        }

        @JavascriptInterface
        public boolean requestShizukuPermission() {
            try {
                if (!Shizuku.pingBinder() || Shizuku.isPreV11()) return false;
                if (Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) {
                    return true;
                }
                runOnUiThread(() -> {
                    try {
                        Shizuku.requestPermission(SHIZUKU_REQUEST_CODE);
                    } catch (Throwable ignored) {
                    }
                });
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openShizukuManager() {
            try {
                Intent intent = getPackageManager()
                        .getLaunchIntentForPackage(SHIZUKU_PACKAGE);
                if (intent == null) return false;
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public String getShizukuSnapshot(boolean withProcesses) {
            synchronized (MainActivity.this) {
                JSONObject root = new JSONObject();
                try {
                    boolean running = Shizuku.pingBinder();
                    boolean granted = running && !Shizuku.isPreV11()
                            && Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED;
                    root.put("connected", running && granted);
                    root.put("running", running);
                    root.put("granted", granted);
                    if (!running || !granted) return root.toString();
                    root.put("uid", Shizuku.getUid());
                    ensureUsage();

                    String command = buildShizukuCommand(withProcesses);
                    ShellResult result = runShizukuCommand(command);
                    String[] sections = splitShizukuSections(result.stdout);
                    if (sections == null) {
                        String detail = result.stderr == null ? "" : result.stderr.trim();
                        if (detail.length() > 140) detail = detail.substring(0, 140);
                        root.put("error", "Shizuku 命令输出异常"
                                + (detail.isEmpty() ? "" : "：" + detail));
                        return root.toString();
                    }
                    CpuSample cpuSample = parseCpuSample(sections[0]);
                    JSONObject cpu = updateShizukuCpu(cpuSample);
                    if (cpu != null) root.put("cpu", cpu);
                    if (withProcesses) {
                        buildShizukuProcesses(cpuSample, sections[1], sections[2], root);
                    }
                    root.put("usageAccess", usageAccess);
                    return root.toString();
                } catch (Throwable t) {
                    try {
                        String message = t.getMessage();
                        root.put("error", "Shizuku 数据读取失败"
                                + (message == null || message.isEmpty()
                                ? "：" + t.getClass().getSimpleName() : "：" + message));
                    } catch (Exception ignored) {
                    }
                    return root.toString();
                }
            }
        }

        @JavascriptInterface
        public String shizukuForceStop(String pkg) {
            synchronized (MainActivity.this) {
                JSONObject result = new JSONObject();
                try {
                    if (!Shizuku.pingBinder() || Shizuku.isPreV11()
                            || Shizuku.checkSelfPermission()
                            != PackageManager.PERMISSION_GRANTED) {
                        result.put("ok", false);
                        result.put("message", "Shizuku 尚未授权");
                        return result.toString();
                    }
                    if (pkg == null || pkg.equals(getPackageName())
                            || !pkg.matches("[A-Za-z0-9._]+")) {
                        result.put("ok", false);
                        result.put("message", "无法停止该应用");
                        return result.toString();
                    }
                    ApplicationInfo info = getPackageManager().getApplicationInfo(pkg, 0);
                    if (info.uid < 10000) {
                        result.put("ok", false);
                        result.put("message", "为保持系统稳定，Shizuku 强制停止仅支持普通应用");
                        return result.toString();
                    }
                    ShellResult shell = runShizukuCommand(
                            "am force-stop " + pkg + " 2>&1");
                    if (shell.exitCode == 0) {
                        result.put("ok", true);
                        result.put("message", "已通过 Shizuku 强制停止");
                    } else {
                        result.put("ok", false);
                        result.put("message", "强制停止失败，系统拒绝了请求");
                    }
                    return result.toString();
                } catch (Throwable t) {
                    try {
                        result.put("ok", false);
                        result.put("message", "强制停止失败");
                    } catch (Exception ignored) {
                    }
                    return result.toString();
                }
            }
        }

        @JavascriptInterface
        public boolean openAppDetails(String pkg) {
            if (pkg == null || pkg.isEmpty()) return false;
            try {
                Intent intent = new Intent(
                        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + pkg));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openUsageAccessSettings() {
            try {
                Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Throwable t) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(fallback);
                    return true;
                } catch (Throwable ignored) {
                    return false;
                }
            }
        }

        @JavascriptInterface
        public boolean openStorageSettings() {
            try {
                Intent intent = new Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Throwable t) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(fallback);
                    return true;
                } catch (Throwable ignored) {
                    return false;
                }
            }
        }

        @JavascriptInterface
        public void setSystemBars(final boolean dark) {
            runOnUiThread(() -> applySystemBars(dark));
        }

        @JavascriptInterface
        public void setBackIntercept(boolean enabled) {
            backIntercept = enabled;
        }
    }

    // ---------------------------------------------------------------------
    // 系统指标
    // ---------------------------------------------------------------------

    private JSONObject buildDevice() throws JSONException {
        JSONObject device = new JSONObject();
        device.put("model", Build.MODEL == null ? "Android" : Build.MODEL);
        device.put("manufacturer", Build.MANUFACTURER == null ? "" : Build.MANUFACTURER);
        device.put("android", Build.VERSION.RELEASE == null ? "" : Build.VERSION.RELEASE);
        device.put("sdk", Build.VERSION.SDK_INT);
        device.put("uptimeSec", SystemClock.elapsedRealtime() / 1000L);
        device.put("cores", Runtime.getRuntime().availableProcessors());
        return device;
    }

    private static class CpuSample {
        long total = 0;
        long idle = 0;
        List<Long> coreTotal = new ArrayList<>();
        List<Long> coreIdle = new ArrayList<>();
    }

    private CpuSample readCpuSample() {
        return parseCpuSample(readFile("/proc/stat", 65536));
    }

    private CpuSample parseCpuSample(String content) {
        if (content == null) return null;
        CpuSample sample = new CpuSample();
        boolean got = false;
        try {
            String[] lines = content.split("\n");
            for (String line : lines) {
                if (!line.startsWith("cpu")) continue;
                String[] parts = line.trim().split("\\s+");
                if (parts.length < 5) continue;
                long total = 0;
                long idle = 0;
                for (int i = 1; i <= 8 && i < parts.length; i++) {
                    long value = parseLong(parts[i], 0);
                    total += value;
                    if (i == 4 || i == 5) idle += value;
                }
                if ("cpu".equals(parts[0])) {
                    sample.total = total;
                    sample.idle = idle;
                    got = true;
                } else if (parts[0].startsWith("cpu")) {
                    sample.coreTotal.add(total);
                    sample.coreIdle.add(idle);
                }
            }
        } catch (Throwable ignored) {
        }
        if (!got) {
            sample.total = 0;
            sample.idle = 0;
            sample.coreTotal.clear();
            sample.coreIdle.clear();
            return null;
        }
        if (sample.coreTotal.isEmpty()) {
            sample.coreTotal.add(sample.total);
            sample.coreIdle.add(sample.idle);
        }
        return sample;
    }

    private JSONObject buildCpu() throws JSONException {
        CpuSample sample = readCpuSample();
        if (sample != null) {
            int coreCount = sample.coreTotal.size();
            if (lastCoreUsage.length != coreCount) {
                lastCoreUsage = new double[coreCount];
                Arrays.fill(lastCoreUsage, -1);
            }
            if (prevCpuTotal >= 0) {
                long deltaTotal = sample.total - prevCpuTotal;
                long deltaIdle = sample.idle - prevCpuIdle;
                if (deltaTotal > 0) {
                    lastCpuUsage = clamp((deltaTotal - deltaIdle) * 100.0 / deltaTotal);
                }
                if (prevCoreTotal == null || prevCoreTotal.length != coreCount) {
                    prevCoreTotal = new long[coreCount];
                    prevCoreIdle = new long[coreCount];
                    for (int i = 0; i < coreCount; i++) {
                        prevCoreTotal[i] = sample.coreTotal.get(i);
                        prevCoreIdle[i] = sample.coreIdle.get(i);
                    }
                } else {
                    for (int i = 0; i < coreCount; i++) {
                        long coreDeltaTotal = sample.coreTotal.get(i) - prevCoreTotal[i];
                        long coreDeltaIdle = sample.coreIdle.get(i) - prevCoreIdle[i];
                        if (coreDeltaTotal > 0) {
                            lastCoreUsage[i] = clamp(
                                    (coreDeltaTotal - coreDeltaIdle) * 100.0 / coreDeltaTotal);
                        }
                        prevCoreTotal[i] = sample.coreTotal.get(i);
                        prevCoreIdle[i] = sample.coreIdle.get(i);
                    }
                }
            } else {
                prevCoreTotal = new long[coreCount];
                prevCoreIdle = new long[coreCount];
                for (int i = 0; i < coreCount; i++) {
                    prevCoreTotal[i] = sample.coreTotal.get(i);
                    prevCoreIdle[i] = sample.coreIdle.get(i);
                }
            }
            prevCpuTotal = sample.total;
            prevCpuIdle = sample.idle;
        } else if (lastCoreUsage.length == 0) {
            int n = Runtime.getRuntime().availableProcessors();
            lastCoreUsage = new double[Math.max(1, n)];
            Arrays.fill(lastCoreUsage, -1);
        }
        JSONObject cpu = new JSONObject();
        cpu.put("usage", round1(lastCpuUsage));
        JSONArray cores = new JSONArray();
        for (double value : lastCoreUsage) cores.put(round1(value));
        cpu.put("cores", cores);
        cpu.put("count", lastCoreUsage.length);
        return cpu;
    }

    private JSONObject buildMemory() throws JSONException {
        ActivityManager am =
                (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
        ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
        if (am != null) am.getMemoryInfo(mi);
        long total = mi.totalMem;
        long available = mi.availMem;
        long cached = 0;
        long swapTotal = 0;
        long swapFree = 0;
        Map<String, Long> meminfo = readMeminfo();
        if (meminfo.containsKey("MemTotal")) {
            long memTotal = meminfo.get("MemTotal");
            if (total <= 0) total = memTotal;
        }
        if (meminfo.containsKey("MemAvailable")) {
            long memAvailable = meminfo.get("MemAvailable");
            if (available <= 0 || memAvailable < available) available = memAvailable;
        }
        if (meminfo.containsKey("Cached")) cached += meminfo.get("Cached");
        if (meminfo.containsKey("SReclaimable")) cached += meminfo.get("SReclaimable");
        if (meminfo.containsKey("Shmem")) cached -= meminfo.get("Shmem");
        if (cached < 0) cached = 0;
        if (meminfo.containsKey("SwapTotal")) swapTotal = meminfo.get("SwapTotal");
        if (meminfo.containsKey("SwapFree")) swapFree = meminfo.get("SwapFree");
        if (total > 0 && available > total) available = total;
        JSONObject memory = new JSONObject();
        memory.put("total", total);
        memory.put("available", available);
        memory.put("used", Math.max(0, total - available));
        memory.put("cached", cached);
        memory.put("swapTotal", swapTotal);
        memory.put("swapFree", swapFree);
        return memory;
    }

    private Map<String, Long> readMeminfo() {
        Map<String, Long> map = new HashMap<>();
        try (BufferedReader reader = new BufferedReader(new FileReader("/proc/meminfo"))) {
            String line;
            while ((line = reader.readLine()) != null) {
                int colon = line.indexOf(':');
                if (colon <= 0) continue;
                String key = line.substring(0, colon).trim();
                String[] rest = line.substring(colon + 1).trim().split("\\s+");
                if (rest.length == 0) continue;
                long value = parseLong(rest[0], 0);
                if (rest.length > 1 && rest[1].equalsIgnoreCase("kB")) value *= 1024L;
                map.put(key, value);
            }
        } catch (Throwable ignored) {
        }
        return map;
    }

    private JSONObject buildStorage() throws JSONException {
        File dataDir = Environment.getDataDirectory();
        StatFs stat = new StatFs(dataDir.getAbsolutePath());
        long total = stat.getTotalBytes();
        long free = stat.getAvailableBytes();
        JSONObject storage = new JSONObject();
        storage.put("total", total);
        storage.put("free", free);
        storage.put("used", Math.max(0, total - free));
        storage.put("path", dataDir.getAbsolutePath());
        return storage;
    }

    private long readFreeStorageBytes() {
        try {
            StatFs stat = new StatFs(
                    Environment.getDataDirectory().getAbsolutePath());
            return stat.getAvailableBytes();
        } catch (Throwable t) {
            return -1;
        }
    }

    private JSONObject buildBattery() throws JSONException {
        int level = -1;
        int scale = -1;
        int status = -1;
        int temperatureTenths = 0;
        int voltage = 0;
        int health = -1;
        try {
            Intent battery = registerReceiver(
                    null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (battery != null) {
                level = battery.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                scale = battery.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                status = battery.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                temperatureTenths = battery.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0);
                voltage = battery.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0);
                health = battery.getIntExtra(BatteryManager.EXTRA_HEALTH, -1);
            }
        } catch (Throwable ignored) {
        }
        BatteryManager bm = (BatteryManager) getSystemService(Context.BATTERY_SERVICE);
        int percent = -1;
        if (level >= 0 && scale > 0) percent = Math.round(level * 100f / scale);
        if (bm != null && percent < 0) {
            try {
                percent = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
            } catch (Throwable ignored) {
            }
        }
        boolean charging = status == BatteryManager.BATTERY_STATUS_CHARGING
                || status == BatteryManager.BATTERY_STATUS_FULL;
        if (bm != null) {
            try {
                if (bm.isCharging()) charging = true;
            } catch (Throwable ignored) {
            }
        }
        JSONObject battery = new JSONObject();
        battery.put("level", percent);
        battery.put("charging", charging);
        battery.put("temperature", temperatureTenths > 0 ? temperatureTenths / 10.0 : 0);
        battery.put("voltage", voltage);
        battery.put("health", health);
        battery.put("status", status);
        return battery;
    }

    private JSONObject buildThermal() throws JSONException {
        int status = PowerManager.THERMAL_STATUS_NONE;
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                status = pm.getCurrentThermalStatus();
            }
        } catch (Throwable ignored) {
        }
        JSONObject thermal = new JSONObject();
        thermal.put("status", status);
        thermal.put("label", thermalLabel(status));
        return thermal;
    }

    private static String thermalLabel(int status) {
        switch (status) {
            case PowerManager.THERMAL_STATUS_LIGHT:
                return "轻度";
            case PowerManager.THERMAL_STATUS_MODERATE:
                return "中度";
            case PowerManager.THERMAL_STATUS_SEVERE:
                return "严重";
            case PowerManager.THERMAL_STATUS_CRITICAL:
                return "危急";
            case PowerManager.THERMAL_STATUS_EMERGENCY:
                return "紧急";
            case PowerManager.THERMAL_STATUS_SHUTDOWN:
                return "即将关机";
            case PowerManager.THERMAL_STATUS_NONE:
            default:
                return "正常";
        }
    }

    private JSONObject buildNetwork() throws JSONException {
        String type = "none";
        long downKbps = 0;
        long upKbps = 0;
        try {
            ConnectivityManager cm =
                    (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                Network active = cm.getActiveNetwork();
                if (active != null) {
                    NetworkCapabilities caps = cm.getNetworkCapabilities(active);
                    if (caps != null) {
                        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) {
                            type = "vpn";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                            type = "wifi";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                            type = "cellular";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                            type = "ethernet";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_BLUETOOTH)) {
                            type = "bluetooth";
                        } else {
                            type = "other";
                        }
                        downKbps = caps.getLinkDownstreamBandwidthKbps();
                        upKbps = caps.getLinkUpstreamBandwidthKbps();
                    }
                }
            }
        } catch (Throwable ignored) {
        }

        long rx = TrafficStats.getTotalRxBytes();
        long tx = TrafficStats.getTotalTxBytes();
        if (rx < 0) rx = 0;
        if (tx < 0) tx = 0;
        long now = SystemClock.elapsedRealtime();
        double rxRate = 0;
        double txRate = 0;
        if (prevNetAt > 0 && now > prevNetAt && prevRxBytes >= 0) {
            long elapsed = now - prevNetAt;
            rxRate = Math.max(0, (rx - prevRxBytes) * 1000.0 / elapsed);
            txRate = Math.max(0, (tx - prevTxBytes) * 1000.0 / elapsed);
        }
        prevRxBytes = rx;
        prevTxBytes = tx;
        prevNetAt = now;

        JSONObject network = new JSONObject();
        network.put("type", type);
        network.put("rxRate", rxRate);
        network.put("txRate", txRate);
        network.put("rxTotal", rx);
        network.put("txTotal", tx);
        network.put("downKbps", downKbps);
        network.put("upKbps", upKbps);
        return network;
    }

    // ---------------------------------------------------------------------
    // 进程
    // ---------------------------------------------------------------------

    private static class UsageAgg {
        long totalFg = 0;
        int launches = 0;
        long lastUsed = 0;
        boolean active = false;
    }

    private void ensureUsage() {
        long now = System.currentTimeMillis();
        if (usageCacheAt != 0 && now - usageCacheAt < USAGE_CACHE_MS) return;
        usageCacheAt = now;
        usageAccess = hasUsageAccess();
        usageMap = new HashMap<>();
        activePackages = new HashSet<>();
        if (!usageAccess) return;
        try {
            UsageStatsManager usm =
                    (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm == null) return;
            UsageEvents events = usm.queryEvents(now - USAGE_WINDOW_MS, now);
            if (events == null) return;
            UsageEvents.Event event = new UsageEvents.Event();
            Map<String, Long> starts = new HashMap<>();
            while (events.hasNextEvent()) {
                if (!events.getNextEvent(event)) break;
                String pkg = event.getPackageName();
                if (pkg == null || pkg.isEmpty()) continue;
                int type = event.getEventType();
                long stamp = event.getTimeStamp();
                UsageAgg agg = usageMap.get(pkg);
                if (agg == null) {
                    agg = new UsageAgg();
                    usageMap.put(pkg, agg);
                }
                boolean foreground = type == UsageEvents.Event.MOVE_TO_FOREGROUND
                        || type == UsageEvents.Event.ACTIVITY_RESUMED;
                boolean background = type == UsageEvents.Event.MOVE_TO_BACKGROUND
                        || type == UsageEvents.Event.ACTIVITY_PAUSED
                        || type == UsageEvents.Event.ACTIVITY_STOPPED;
                if (foreground) {
                    Long start = starts.get(pkg);
                    if (start == null) {
                        starts.put(pkg, stamp);
                        agg.launches++;
                    }
                    agg.lastUsed = Math.max(agg.lastUsed, stamp);
                } else if (background) {
                    Long start = starts.remove(pkg);
                    if (start != null && stamp > start) agg.totalFg += stamp - start;
                } else if (type == UsageEvents.Event.SCREEN_NON_INTERACTIVE
                        || type == UsageEvents.Event.DEVICE_SHUTDOWN) {
                    for (Map.Entry<String, Long> open : starts.entrySet()) {
                        UsageAgg openAgg = usageMap.get(open.getKey());
                        if (openAgg != null && stamp > open.getValue()) {
                            openAgg.totalFg += stamp - open.getValue();
                        }
                    }
                    starts.clear();
                }
            }
            for (Map.Entry<String, Long> open : starts.entrySet()) {
                UsageAgg agg = usageMap.get(open.getKey());
                if (agg != null && now > open.getValue()) {
                    agg.totalFg += now - open.getValue();
                    agg.active = true;
                }
                activePackages.add(open.getKey());
            }
        } catch (Throwable ignored) {
            usageMap = new HashMap<>();
            activePackages = new HashSet<>();
        }
    }

    private boolean hasUsageAccess() {
        try {
            AppOpsManager ops = (AppOpsManager) getSystemService(Context.APP_OPS_SERVICE);
            if (ops == null) return false;
            int mode = ops.checkOpNoThrow(
                    AppOpsManager.OPSTR_GET_USAGE_STATS,
                    Process.myUid(),
                    getPackageName());
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Throwable t) {
            return false;
        }
    }

    private JSONObject buildProcesses() throws JSONException {
        JSONObject root = new JSONObject();
        root.put("usageAccess", usageAccess);
        root.put("restricted", true);
        JSONArray out = new JSONArray();

        Set<String> installed = getInstalledPackages();
        Map<Integer, ActivityManager.RunningAppProcessInfo> runningMap = new HashMap<>();
        try {
            ActivityManager am =
                    (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            if (am != null) {
                List<ActivityManager.RunningAppProcessInfo> running =
                        am.getRunningAppProcesses();
                if (running != null) {
                    for (ActivityManager.RunningAppProcessInfo info : running) {
                        runningMap.put(info.pid, info);
                    }
                }
            }
        } catch (Throwable ignored) {
        }

        CpuSample cpuSample = readCpuSample();
        long procDelta = 0;
        long sampleTotal = -1;
        if (cpuSample != null) {
            sampleTotal = cpuSample.total;
            if (prevProcTotalTicks >= 0) procDelta = sampleTotal - prevProcTotalTicks;
        }

        Map<Integer, Long> ticksNow = new HashMap<>();
        Map<Integer, Double> cpuNow = new HashMap<>();
        List<JSONObject> items = new ArrayList<>();
        Set<String> realPackages = new HashSet<>();
        int realCount = 0;
        File[] procFiles = new File("/proc").listFiles();
        if (procFiles != null) {
            for (File procFile : procFiles) {
                String name = procFile.getName();
                if (name.isEmpty() || !Character.isDigit(name.charAt(0))) continue;
                int pid;
                try {
                    pid = Integer.parseInt(name);
                } catch (NumberFormatException e) {
                    continue;
                }
                String stat = readFile(procFile.getPath() + "/stat", 2048);
                if (stat == null) continue;
                int left = stat.indexOf('(');
                int right = stat.lastIndexOf(')');
                if (left < 0 || right <= left) continue;
                if (right + 2 >= stat.length()) continue;
                String comm = stat.substring(left + 1, right);
                String[] fields = stat.substring(right + 2).trim().split("\\s+");
                if (fields.length < 22) continue;
                String stateChar = fields[0];
                long utime = parseLong(fields[11], 0);
                long stime = parseLong(fields[12], 0);
                long ticks = utime + stime;
                long rssPages = parseLong(fields[21], 0);
                int threads = (int) parseLong(fields[17], 1);

                long uid = readUid(procFile.getPath(), pid);
                String cmd = readFile(procFile.getPath() + "/cmdline", 512);
                if (cmd != null) {
                    cmd = cmd.replace('\0', ' ').trim();
                } else {
                    cmd = "";
                }
                // 内核线程没有 cmdline，任务管理器没有展示它们的价值。
                if (cmd.isEmpty() && uid < 10000 && pid != 1) continue;
                realCount++;

                String processName;
                if (!cmd.isEmpty()) {
                    String[] parts = cmd.split("\\s+");
                    processName = parts[0];
                } else if (!comm.isEmpty()) {
                    processName = comm;
                } else {
                    processName = "pid " + pid;
                }
                ActivityManager.RunningAppProcessInfo runningInfo = runningMap.get(pid);
                String pkg = findPackage(processName, uid, runningInfo, installed);
                boolean isApp = pkg != null || uid >= 10000;
                boolean foreground = false;
                if (pkg != null) {
                    if (activePackages.contains(pkg)) foreground = true;
                    if (runningInfo != null
                            && runningInfo.importance
                            <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_VISIBLE) {
                        foreground = true;
                    }
                }

                double cpu = 0;
                Long previousTicks = prevProcTicks.get(pid);
                if (procDelta > 0 && previousTicks != null && ticks >= previousTicks) {
                    cpu = clamp((ticks - previousTicks) * 100.0 / procDelta);
                } else if (lastProcCpu.containsKey(pid)) {
                    cpu = lastProcCpu.get(pid);
                }
                ticksNow.put(pid, ticks);
                cpuNow.put(pid, cpu);

                JSONObject item = new JSONObject();
                item.put("pid", pid);
                String label = pkg != null ? getLabel(pkg)
                        : (processName.isEmpty() ? comm : processName);
                item.put("name", label);
                if (pkg != null) item.put("pkg", pkg);
                item.put("cmd", pkg != null && !label.equals(processName) ? processName : cmd);
                item.put("uid", uid);
                item.put("cpu", round1(cpu));
                item.put("memory", Math.max(0, rssPages) * pageSize);
                item.put("state", stateLabel(stateChar));
                item.put("threads", threads);
                item.put("cpuTimeMs", ticks * 1000L / Math.max(1, clockTicks));
                item.put("group", !isApp ? "system" : (foreground ? "app" : "background"));
                item.put("foreground", foreground);
                item.put("virtual", false);
                items.add(item);
                if (pkg != null) realPackages.add(pkg);
            }
        }

        prevProcTicks.clear();
        prevProcTicks.putAll(ticksNow);
        lastProcCpu.clear();
        lastProcCpu.putAll(cpuNow);
        if (sampleTotal >= 0) prevProcTotalTicks = sampleTotal;

        // 如果系统只允许看到极少数进程，用最近使用中的应用补齐当前前台应用。
        if (usageAccess) {
            for (Map.Entry<String, UsageAgg> entry : usageMap.entrySet()) {
                String pkg = entry.getKey();
                if (!entry.getValue().active) continue;
                if (realPackages.contains(pkg)) continue;
                JSONObject item = new JSONObject();
                item.put("pid", 0);
                item.put("pkg", pkg);
                item.put("name", getLabel(pkg));
                item.put("cmd", pkg);
                item.put("uid", getUidForPackage(pkg));
                item.put("cpu", 0);
                item.put("memory", 0);
                item.put("state", "最近使用");
                item.put("threads", 0);
                item.put("cpuTimeMs", 0);
                item.put("group", "app");
                item.put("foreground", true);
                item.put("virtual", true);
                items.add(item);
            }
        }

        Collections.sort(items, (a, b) -> {
            int cmp = Double.compare(b.optDouble("cpu", 0), a.optDouble("cpu", 0));
            if (cmp != 0) return cmp;
            return Long.compare(b.optLong("memory", 0), a.optLong("memory", 0));
        });
        int limit = Math.min(items.size(), MAX_PROCESSES);
        for (int i = 0; i < limit; i++) out.put(items.get(i));
        root.put("restricted", realCount < 8);
        root.put("realCount", realCount);
        root.put("processes", out);
        return root;
    }

    // ---------------------------------------------------------------------
    // Shizuku（shell/root）：读取被 Android 屏蔽的 CPU 与进程数据
    // ---------------------------------------------------------------------

    private boolean isShizukuInstalled() {
        try {
            getPackageManager().getPackageInfo(SHIZUKU_PACKAGE, 0);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    private JSONObject buildShizukuStatus() throws JSONException {
        JSONObject status = new JSONObject();
        boolean installed = isShizukuInstalled();
        boolean running = false;
        boolean granted = false;
        boolean preV11 = false;
        int version = -1;
        int uid = -1;
        String error = null;
        try {
            running = Shizuku.pingBinder();
            if (running) {
                preV11 = Shizuku.isPreV11();
                try {
                    version = Shizuku.getVersion();
                } catch (Throwable ignored) {
                }
                if (!preV11) {
                    granted = Shizuku.checkSelfPermission()
                            == PackageManager.PERMISSION_GRANTED;
                    if (granted) {
                        try {
                            uid = Shizuku.getUid();
                        } catch (Throwable ignored) {
                        }
                    }
                }
            }
        } catch (Throwable t) {
            error = "无法连接 Shizuku";
        }
        status.put("installed", installed);
        status.put("running", running);
        status.put("granted", granted);
        status.put("preV11", preV11);
        status.put("version", version);
        status.put("uid", uid);
        if (error != null) status.put("error", error);
        return status;
    }

    private static class ShellResult {
        String stdout = "";
        String stderr = "";
        int exitCode = -1;
    }

    private String buildShizukuCommand(boolean withProcesses) {
        StringBuilder command = new StringBuilder();
        command.append("cat /proc/stat 2>/dev/null; echo '@@DSH_PS@@'; ");
        if (withProcesses) {
            command.append("ps -A -w -o PID,PPID,UID,RSS,NAME 2>/dev/null; ");
            command.append("echo '@@DSH_STAT@@'; ");
            // 注意：不要为每个 PID 单独 fork cat。Android 上进程很多时，
            // 数百次 fork 会让这条命令超过 4 秒并被判定为超时，导致读不到数据并且卡顿。
            command.append("cat /proc/[0-9]*/stat 2>/dev/null");
        } else {
            command.append("echo '@@DSH_STAT@@'");
        }
        return command.toString();
    }

    private static String[] splitShizukuSections(String output) {
        if (output == null) return null;
        int psMarker = output.indexOf("@@DSH_PS@@");
        int statMarker = output.indexOf("@@DSH_STAT@@");
        if (psMarker < 0 || statMarker < 0 || statMarker < psMarker) return null;
        return new String[]{
                output.substring(0, psMarker),
                output.substring(psMarker + "@@DSH_PS@@".length(), statMarker),
                output.substring(statMarker + "@@DSH_STAT@@".length())
        };
    }

    private Method getShizukuNewProcessMethod() throws Exception {
        if (shizukuNewProcessMethod == null) {
            Method method = Shizuku.class.getDeclaredMethod(
                    "newProcess", String[].class, String[].class, String.class);
            method.setAccessible(true);
            shizukuNewProcessMethod = method;
        }
        return shizukuNewProcessMethod;
    }

    private static void copyStream(InputStream input, ByteArrayOutputStream output) {
        try {
            byte[] buffer = new byte[4096];
            int read;
            while ((read = input.read(buffer)) > 0) {
                output.write(buffer, 0, read);
            }
        } catch (Throwable ignored) {
        } finally {
            try {
                input.close();
            } catch (Throwable ignored) {
            }
        }
    }

    private ShellResult runShizukuCommand(String command) throws Exception {
        return runShizukuCommand(command, 4);
    }

    private ShellResult runShizukuCommand(String command, long timeoutSeconds) throws Exception {
        Method method = getShizukuNewProcessMethod();
        java.lang.Process process;
        try {
            process = (java.lang.Process) method.invoke(null, new Object[]{
                    new String[]{"/system/bin/sh", "-c", command}, null, null});
        } catch (Throwable t) {
            throw new IOException("无法启动 Shizuku shell 进程（"
                    + t.getClass().getSimpleName() + "）");
        }
        if (process == null) throw new IOException("Shizuku 没有返回进程");

        final ByteArrayOutputStream stdout = new ByteArrayOutputStream();
        final ByteArrayOutputStream stderr = new ByteArrayOutputStream();
        final java.lang.Process target = process;
        Thread outThread = new Thread(() -> copyStream(target.getInputStream(), stdout));
        Thread errThread = new Thread(() -> copyStream(target.getErrorStream(), stderr));
        outThread.start();
        errThread.start();

        boolean finished;
        try {
            if (process instanceof ShizukuRemoteProcess) {
                finished = ((ShizukuRemoteProcess) process)
                        .waitForTimeout(timeoutSeconds, TimeUnit.SECONDS);
            } else {
                finished = process.waitFor(timeoutSeconds, TimeUnit.SECONDS);
            }
        } catch (Throwable t) {
            try {
                process.destroy();
            } catch (Throwable ignored) {
            }
            throw new IOException("等待 Shizuku 命令超时");
        }
        if (!finished) {
            try {
                process.destroy();
            } catch (Throwable ignored) {
            }
            try {
                outThread.join(600);
                errThread.join(600);
            } catch (Throwable ignored) {
            }
            throw new IOException("Shizuku 命令超时");
        }
        int exitCode = -1;
        try {
            exitCode = process.exitValue();
        } catch (Throwable ignored) {
        }
        try {
            outThread.join(1000);
            errThread.join(1000);
        } catch (Throwable ignored) {
        }
        ShellResult result = new ShellResult();
        result.stdout = new String(stdout.toByteArray(), StandardCharsets.UTF_8);
        result.stderr = new String(stderr.toByteArray(), StandardCharsets.UTF_8);
        result.exitCode = exitCode;
        return result;
    }

    private JSONObject updateShizukuCpu(CpuSample sample) throws JSONException {
        if (sample == null) return null;
        int coreCount = sample.coreTotal.size();
        if (shLastCoreUsage.length != coreCount) {
            shLastCoreUsage = new double[coreCount];
            Arrays.fill(shLastCoreUsage, -1);
        }
        if (shPrevCpuTotal >= 0) {
            long deltaTotal = sample.total - shPrevCpuTotal;
            long deltaIdle = sample.idle - shPrevCpuIdle;
            if (deltaTotal > 0) {
                shLastCpuUsage = clamp((deltaTotal - deltaIdle) * 100.0 / deltaTotal);
            }
            if (shPrevCoreTotal == null || shPrevCoreTotal.length != coreCount) {
                shPrevCoreTotal = new long[coreCount];
                shPrevCoreIdle = new long[coreCount];
                for (int i = 0; i < coreCount; i++) {
                    shPrevCoreTotal[i] = sample.coreTotal.get(i);
                    shPrevCoreIdle[i] = sample.coreIdle.get(i);
                }
            } else {
                for (int i = 0; i < coreCount; i++) {
                    long coreDeltaTotal = sample.coreTotal.get(i) - shPrevCoreTotal[i];
                    long coreDeltaIdle = sample.coreIdle.get(i) - shPrevCoreIdle[i];
                    if (coreDeltaTotal > 0) {
                        shLastCoreUsage[i] = clamp(
                                (coreDeltaTotal - coreDeltaIdle) * 100.0 / coreDeltaTotal);
                    }
                    shPrevCoreTotal[i] = sample.coreTotal.get(i);
                    shPrevCoreIdle[i] = sample.coreIdle.get(i);
                }
            }
        } else {
            shPrevCoreTotal = new long[coreCount];
            shPrevCoreIdle = new long[coreCount];
            for (int i = 0; i < coreCount; i++) {
                shPrevCoreTotal[i] = sample.coreTotal.get(i);
                shPrevCoreIdle[i] = sample.coreIdle.get(i);
            }
        }
        shPrevCpuTotal = sample.total;
        shPrevCpuIdle = sample.idle;
        JSONObject cpu = new JSONObject();
        cpu.put("usage", round1(shLastCpuUsage));
        JSONArray cores = new JSONArray();
        for (double value : shLastCoreUsage) cores.put(round1(value));
        cpu.put("cores", cores);
        cpu.put("count", shLastCoreUsage.length);
        return cpu;
    }

    private static class ShProcInfo {
        long uid = -1;
        long rssKb = 0;
        String name = "";
    }

    private static class ShStatInfo {
        String comm = "";
        String state = "?";
        long ticks = 0;
        long rssPages = 0;
        int threads = 0;
    }

    private void buildShizukuProcesses(
            CpuSample cpuSample,
            String psSection,
            String statSection,
            JSONObject root) throws JSONException {
        Map<Integer, ShProcInfo> psMap = new LinkedHashMap<>();
        if (psSection != null) {
            String[] lines = psSection.split("\n");
            for (String line : lines) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                String[] parts = trimmed.split("\\s+", 5);
                if (parts.length < 5) continue;
                int pid = parseInt(parts[0], -1);
                if (pid <= 0) continue;
                ShProcInfo info = new ShProcInfo();
                info.uid = parseLong(parts[2], -1);
                info.rssKb = parseLong(parts[3], 0);
                info.name = parts[4].trim();
                psMap.put(pid, info);
            }
        }

        Map<Integer, ShStatInfo> statMap = new LinkedHashMap<>();
        if (statSection != null) {
            String[] lines = statSection.split("\n");
            for (String line : lines) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                int space = trimmed.indexOf(' ');
                if (space <= 0) continue;
                int pid = parseInt(trimmed.substring(0, space), -1);
                if (pid <= 0) continue;
                int left = trimmed.indexOf('(', space);
                int right = trimmed.lastIndexOf(')');
                if (left < 0 || right <= left || right + 2 >= trimmed.length()) continue;
                String[] fields = trimmed.substring(right + 2).trim().split("\\s+");
                if (fields.length < 22) continue;
                ShStatInfo info = new ShStatInfo();
                info.comm = trimmed.substring(left + 1, right);
                info.state = fields[0];
                info.ticks = parseLong(fields[11], 0) + parseLong(fields[12], 0);
                info.threads = (int) parseLong(fields[17], 0);
                info.rssPages = parseLong(fields[21], 0);
                statMap.put(pid, info);
            }
        }

        Set<Integer> pids = new LinkedHashSet<>();
        pids.addAll(psMap.keySet());
        pids.addAll(statMap.keySet());
        ensureUsage();
        Set<String> installed = getInstalledPackages();
        long sampleTotal = cpuSample != null ? cpuSample.total : -1;
        long procDelta = 0;
        if (sampleTotal >= 0 && shPrevProcTotalTicks >= 0) {
            procDelta = sampleTotal - shPrevProcTotalTicks;
        }

        Map<Integer, Long> ticksNow = new HashMap<>();
        Map<Integer, Double> cpuNow = new HashMap<>();
        List<JSONObject> items = new ArrayList<>();
        int realCount = 0;
        for (Integer pidObj : pids) {
            int pid = pidObj;
            ShProcInfo psInfo = psMap.get(pid);
            ShStatInfo statInfo = statMap.get(pid);
            String processName;
            if (psInfo != null && !psInfo.name.isEmpty()) {
                processName = psInfo.name;
            } else if (statInfo != null && !statInfo.comm.isEmpty()) {
                processName = statInfo.comm;
            } else {
                processName = "pid " + pid;
            }
            String[] nameParts = processName.trim().split("\\s+");
            String shortName = nameParts.length > 0 ? nameParts[0] : processName;
            long uid = psInfo != null ? psInfo.uid : -1;
            String pkg = findPackage(shortName, uid, null, installed);
            boolean isApp = pkg != null || uid >= 10000;
            boolean foreground = pkg != null
                    && (activePackages.contains(pkg) || pkg.equals(getPackageName()));
            long ticks = statInfo != null ? statInfo.ticks : 0;
            long rssPages = statInfo != null ? statInfo.rssPages : 0;
            long memoryBytes = 0;
            if (psInfo != null && psInfo.rssKb > 0) {
                memoryBytes = psInfo.rssKb * 1024L;
            } else if (rssPages > 0) {
                memoryBytes = rssPages * pageSize;
            }
            double cpu = 0;
            Long previousTicks = shPrevProcTicks.get(pid);
            if (procDelta > 0 && previousTicks != null && ticks >= previousTicks) {
                cpu = clamp((ticks - previousTicks) * 100.0 / procDelta);
            } else if (shLastProcCpu.containsKey(pid)) {
                cpu = shLastProcCpu.get(pid);
            }
            ticksNow.put(pid, ticks);
            cpuNow.put(pid, cpu);

            JSONObject item = new JSONObject();
            item.put("pid", pid);
            String label = pkg != null ? getLabel(pkg) : shortName;
            item.put("name", label);
            if (pkg != null) item.put("pkg", pkg);
            item.put("cmd", pkg != null && !label.equals(shortName) ? shortName : processName);
            item.put("uid", uid);
            item.put("cpu", round1(cpu));
            item.put("memory", Math.max(0, memoryBytes));
            item.put("state", statInfo != null ? stateLabel(statInfo.state) : "未知");
            item.put("threads", statInfo != null ? statInfo.threads : 0);
            item.put("cpuTimeMs", ticks * 1000L / Math.max(1, clockTicks));
            item.put("group", !isApp ? "system" : (foreground ? "app" : "background"));
            item.put("foreground", foreground);
            item.put("virtual", false);
            items.add(item);
            realCount++;
        }

        shPrevProcTicks.clear();
        shPrevProcTicks.putAll(ticksNow);
        shLastProcCpu.clear();
        shLastProcCpu.putAll(cpuNow);
        if (sampleTotal >= 0) shPrevProcTotalTicks = sampleTotal;

        Collections.sort(items, (a, b) -> {
            int cmp = Double.compare(b.optDouble("cpu", 0), a.optDouble("cpu", 0));
            if (cmp != 0) return cmp;
            return Long.compare(b.optLong("memory", 0), a.optLong("memory", 0));
        });
        JSONArray out = new JSONArray();
        int limit = Math.min(items.size(), MAX_PROCESSES);
        for (int i = 0; i < limit; i++) out.put(items.get(i));
        root.put("processes", out);
        root.put("realCount", realCount);
        root.put("restricted", psMap.isEmpty());
        root.put("usageAccess", usageAccess);
    }

    // ---------------------------------------------------------------------
    // 游戏模式
    // ---------------------------------------------------------------------

    private Set<String> getPinnedGames() {
        Set<String> result = new HashSet<>();
        try {
            Set<String> stored = getSharedPreferences(GAME_PREFS, MODE_PRIVATE)
                    .getStringSet(GAME_PINS_KEY, null);
            if (stored != null) result.addAll(stored);
        } catch (Throwable ignored) {
        }
        return result;
    }

    private List<ResolveInfo> queryLaunchableActivities() {
        List<ResolveInfo> result = new ArrayList<>();
        try {
            Intent intent = new Intent(Intent.ACTION_MAIN);
            intent.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> list =
                    getPackageManager().queryIntentActivities(intent, 0);
            if (list != null) result.addAll(list);
        } catch (Throwable ignored) {
        }
        return result;
    }

    private JSONObject buildGames() throws JSONException {
        JSONObject root = new JSONObject();
        JSONArray games = new JSONArray();
        Set<String> pinned = getPinnedGames();
        Set<String> seen = new HashSet<>();
        PackageManager pm = getPackageManager();
        for (ResolveInfo ri : queryLaunchableActivities()) {
            ActivityInfo ai = ri.activityInfo;
            if (ai == null || ai.applicationInfo == null) continue;
            String pkg = ai.packageName;
            if (pkg == null || pkg.equals(getPackageName()) || !seen.add(pkg)) continue;
            ApplicationInfo app = ai.applicationInfo;
            boolean detected = app.category == ApplicationInfo.CATEGORY_GAME;
            boolean isPinned = pinned.contains(pkg);
            if (!detected && !isPinned) continue;
            JSONObject game = new JSONObject();
            game.put("pkg", pkg);
            CharSequence label = app.loadLabel(pm);
            game.put("label", label != null && label.length() > 0 ? label.toString() : pkg);
            game.put("pinned", isPinned);
            game.put("detected", detected);
            games.put(game);
        }
        root.put("games", games);
        return root;
    }

    private JSONObject buildLaunchableApps() throws JSONException {
        JSONObject root = new JSONObject();
        JSONArray apps = new JSONArray();
        Set<String> seen = new HashSet<>();
        PackageManager pm = getPackageManager();
        int count = 0;
        for (ResolveInfo ri : queryLaunchableActivities()) {
            ActivityInfo ai = ri.activityInfo;
            if (ai == null || ai.applicationInfo == null) continue;
            String pkg = ai.packageName;
            if (pkg == null || pkg.equals(getPackageName()) || !seen.add(pkg)) continue;
            ApplicationInfo app = ai.applicationInfo;
            JSONObject item = new JSONObject();
            item.put("pkg", pkg);
            CharSequence label = app.loadLabel(pm);
            item.put("label", label != null && label.length() > 0 ? label.toString() : pkg);
            item.put("system", (app.flags & ApplicationInfo.FLAG_SYSTEM) != 0);
            item.put("game", app.category == ApplicationInfo.CATEGORY_GAME);
            apps.put(item);
            count++;
            if (count >= 300) break;
        }
        root.put("apps", apps);
        return root;
    }

    private long readAvailableMemoryBytes() {
        try {
            ActivityManager am =
                    (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return -1;
            ActivityManager.MemoryInfo info = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(info);
            return info.availMem;
        } catch (Throwable t) {
            return -1;
        }
    }

    private String findPackage(
            String processName,
            long uid,
            ActivityManager.RunningAppProcessInfo runningInfo,
            Set<String> installed) {
        String base = processName;
        int colon = base.indexOf(':');
        if (colon > 0) base = base.substring(0, colon);
        if (installed.contains(base)) return base;
        if (runningInfo != null && runningInfo.pkgList != null) {
            for (String pkg : runningInfo.pkgList) {
                if (pkg != null && (pkg.equals(base) || processName.startsWith(pkg))) {
                    return pkg;
                }
            }
            if (runningInfo.pkgList.length > 0) return runningInfo.pkgList[0];
        }
        if (uid >= 10000) {
            try {
                String[] pkgs = getPackageManager().getPackagesForUid((int) uid);
                if (pkgs != null && pkgs.length > 0) {
                    for (String pkg : pkgs) {
                        if (pkg != null && (pkg.equals(base) || processName.startsWith(pkg))) {
                            return pkg;
                        }
                    }
                    if (pkgs.length == 1) return pkgs[0];
                }
            } catch (Throwable ignored) {
            }
        }
        return null;
    }

    private long getUidForPackage(String pkg) {
        try {
            return getPackageManager().getApplicationInfo(pkg, 0).uid;
        } catch (Throwable t) {
            return 0;
        }
    }

    private long readUid(String path, int pid) {
        String status = readFile(path + "/status", 4096);
        if (status != null) {
            for (String line : status.split("\n")) {
                if (line.startsWith("Uid:")) {
                    String[] parts = line.trim().split("\\s+");
                    if (parts.length >= 2) {
                        long uid = parseLong(parts[1], -1);
                        if (uid >= 0) return uid;
                    }
                }
            }
        }
        try {
            StructStat st = Os.stat(path);
            return st.st_uid;
        } catch (Throwable ignored) {
            return -1;
        }
    }

    private static String stateLabel(String state) {
        if (state == null || state.isEmpty()) return "未知";
        switch (state.charAt(0)) {
            case 'R':
                return "运行";
            case 'S':
                return "休眠";
            case 'D':
                return "等待 I/O";
            case 'Z':
                return "僵尸";
            case 'T':
            case 't':
                return "已停止";
            case 'I':
                return "空闲";
            default:
                return state;
        }
    }

    // ---------------------------------------------------------------------
    // 包、图标与工具
    // ---------------------------------------------------------------------

    private Set<String> getInstalledPackages() {
        long now = System.currentTimeMillis();
        if (installedPackages != null && now - installedPackagesAt < APP_CACHE_MS) {
            return installedPackages;
        }
        Set<String> set = new HashSet<>();
        try {
            List<ApplicationInfo> apps = getPackageManager().getInstalledApplications(0);
            if (apps != null) {
                for (ApplicationInfo app : apps) set.add(app.packageName);
            }
        } catch (Throwable ignored) {
        }
        installedPackages = set;
        installedPackagesAt = now;
        return set;
    }

    private Set<String> getLaunchablePackages() {
        long now = System.currentTimeMillis();
        if (launchablePackages != null && now - launchablePackagesAt < APP_CACHE_MS) {
            return launchablePackages;
        }
        Set<String> set = new HashSet<>();
        try {
            Intent intent = new Intent(Intent.ACTION_MAIN);
            intent.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> list =
                    getPackageManager().queryIntentActivities(intent, 0);
            if (list != null) {
                for (ResolveInfo ri : list) {
                    if (ri.activityInfo != null && ri.activityInfo.packageName != null) {
                        set.add(ri.activityInfo.packageName);
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        launchablePackages = set;
        launchablePackagesAt = now;
        return set;
    }

    private List<BootReceiverInfo> queryBootReceivers() {
        List<BootReceiverInfo> result = new ArrayList<>();
        try {
            PackageManager pm = getPackageManager();
            Intent intent = new Intent(Intent.ACTION_BOOT_COMPLETED);
            List<ResolveInfo> receivers =
                    pm.queryBroadcastReceivers(intent, PackageManager.MATCH_DISABLED_COMPONENTS);
            if (receivers == null) return result;
            Set<String> seen = new HashSet<>();
            for (ResolveInfo ri : receivers) {
                ActivityInfo ai = ri.activityInfo;
                if (ai == null || ai.applicationInfo == null || ai.name == null) continue;
                String pkg = ai.packageName;
                if (pkg == null) continue;
                ComponentName component = new ComponentName(pkg, ai.name);
                String flat = component.flattenToString();
                if (!seen.add(flat)) continue;
                ApplicationInfo app = ai.applicationInfo;
                boolean enabled;
                int state = PackageManager.COMPONENT_ENABLED_STATE_DEFAULT;
                try {
                    state = pm.getComponentEnabledSetting(component);
                } catch (Throwable ignored) {
                }
                if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
                    enabled = true;
                } else if (state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED
                        || state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED_USER
                        || state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED_UNTIL_USED) {
                    enabled = false;
                } else {
                    enabled = ai.enabled && app.enabled;
                }
                BootReceiverInfo info = new BootReceiverInfo();
                info.pkg = pkg;
                info.component = flat;
                info.enabled = enabled;
                info.explicitlyDisabled =
                        state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED
                        || state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED_USER
                        || state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED_UNTIL_USED;
                info.system = (app.flags & ApplicationInfo.FLAG_SYSTEM) != 0;
                result.add(info);
            }
        } catch (Throwable ignored) {
        }
        return result;
    }

    private Set<String> getStartupRestrictedPackages() {
        Set<String> result = new HashSet<>();
        try {
            Set<String> stored = getSharedPreferences(STARTUP_PREFS, MODE_PRIVATE)
                    .getStringSet(STARTUP_RESTRICTED_KEY, null);
            if (stored != null) result.addAll(stored);
        } catch (Throwable ignored) {
        }
        return result;
    }

    private void saveStartupRestrictedPackages(Set<String> packages) {
        try {
            getSharedPreferences(STARTUP_PREFS, MODE_PRIVATE).edit()
                    .putStringSet(STARTUP_RESTRICTED_KEY,
                            new HashSet<>(packages))
                    .apply();
        } catch (Throwable ignored) {
        }
    }

    private String getLabel(String pkg) {
        if (pkg == null) return "";
        String cached = labelCache.get(pkg);
        if (cached != null) return cached;
        String label = pkg;
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo info = pm.getApplicationInfo(pkg, 0);
            CharSequence cs = pm.getApplicationLabel(info);
            if (cs != null && cs.length() > 0) label = cs.toString();
        } catch (Throwable ignored) {
        }
        labelCache.put(pkg, label);
        return label;
    }

    private static String readFile(String path, int maxBytes) {
        FileInputStream in = null;
        try {
            in = new FileInputStream(path);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[1024];
            int read;
            while ((read = in.read(buffer)) > 0) {
                out.write(buffer, 0, read);
                if (out.size() > maxBytes) break;
            }
            return new String(out.toByteArray(), "UTF-8");
        } catch (Throwable t) {
            return null;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (IOException ignored) {
                }
            }
        }
    }

    private static long parseLong(String text, long fallback) {
        try {
            return Long.parseLong(text.trim());
        } catch (Throwable t) {
            return fallback;
        }
    }

    private static int parseInt(String text, int fallback) {
        try {
            return Integer.parseInt(text.trim());
        } catch (Throwable t) {
            return fallback;
        }
    }

    private static double clamp(double value) {
        if (Double.isNaN(value) || Double.isInfinite(value)) return 0;
        return Math.max(0, Math.min(100, value));
    }

    private static double round1(double value) {
        if (Double.isNaN(value) || Double.isInfinite(value)) return 0;
        return Math.round(value * 10.0) / 10.0;
    }

    private static String errorJson(String message) {
        try {
            JSONObject o = new JSONObject();
            o.put("error", message);
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }
}
