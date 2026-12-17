<h1 align="center">任务管理器 for Android</h1>

<p align="center">
  仿 Windows 11 任务管理器界面的 Android 系统管理器<br>
  本地读取数据 · 不申请网络权限 · 可选 Shizuku 增强
</p>

<p align="center">
  <a href="https://github.com/ximitesccc/TaskManager/releases/latest">
    <img src="https://img.shields.io/badge/Download-APK-2ea44f?style=for-the-badge&amp;logo=android&amp;logoColor=white" alt="Download APK">
  </a>
  <a href="https://github.com/ximitesccc/TaskManager/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/ximitesccc/TaskManager/ci.yml?branch=main&amp;style=for-the-badge&amp;label=CI" alt="CI">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/ximitesccc/TaskManager?style=for-the-badge&amp;color=4c8eda" alt="License">
  </a>
  <img src="https://img.shields.io/badge/Android-10%2B-3DDC84?style=for-the-badge&amp;logo=android&amp;logoColor=white" alt="Android 10+">
  <a href="#vibe-coding">
    <img src="https://img.shields.io/badge/Vibe-Coding-8b5cf6?style=for-the-badge" alt="Vibe Coding">
  </a>
</p>

<p align="center">
  <a href="#功能">功能</a> ·
  <a href="#安装">安装</a> ·
  <a href="#截图">截图</a> ·
  <a href="#从源码构建">从源码构建</a> ·
  <a href="#开发与测试">开发与测试</a> ·
  <a href="#开源与许可">开源许可</a>
</p>

- **包名**：`com.dsh.taskmanager`
- **作者**：`deepseek`、`ximites`
- **开发方式**：Vibe Coding（AI 编程代理生成与修改，作者负责最终验证与发布）
- **版本**：`1.2.4`（versionCode 9，可直接覆盖安装旧版本）
- **最低版本**：Android 10（API 29）
- **目标版本**：Android 14（API 34）
- **安装包**：[TaskManager-1.2.4.apk](https://github.com/ximitesccc/TaskManager/releases/latest)
- **SHA-256**：`e4a2e97f2c289ff9d4d107d7b4b892ef2dd3210790f51bb012516d03e4dda24d`
- **许可证**：[Apache-2.0](LICENSE)

> [!NOTE]
> 应用没有声明 `INTERNET` 权限，没有账号、云同步或遥测。CPU、内存、存储、网络、电池和进程数据都只在本机读取。

## 安装

1. 从 [Releases](https://github.com/ximitesccc/TaskManager/releases/latest) 下载 `TaskManager-1.2.4.apk`，在手机上打开，按提示允许“安装未知应用”。它会覆盖安装到旧版本并保留数据。
2. 首次打开即可查看 CPU、内存、存储、网络、电池和进程。
3. 若要使用“应用历史记录”，请按 App 内的提示开启使用情况访问权限：
   系统设置 → 应用 → 特殊应用权限 → 使用情况访问 → 任务管理器。不同品牌路径可能略有差异。
4. 若要使用 Shizuku 增强，请先安装并启动 Shizuku（见下文），再在任务管理器的“进程”页点“用 Shizuku 解锁”，或从右上角设置进入“Shizuku 增强”。

APK 使用项目本地自签名证书（APK Signature Scheme v3），适合通过 GitHub Releases 侧载安装。发布签名密钥不会提交到仓库；覆盖安装、升级必须使用同一签名密钥。应用声明了读取应用列表、使用情况、结束后台进程、网络状态权限，以及 Shizuku 客户端权限；没有网络权限。

## 功能

- **进程**：应用 / 后台进程 / 系统进程分组，CPU 和内存热力单元格，搜索、表头排序、分组折叠。
- **性能**：CPU、内存、存储、网络、电池实时卡片；点开可看大图、各核心曲线、内存组成、容量和链路信息。
- **应用历史记录**：最近 24 小时各应用前台使用时长、启动次数、上次使用时间。
- **启动**：列出声明了开机启动接收器的应用；Shizuku 下可通过 AppOps 限制/恢复第三方应用的后台运行来阻止开机自启，支持逐项操作、确认后批量限制和恢复；系统应用不处理。
- **空间清理**：查看内部存储可用空间；Shizuku 下用 `pm trim-caches` 清理全部应用缓存，否则只清理任务管理器自己的缓存；可打开系统存储设置处理大文件。
- **详细信息**：可见进程的 PID、CPU、内存、状态和 UID。
- **进程详情**：查看 CPU 时间、线程、内存等；可二次确认后结束进程，或打开应用信息页。
- **Shizuku 增强**：以 shell/root 身份读取被 Android 屏蔽的完整进程列表、CPU 使用率、每进程 CPU 时间与内存；普通应用可强制停止。
- **游戏模式**：自动识别游戏、支持从应用列表手动添加；一键清理后台内存；开启“自动加速”后，从本页启动游戏前会先清理再启动；显示 CPU、内存、温控状态和清理通道。
- **设置与关于**：顶栏齿轮设置按钮，包含刷新速度、外观、记住上次页面、减少动画、Shizuku 增强、数据来源和关于；关于页显示作者 `deepseek`、`ximites` 和版本。
- **其他**：实时刷新 / 暂停、1 / 2 / 5 秒刷新速度、自动 / 深色 / 浅色外观、手机底部导航与平板侧边栏自适应。

## 截图

以下界面截图来自浏览器演示模式和模拟桥接的界面校验，不是真机截图；安装 APK 后读取真实系统数据。点击图片可查看原图。

<p align="center">
  <a href="docs/preview-processes.png"><img src="docs/preview-processes.png" width="320" alt="进程"><br><sub>进程</sub></a>
  <a href="docs/preview-performance.png"><img src="docs/preview-performance.png" width="320" alt="性能"><br><sub>性能</sub></a>
</p>

<p align="center">
  <a href="docs/preview-games.png"><img src="docs/preview-games.png" width="320" alt="游戏模式"><br><sub>游戏模式</sub></a>
  <a href="docs/preview-cleanup.png"><img src="docs/preview-cleanup.png" width="320" alt="空间清理"><br><sub>空间清理</sub></a>
</p>

<p align="center">
  <a href="docs/preview-startup-cleanup.png"><img src="docs/preview-startup-cleanup.png" width="320" alt="自启动清理"><br><sub>自启动清理</sub></a>
  <a href="docs/preview-settings.png"><img src="docs/preview-settings.png" width="320" alt="设置与关于"><br><sub>设置与关于</sub></a>
</p>

<p align="center">
  <a href="docs/preview-shizuku.png"><img src="docs/preview-shizuku.png" width="320" alt="Shizuku 模式"><br><sub>Shizuku 模式</sub></a>
  <a href="docs/preview-shizuku-auth.png"><img src="docs/preview-shizuku-auth.png" width="320" alt="Shizuku 授权"><br><sub>Shizuku 授权</sub></a>
</p>

<p align="center">
  <a href="docs/preview-performance-cpu.png"><img src="docs/preview-performance-cpu.png" width="320" alt="CPU 详情"><br><sub>CPU 详情</sub></a>
  <a href="docs/preview-games-add.png"><img src="docs/preview-games-add.png" width="320" alt="添加游戏"><br><sub>添加游戏</sub></a>
</p>

<p align="center">
  <a href="docs/preview-desktop.png"><img src="docs/preview-desktop.png" width="720" alt="平板 / 桌面宽度"><br><sub>平板 / 桌面宽度</sub></a>
</p>

<details>
<summary><strong>更新记录（1.0.0 – 1.2.4）</strong></summary>

## 1.2.4 自启动清理修复

- 1.2.3 使用 `pm disable-user` / `pm disable` 修改启动接收器组件，但非 root 的 Shizuku shell 没有权限修改其他应用的组件状态，Android 会拒绝并提示类似 `SecurityException: Shell cannot change component state`，所以会显示“Shizuku/系统限制”，即使 Shizuku 读取功能正常。
- 1.2.4 改为使用 Android 的 AppOps 后台限制：通过 Shizuku 执行
  `cmd appops set --user 0 <package> RUN_ANY_IN_BACKGROUND ignore`，
  再用 `cmd appops get` 读回确认；恢复时设为 `allow`。
- “启动”页现在显示“已限制/可自启”，按钮为“限制/恢复”；批量“限制自启动”会先确认。只维护由本应用限制的第三方应用，系统应用不受影响。
- 后台限制会阻止应用随开机启动，但也会影响通知、桌面部件、后台同步等；改动可随时恢复。它不等同于 MIUI/HyperOS 的厂商自启动开关。
- 如果清除本应用数据，本应用维护的限制记录会丢失；系统里的后台限制仍然存在，可以重新连接 Shizuku 后再次限制或恢复。

## 1.2.3 空间清理与自启动清理（自启动部分已被 1.2.4 修复）

### 空间清理

- 新增底部“清理”页，显示总容量、已用空间、可用空间和清理通道。
- 有 Shizuku 时，主按钮使用 `pm trim-caches` 清理所有应用的临时缓存，同时清理本应用缓存目录；没有 Shizuku 时只清理本应用缓存。
- “仅清理本应用缓存”可单独清理任务管理器自己的缓存和 WebView 临时文件。
- “系统存储设置”可进入系统页面继续清理大文件或查看单应用存储占用。
- 清理操作在后台线程执行，界面显示“清理中…”，并用 `StatFs` 比较前后可用空间；不会删除照片、文档、聊天记录、账号数据或应用本身。

### 自启动清理（已被 1.2.4 修复）

- 1.2.3 曾尝试用 `pm disable-user` / `pm disable` 停用第三方应用的 `BOOT_COMPLETED` 启动接收器；非 root 的 Shizuku shell 实际无法修改组件状态，因此会失败。1.2.4 已改为 AppOps 后台限制方案。

## 1.2.2 更多菜单并入设置

- 顶栏的三点“更多”按钮已移除，它的内容全部移入齿轮“设置”。
- 设置现在包含 Shizuku 增强、数据来源说明；打开设置时会刷新 Shizuku 状态。
- 顶栏现在只保留实时状态、暂停、刷新和设置，减少窄屏拥挤。

## 1.2.1 设置与关于

- 顶栏新增齿轮“设置”按钮；原先混在选项菜单里的刷新速度、外观移入设置。
- 基础设置：
  - 刷新速度（1 / 2 / 5 秒）
  - 外观（跟随系统 / 深色 / 浅色）
  - 记住上次页面：开启后重新打开会回到上次停留的页面
  - 减少动画：关闭页面切换和导航动效；系统“减少动态效果”开启时仍然生效
- 关于：显示应用图标、名称、版本、作者 `deepseek` 和 `ximites`，并注明应用只在本机读取数据、没有网络权限。
- 设置保存在本地，不联网。

## 1.2.0 游戏模式与性能

- 游戏页面自动识别 `appCategory=game` 的已安装游戏；没有分类的游戏可从“添加游戏”里手动加入。
- 一键加速优先使用 Shizuku 的 shell 通道执行 `am kill-all`，没有 Shizuku 时使用 Android 的 `killBackgroundProcesses`；只清理后台进程，不会强制停止聊天软件或系统应用。
- 加速任务在后台线程执行，界面通过轮询接收结果，并显示“加速中…”；Shizuku 命令最长等待 2 秒，失败或超时自动退回普通后台清理，不会卡住界面。
- “自动加速”只对**从游戏页面启动的游戏**生效：启动前清理后台，再拉起游戏。本版本没有常驻后台的前台服务，避免一直耗电；从桌面图标直接启动游戏不会触发自动清理。
- “温控”只读取 Android 的 `PowerManager` 热状态（正常/轻度/中度/严重等）并显示，不会写入温控阈值。

### 关于“改温控”

修改温控策略需要写入内核或厂商 thermal 参数，普通应用没有权限；Shizuku 的 shell 身份通常也写不了这些节点。即使有 root，不同机型的节点和策略差异很大，强行放宽温控还可能导致过热、降频更严重、电池损耗甚至热关机，所以这个应用不提供这种修改。能安全做的是：释放后台内存、降低本应用自身开销（1.1.1 已减少轮询和重绘）、展示系统温控状态，以及用 Shizuku 做后台清理。后面如果要加 CPU 调度/温控实验功能，应该作为默认关闭、需要 root 且明确提示风险的高级选项，而不是自动开启。

## 1.1.2 动效

- 切换进程 / 性能 / 应用历史等页面时，页面会轻微上移并淡入。
- 底部导航和侧边栏的当前项图标会弹入，侧边栏强调条会展开。
- 按下按钮有很轻的高亮反馈；刷新图标旋转、面板下拉和实时状态呼吸灯继续保留。
- 顶部 Logo 的脉冲线打开应用时会绘制一次。
- 弹出面板过渡更自然，系统“减少动态效果”开启时这些动画会自动关闭。

动画只用于页面切换和交互反馈，不会在 1 秒/2 秒的数据刷新时重复播放，避免再次拖慢列表。

## 1.1.1 修复（针对“变卡 / 授权后读不到”）

上一版有两个导致这两个现象的叠加问题：

1. 为了读取每个进程的 CPU 时间，上一版在 shell 里对每个 `/proc/PID/stat` 单独启动一次 `cat`。Android 上进程数量很多时会启动几百次进程，既拖慢手机，也很容易超过 4 秒的命令超时，结果就是读取失败并不断重试。
2. 进程页每 1 秒都会重新拉取完整进程表并重绘整张列表；数据量大时会持续占用主线程。

1.1.1 的改动：

- 改成一次性 `cat /proc/[0-9]*/stat`，只启动一个 `cat` 进程。
- 进程表改为约每 2 秒刷新一次；CPU 仍尽量每 1 秒更新。
- 进程列表只在数据真正变化时重绘，搜索、排序和分组展开仍即时响应。
- 读取失败会限制重试频率（4 秒退避），避免失败时反复空转；进程页和 Shizuku 面板会显示具体失败原因。
- 进程行使用 `content-visibility`，长列表滚动更省渲染开销。

如果升级后仍然读不到，请先看右上角设置 → “Shizuku 增强”里的状态和报错文字。

</details>

## Shizuku 增强（1.1.0 新增）

普通模式下，Android 15 等系统会屏蔽 `/proc/stat` 和其他应用进程，页面只能显示本应用进程，CPU 显示为“—”。开启 Shizuku 后：

- **进程**和**详细信息**显示 shell 权限可见的全部进程，包含 CPU%、内存、UID、CPU 时间和线程数。
- **性能**页恢复 CPU 总使用率和各核心曲线。
- 对普通应用（UID ≥ 10000），“结束任务”会通过 Shizuku 变成**强制停止**。
- 自身和系统核心应用（UID < 10000）不会被强制停止，避免误伤系统。

### 开启步骤

1. 安装 Shizuku 并启动服务；支持 root 或无线调试两种方式。Android 11 及以上推荐无线调试。
2. 如果手机是小米 / Redmi / POCO，按 Shizuku 官方说明还需要在开发者选项里打开“USB 调试（安全设置）”，否则 ADB 权限可能受限。参考 [Shizuku 用户手册](https://shizuku.rikka.app/guide/setup/)。
3. 回到任务管理器，进程页点“用 Shizuku 解锁”，或设置 → Shizuku 增强 → 授权 Shizuku。
4. 在 Shizuku 弹窗中允许后，状态会变为“Shizuku 已连接”；无需重启本应用。

说明：

- 无线调试启动方式在手机重启后需要重新启动 Shizuku 服务。
- 如果 Shizuku 已运行但页面仍显示“未运行”，通常是应用进程还没收到 Shizuku binder；重新打开 Shizuku 服务或重启一次任务管理器，再点“重新检测”。
- **HyperOS 2 / Android 15 + Shizuku 13.6.0 授权异常**：这个组合有一个已知的 Shizuku 行为——Shizuku 服务重启后，应用管理里看起来仍是“已授权”，但第三方应用实际拿不到授权，请求会超时。规避方法是在 Shizuku 的“应用管理”里关闭任务管理器的授权再重新打开，或者使用 Shizuku 13.5.4。参见 [Shizuku issue #2753](https://github.com/RikkaApps/Shizuku/issues/2753)。如果我们的面板显示“Shizuku 已运行，等待授权”而 Shizuku 里已经开了授权，大概就是这个问题。
- “应用历史记录”仍然需要系统的“使用情况访问权限”，Shizuku 不会自动替你授予。
- Shizuku 增强使用 Shizuku API 13.1.5 的 shell 进程通道（反射调用 `Shizuku.newProcess`）实现；该接口已被官方标记为过渡方案，如果未来 Shizuku 移除它，状态面板会提示命令通道异常，需要改用 UserService。
- 强制停止普通应用可能导致未保存的数据丢失，操作前会二次确认。
- 所有系统数据都只在设备本地读取，不会上传。
- 构建环境里没有运行中的 Shizuku，因此授权流程、界面和 Shizuku 数据分支是用模拟桥接验证的；真机上的 shell 命令通道还需要你安装后实测一次。如果状态面板报“数据读取异常”，请把 Shizuku 版本号和报错告诉我。

## Android 权限说明（重要）

Android 不允许普通第三方应用像 Windows 任务管理器那样读取和结束所有进程，因此：

- 未开启 Shizuku 时，“进程”只显示系统允许当前 App 访问的进程和当前应用，CPU 可能显示“—”。
- 未开启 Shizuku 时，“结束任务”通过 `killBackgroundProcesses` 请求结束后台进程；前台应用通常不会被真正结束。
- 开启 Shizuku 后，完整进程和 CPU 数据可用；但系统核心应用仍不会被强制停止，这是应用中的主动安全限制。
- 未开启 Shizuku 时，“启动”页只读取和展示开机启动接收器；开启后可限制第三方应用的后台运行来阻止开机自启，系统应用不处理。
- 暂未提供 Windows 任务管理器的“用户”“服务”页，也不展示磁盘读写速率和每应用网络流量；对应位置改为存储容量、网络速率等 Android 可见指标。

## 数据来源

普通模式：

- `/proc/stat`、`/proc/[pid]/stat`、`/proc/[pid]/status`、`/proc/[pid]/cmdline`、`/proc/meminfo`
- `ActivityManager.MemoryInfo`、`StatFs`、`BatteryManager`
- `ConnectivityManager`、`TrafficStats`
- `UsageStatsManager`（使用情况访问权限）
- `PackageManager`（应用标签、图标、开机接收器）

Shizuku 模式（shell/root）：

- `cat /proc/stat`
- `ps -A -w -o PID,PPID,UID,RSS,NAME`
- `/proc/[pid]/stat`
- `am force-stop <package>`（仅普通应用）
- `pm trim-caches <size>`（清理应用缓存）
- `cmd appops set --user 0 <package> RUN_ANY_IN_BACKGROUND ignore|allow`（仅第三方应用）
- `cmd appops get --user 0 <package> RUN_ANY_IN_BACKGROUND`（写入后读回确认）

## 从源码构建

需要 JDK 17、Android SDK Platform 34 和 Build-Tools 34.0.0；项目不使用 Gradle。`libs/` 目录已包含 Shizuku API / Provider / AIDL / Shared 13.1.5 和 AndroidX Annotation 1.3.0。当前构建脚本面向 Linux。

```bash
git clone https://github.com/ximitesccc/TaskManager.git
cd TaskManager
export ANDROID_SDK_ROOT=/opt/android-sdk   # 按实际路径修改
node --check assets/app.js                 # 可选：检查前端脚本语法
bash build.sh
```

脚本会依次执行 `javac`、`d8`、`aapt2`、`zipalign`、`apksigner`，输出到 `build/TaskManager-1.2.4.apk`。默认使用项目根目录的 `keystore.jks`；如果文件不存在，会自动生成一把仅供本地构建的密钥。

Build-Tools 34.0.0 自带的 `aapt2` 和 `zipalign` 是 x86_64 Linux 二进制。在 x86_64 Linux 主机构建时脚本直接调用它们；在 arm64 Linux 主机上构建时，需要安装 `qemu-user-static` 和 x86_64 的 glibc 运行库，脚本会自动改用 `qemu-x86_64-static`。`d8` 和 `apksigner` 是 Java 程序，可直接在 arm64 JDK 上运行。

### 签名与发布

默认生成的密钥只适合本地测试。发布 APK 请使用固定并备份好的私有密钥，通过环境变量传给脚本：

```bash
export TASKMANAGER_KEYSTORE="$HOME/keys/taskmanager-release.jks"
export TASKMANAGER_KEY_ALIAS="taskmanager"
export TASKMANAGER_KS_PASS="<keystore 密码>"
export TASKMANAGER_KEY_PASS="<key 密码>"
bash build.sh
```

- 显式设置 `TASKMANAGER_KEYSTORE` 时，如果密钥文件不存在，脚本会直接报错，不会生成新密钥。
- 发布密钥不要提交到仓库；`.gitignore` 已排除 `keystore.jks`、`*.jks`、`*.keystore` 和 `build/`。
- 自己用临时密钥构建的 APK 与官方发布版签名不同，不能覆盖安装；保留发布密钥才能让用户持续升级。丢失发布密钥后，用户只能卸载重装。
- 如果 key 密码与 keystore 密码相同，可以省略 `TASKMANAGER_KEY_PASS`。

### 项目结构

```
TaskManager/
├── .github/workflows/ci.yml      # 构建和界面校验
├── AndroidManifest.xml
├── LICENSE
├── NOTICE
├── README.md
├── build.sh
├── java/com/dsh/taskmanager/MainActivity.java
├── assets/{index.html,styles.css,app.js}
├── libs/                         # Shizuku API 13.1.5 等依赖
├── res/...
├── tests/ui/                     # Playwright 界面校验
├── docs/...
└── .gitignore
```

## 开发与测试

界面由 WebView 直接加载 `assets/`，没有前端打包步骤。仓库自带一组基于 Playwright 的界面校验，使用真实的 `assets/index.html` 和模拟的 `window.AndroidSystem` 桥接，覆盖页面渲染、Shizuku 分支、清理/启动项流程、320px 窄屏和桌面宽度。

```bash
cd tests/ui
npm ci
npm run browsers
npm test
```

截图会输出到 `build/ui-test/`（已被 Git 忽略）；脚本发现 JavaScript 控制台错误时会失败。详细说明和脚本列表见 [tests/ui/README.md](tests/ui/README.md)。

CI 定义在 [.github/workflows/ci.yml](.github/workflows/ci.yml)：一项构建 APK，另一项在 Chromium 中运行上述界面校验。真实设备上的 Shizuku / AppOps 行为仍需在手机上验证。

## Vibe Coding

本项目是 Vibe Coding 产物：由作者描述需求和取舍，AI 编程代理生成和修改代码，作者负责最终验证与发布。

AI 生成的代码可能存在遗漏或错误，自动化构建和界面校验也不能替代真机验证。使用前请阅读源码，并自行评估 Shizuku、AppOps、结束进程等系统操作对设备和其他应用的影响。

## 开源与许可

- 应用源代码、构建脚本、界面校验脚本、文档与预览图全部在本仓库中，以 [Apache License 2.0](LICENSE) 发布。
- 内置的 Shizuku 13.1.5 和 AndroidX Annotation 1.3.0 同样采用 Apache-2.0；第三方归属声明见 [NOTICE](NOTICE)。
- 发布签名密钥不提交到仓库，也不在公开源码中；默认构建只会生成仅供本地测试的临时密钥。签名与升级注意事项见上文“签名与发布”。
- 应用当前没有 `INTERNET` 权限，系统指标只在本机读取。欢迎 Star、提交 Issue 或 Pull Request。
