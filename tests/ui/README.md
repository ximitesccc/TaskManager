# 界面校验脚本

这里通过 Playwright 加载真实的前端文件 `assets/index.html`，并注入
`window.AndroidSystem` 来模拟 WebView 桥接。脚本覆盖页面渲染、模拟原生
与 Shizuku 分支、清理/启动项流程、窄屏和桌面布局，同时把截图输出到
`build/ui-test/`。

这些脚本不连接真机，也不会执行真实的 Shizuku、AppOps 或缓存清理命令。
真实设备上的权限和 Shizuku 行为仍需安装 APK 后验证。

## 准备

需要 Node.js 18 或更高版本。

```bash
cd tests/ui
npm ci
npm run browsers
```

Linux 上如果缺少 Chromium 运行库，可以使用
`npx playwright install --with-deps chromium`。

## 运行

```bash
npm test
```

也可以单独运行某一组：

```bash
npm run check:pages
npm run check:native
npm run check:shizuku
npm run check:games
npm run check:cleanup
npm run check:startup
npm run check:settings
npm run check:responsive
```

截图生成到仓库根目录的 `build/ui-test/`，该目录已被 Git 忽略。脚本在捕获到
`console.error` 或 `pageerror` 时以非零状态退出；`npm test` 会在任一脚本失败
时返回非零状态。

## 脚本

| 脚本 | 覆盖内容 |
| --- | --- |
| `pages.js` | 页面、性能、CPU 详情、设置及深色主题截图 |
| `native-mock.js` | 模拟 Android 桥：进程、历史、启动项、结束进程确认 |
| `shizuku-mock.js` | Shizuku 状态、进程与详情、清理流程 |
| `game-demo.js` / `game-native.js` | 游戏模式演示与模拟桥清理流程 |
| `game-320.js` | 320px 宽度下的游戏页布局 |
| `cleanup.js` | 空间清理流程 |
| `startup-native.js` | 启动项 AppOps 限制与恢复流程 |
| `settings.js` | 设置与关于 |
| `topbar-320.js` | 320px 宽度下的顶栏布局 |
| `desktop.js` | 桌面/平板宽度与侧边导航 |
| `shot.js` / `anim.js` / `anim2.js` | 截图及动画辅助诊断 |

## 说明

- 脚本用于界面回归和截图生成，不是完整的单元测试；`run-checks.js` 会顺序运行
  全部脚本，收集结果并返回汇总状态。
- 截图文件名保持原有的 `ui-*.png` 命名，便于对照历史记录。
- 测试只加载本仓库内的本地文件，不需要网络；安装 Playwright 浏览器时需要
  网络。
