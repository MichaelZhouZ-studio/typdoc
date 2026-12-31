# TypDoc

**作者：Zhou Michael**

面向 Windows 办公用户的 Typst 图形化文字处理器：目标形态类似 Word，底层使用 Typst，
界面不向普通用户暴露源码。**当前版本：v0.1.1（紧急修复主界面三栏布局塌陷、Ribbon 竖排、字体校验与编译状态矛盾；窗口回退原生标题栏）**。

> **License: Source Available, not OSI Open Source.** 源码采用 `LICENSE` 所载
> Business Source License 1.1 + 保留署名条款（占位文本，正式发布前需填写参数并复核）。
> 参考来源与许可证见 `NOTICE.md`。本仓库不打包任何商业字体文件，仅引用系统字体名。

---

## 1. v0.1.1 紧急修复范围（当前）

只修回归与架构隐患，不新增功能；已打标签 `v0.1.0` 保持不变，新标签 `v0.1.1`。

- **主工作区三栏恢复**：编辑视图不再渲染空的 `<main class="main">`（v0.1.0 中它与 `.editor-mount` 平分宽度，导致编辑器被推到右半边且画布被挤没）；`editor-mount` 固定 `flex:1 1 0; width:0; height:100%` 占满剩余空间；导航列 / 画布列 / 右侧预览列均补 `min-width:0; min-height:0` 与独立滚动；右侧面板可关闭且不覆盖 Ribbon。
- **Ribbon 与标签行**：`.w-tab` / `.w-tab-row` 水平不换行、`white-space:nowrap`、`flex:0 0 auto`，标签行可横向滚动；Ribbon 分组 `flex:0 0 auto` 且整体横向滚动，不再逐字竖排。
- **样式去污染**：删除 `global.css` 中重复的 `.word-titlebar`、`.nav-panel*` 与旧 `.ribbon-*` 规则，移除宽泛选择器 `.app-body > .main`；开始页不再叠加双份内边距。
- **标题栏**：`decorations:false` 自定义标题栏在 capabilities 不足时拖拽/窗口按钮不可靠，本轮回退原生 `decorations:true`；应用内 Word 风格顶栏保留快速访问/搜索/账户/帮助，隐藏自定义窗口控制按钮；原生关闭仍由 Rust `CloseRequested` 拦截走「保存 / 不保存 / 取消」。补充 `core:window:allow-set-title` 权限。
- **字体规范化**：新增 `src/services/fonts.ts` 与 Rust `commands/fonts.rs` 同一套规则：系统字体枚举改为 Typst `FontBook` 真实字体族；加载/保存设置时校验 `defaultFont`，不存在的旧值（如 `Noto Serif CJK SC`）回退 `DengXian` 并写回；新建文档默认 `DengXian`，回退链 `DengXian -> SimSun -> Noto Serif CJK SC`（本机仅装 `Noto Serif SC` 时映射为后者）；preamble 中不存在的字体在传给 Typst 前清理，不再生成 `unknown font family`；字体下拉只列真实安装字体，选择不存在字体时提示并保持原字体。
- **编译状态**：Rust `CompileResult` 拆分 `errors` / `warnings`；只有无 error 才显示「✓ 成功」，有警告显示「✓ 成功（N 条警告）」并单独列出，有错误显示「✕ 失败」并保留上次成功预览。
- **回归与纪律**：`verify-core.mjs` 14/14（新增字体规范化、布局结构约束断言）；Rust 单测 9/9（新增未知首选字体清理测试）；移除未使用的 `winreg` 依赖；技术债记录见 [`docs/tech-debt.md`](docs/tech-debt.md)。

## 2. v0.1.0 范围（上一版，Word 界面复刻 + 往返修复）

界面参考 Word 截图与 Fluent 规范；所有参考项目与许可证见 [`NOTICE.md`](NOTICE.md)。

- **P0 图片往返修复**：`#image("assets/...")` 优先反解析为 TipTap `image` 节点并保留 `relPath`；
  新增原生 `read_image_asset`（带路径穿越防护），重开文档/还原快照时把 `src` 水合为 data URL；
  不可识别的 `#` 指令仍入 `verbatimBlock`。插入图片 → 保存 `.typz` → 重开后图片节点存在、预览可见、无 `#image` 源码块。
- **P0 表格往返修复**：`parseTypstTable` 改为配对括号扫描（支持多行与单行简单表），
  重建 `table → tableRow → tableCell/tableHeader`；含合并单元格、列宽数组、函数的复杂外部表格降级为
  `verbatimBlock` 原样保留，不报错、不丢内容。3×3 表格保存 `.typz` 重开可编辑、预览正常。
- **P1 开始页复刻**：左侧 72px 窄导航（开始/新建/打开；底部账户/选项，蓝色竖条选中态）；
  「⌄ 新建 + 更多模板 →」、空白文档卡片（其余模板位留空）、胶囊标签「最近/收藏夹/与我共享」、
  搜索框、名称/已修改日期列与 Word 行高；四主题适配。
- **P1 开始选项卡复刻**：标签行「文件 开始 插入 绘图 设计 布局 引用 邮件 审阅 视图 帮助」+
  右侧「批注 / 编辑模式 / 共享」；「剪贴板 / 字体 / 段落 / 样式 / 编辑 / 批注与模式」分组按 Word 顺序与
  双行控件排布；样式库正文、无间隔、标题 1、标题 2、标题、副标题可点选且光标位置高亮跟随；
  图标统一使用 Fluent UI System Icons（`@fluentui/react-icons`，MIT）。
- **P1 文件页面（Backstage）**：左侧「返回箭头 / 开始 / 新建 / 从模板新建 / 打开 / 共享 / 信息 /
  保存 / 另存为 / 导出 PDF / 导出图片 / 打印 / 导出 / 关闭 / 账户 / 选项」；右侧新建与最近列表与开始页共享数据源；
  「信息」视图显示位置/大小/页数/字数/修改时间，保护/检查/管理文档按 Word 分组占位；
  另存为、导出 PDF、导出图片（SVG）、打印、关闭均衔接既有生命周期。
- **P1 导航与状态栏**：导航面板按 Word 截图补齐「导航」标题、搜索框、标题/页面/结果标签与大纲空状态提示；
  状态栏改为字数/语言/专注/视图图标/缩放滑块/百分比。
- v0.1.0 的无系统装饰单标题栏（`decorations:false`）已在 v0.1.1 回退为原生 `decorations:true`，
  以保证窗口拖拽/最大化/关闭层级稳定；后续恢复自定义标题栏前需先补齐 Tauri window 权限并人工验证拖拽与关闭生命周期（见 `docs/tech-debt.md`）。

## 2.1 v0.0.4 范围

功能对标 Word 的官方参考来源与 TypDoc 实现位置见 [`docs/word-reference.md`](docs/word-reference.md)。

- **P0 默认 .typz + Word 式文件生命周期**：新建文档默认 `.typz`，先在应用缓存目录 `<app_cache_dir>/drafts/<uuid>/` 建暂存草稿，窗口标题「未命名 1 - TypDoc」「未命名 2 - TypDoc」，不直接落用户目录、不进最近文件；编辑期间自动保存到草稿；关闭窗口/文档时如未保存弹出「保存 / 不保存 / 取消」（Tauri 2 `onCloseRequested` 拦截）；异常退出后重启提示恢复草稿；保存对话框默认 `.typz` 并允许另存 `.typ`。
- **P1 表格基础**：插入 → 表格（指定行列、首行表头）、单元格编辑、增删行/列、删除表格；序列化为 Typst `#table(columns: N, ..)`，反解析自身生成表格，外部复杂表格按 `verbatimBlock` 保留；不做合并单元格、嵌套表格、复杂边框、表格内公式。
- **P1 查找替换**：Ctrl+F / Ctrl+H 或 Ribbon「开始 → 查找/替换」；上一个/下一个、替换当前、全部替换、区分大小写、匹配高亮；与导航「结果」共享查询；替换进入撤销栈。
- **P2 本地版本快照**：保存/自动保存时按文档路径哈希在应用数据目录生成明文件快照（`main.typ`/`typst.toml`/`state.json`/`assets/`），右侧「版本历史」查看时间线、文本行 diff、还原到某快照（还原前自动为当前内容存快照）；选项可开关、设上限（默认 20）、清理旧快照。
- **P3 打印预览与插件入口**：基于真实 Typst PDF 导出提供打印预览与系统打印入口；`src/plugins/PluginHost.ts` 定义 `manifest.json` 贡献点（Ribbon 按钮 / 命令 / 设置页 / 状态栏项）与受限 API（可读文档模型、读写 sidecar、调用命令，禁止直接改 `.typ`）；第一方「Git 集成」「AI 助手」仅空壳声明，作为 v0.1.x / 1.0 插件机制基础。

## 3. v0.0.3 范围

### P0 视觉与选项页修复
- 选项页重做为 Word「文件 → 选项」结构：左侧分类（常规 / 显示 / 保存 / 语言 / 高级 / 关于）、
  右侧分组设置、**底部「确定 / 取消 / 应用」**；表单行统一 `grid-template-columns: max-content minmax(0, 1fr)`，
  标签 `white-space: nowrap`，控件 `width: 100%; min-width: 0; box-sizing: border-box`，
  修复「改默认字体 → 标签竖排 / 输入框溢出 / 横向滚动条」崩坏。
- 全局 Word 365 视觉骨架：浅灰背景、细边框、紧凑行高、小圆角、Word 蓝强调色、Segoe UI / 微软雅黑；
  顶栏 + 左侧窄导航 + Word 开始页（空白文档模板卡片、最近文件列表/搜索/清空）。
- 四主题（浅色 / 深色 / 跟随系统 / 经典蓝）全页面适配，`matchMedia` 实时跟随，
  渲染前预应用主题缓存，重启不闪浅色。

### P1 编辑核心（v0.0.2）
- **真实 TipTap / ProseMirror 编辑器**替换源码占位，默认不显示 `.typ` 源码。
- Word 式 Ribbon：开始（字体/字号中文号数+pt、B/I/U/S、字体颜色、突出显示、对齐、列表、
  缩进、标题样式、清除格式、撤销/重做）、插入（图片/链接；表格留待 v0.0.4）、
  视图（导航面板/标尺/实时预览/缩放/全屏）、审阅（批注/模式）。
- **字号中文映射**：初号–八号 16 档 + 5–72pt 数值档；默认五号（10.5pt）。
  底层 `zh()` / `pt` 序列化；新建文档默认配置仍为
  `#import "@preview/pointless-size:0.1.3": zh, zihao`、`("DengXian", "SimSun", "Noto Serif CJK SC")`、
  `zh(5)`、A4 2.5cm、`lang: "zh", region: "CN"`、首行缩进 2em。
- **文档模型**：TipTap JSON 为编辑真源；`.typ` 为可互操作主文件；文档级 `#set` 由设置生成，
  不在画布显示；外部 `.typ` 基础反解析，无法建模内容存为 `verbatimBlock` 原样保留。
- **真实 Typst 编译器**（Rust `typst 0.13.1` + `typst-pdf` + `typst-svg` + `typst-kit`）：
  加载本机系统字体与 DengXian，生成 SVG 合并预览与 PDF；编辑防抖 450ms 自动刷新，
  编译失败保留上次成功预览并显示诊断；导出 PDF、保存/另存为 `.typ` / `.typz`。

### P2 导航、批注、审阅、图片与 `.typz`（v0.0.3）
- 左侧导航面板：标题（heading 大纲）、页面（页码列表）、结果（文档内搜索并定位）；可收起。
- 批注基础版：选中文字 → 添加批注 → 高亮 + 右侧批注栏，支持定位与删除；数据存 `.typz` sidecar `state.json`，不写入 `.typ` 正文。
- 编辑 / 审阅 / 查看三模式：查看只读；审阅模式可记录插入/删除建议，逐条接受/拒绝，
  接受后才进入正式文档并序列化到 `.typ`，未决建议存 sidecar；纯 `.typ` 提示另存 `.typz`。
- 插入图片：本地图片复制到 `assets/`，序列化 `#image("assets/...")` 并在编辑器与 Typst 预览显示；
  插入/移除链接序列化 `#link("...")`；**表格明确不做**。
- `.typz` 完整读写：标准 ZIP（根目录 `main.typ`、`typst.toml`、`assets/`，可选 sidecar `state.json`），
  解压 → 读写 → 重打包；Deflate 写入、Deflate/Zstd 读取、zip-slip 防护；往返不丢文件。

---

## 4. 环境与工具链（本机实测）

| 组件 | 版本 / 说明 |
|---|---|
| Node.js / npm | 22.23.4 / 10.9.9 |
| Rust（用户级 rustup） | stable 1.101.0 |
| MSVC / Windows SDK | Visual Studio Build Tools (v143) / 10.0.26100.0（已有，未重装） |
| WebView2 Runtime | 156.0.4314.58 |
| 包管理 | npm 使用 `https://registry.npmmirror.com`；cargo 复用现有缓存 |
| 环境变量 | `CARGO_TARGET_DIR=C:\typdoc-target` |

**离线宏包**：`@preview/pointless-size:0.1.3` 源码已 vendored 到
`src-tauri/resources/pointless-size/`，由 Rust `World` 直接解析，首次编译无需联网。

**图标**：`src-tauri/icons` 由 `npx tauri icon` 生成 BMP-based `icon.ico`（3.00 格式）。

---

## 5. 启动与构建

```bash
cd C:\typdoc
npm install --registry=https://registry.npmmirror.com

npm run dev          # 浏览器前端态（mockAdapter，仅 UI 调试）
npm run tauri dev    # Tauri 桌面开发模式（真实 invoke + Typst 编译器）

npm run build        # tsc --noEmit && vite build
cd src-tauri && cargo check && cargo build && cargo test
cd C:\typdoc && npm run tauri build
```

应用配置目录：`%APPDATA%\com.typdoc.app\`（`settings.json`、`recent_files.json`）；
暂存草稿位于 `<app_cache_dir>\drafts\<uuid>\`；本地版本快照位于 `<app_data_dir>\snapshots\<hash>\`；
另存为对话框默认打开系统「文档」目录且默认 `.typz`。

---

## 6. 构建与验收命令结果（v0.1.1）

| 命令 | 结果 |
|---|---|
| `npm run build` | PASS（tsc + vite build） |
| `node scripts/verify-core.mjs` | PASS，14/14（修订差分、序列化、preamble 联动、表格/图片往返、外部表格 verbatim、查找匹配、快照 diff、插件贡献点、字体规范化、布局结构约束） |
| `cd src-tauri && cargo check` | PASS，零错误零警告 |
| `cd src-tauri && cargo build` | PASS |
| `cd src-tauri && cargo test` | PASS，9/9（真实 Typst 离线中文编译、中文表格 SVG、图片+3×3 表格往返编译、未知首选字体清理、字体回退、`read_image_asset` 路径防护、.typz 往返、默认字体回归） |
| `npm run tauri build` | PASS，NSIS + MSI 双包 |

`tauri.conf.json`：`productName = "TypDoc"`、窗口标题 `TypDoc`、`version = "0.1.1"`、
`decorations = true`（原生标题栏，v0.1.1 回退）、`bundle.targets = ["nsis", "msi"]`。
输出路径由 `CARGO_TARGET_DIR=C:\typdoc-target` 决定：

| 产物 | 路径 |
|---|---|
| 免安装调试版 | `C:\typdoc-target\debug\typdoc.exe` |
| 免安装正式版 | `C:\typdoc-target\release\typdoc.exe` |
| **NSIS 安装包** | `C:\typdoc-target\release\bundle\nsis\TypDoc_0.1.1_x64-setup.exe` |
| **MSI 安装包** | `C:\typdoc-target\release\bundle\msi\TypDoc_0.1.1_x64_en-US.msi` |

---

## 7. 目录结构

```text
C:\typdoc\
├── LICENSE / README.md / NOTICE.md
├── index.html                      # 渲染前主题预应用（防闪烁）
├── src/
│   ├── App.tsx / main.tsx
│   ├── pages/                      # StartPage / BackstagePage / SettingsPage / EditorPage
│   ├── components/                 # WordTitleBar / WordStartNav / RecentFilesList / FluentIcons / Dialogs / Ribbon / EditorSidePanels
│   ├── editor/                     # EditorKernel / extensions / typstModel
│   ├── theme/  i18n/  styles/  services/
└── src-tauri/
    ├── tauri.conf.json  capabilities/  icons/
    ├── resources/pointless-size/   # vendored 0.1.3（离线编译）
    └── src/
        ├── lib.rs / main.rs / models.rs / state.rs
        └── commands/               # settings / fonts / files / drafts / snapshots / typst_engine
```

---

## 8. 已知限制与风险

- 表格不做合并单元格、嵌套表格、复杂边框、表格内公式；脚注、目录、交叉引用、多栏布局、
  模板商店、云同步、登录、多人协作均在范围外。
- 外部 `.typ` 为**基础反解析**：已识别标题、段落、列表、`*strong*`/`_em_`/`#link`/`#text` 等；
  其他 `#` 指令与公式以 `verbatimBlock` 原样保留，不作结构化编辑。
- 审阅模式为 Word 式可编辑修订：直接打字/删除即记录插入（作者色下划线）与删除（作者色删除线），
  在右侧「审阅」栏逐条接受/拒绝；查看模式只读。未决插入不写入纯 `.typ`，修订存 `.typz` sidecar。
- `.typz` 重新打包使用 Deflate；可读入 Zstandard 压缩条目（zip crate 不提供 zstd 写入）。
- 导航「页面」为页码列表，不含页面缩略图。
- 批注/建议/锚点仅在 `.typz` 完整支持；纯 `.typ` 保存会提示另存为 `.typz`。
- v0.1.0 已按用户提供的 6 张 Word 截图复刻开始页/开始选项卡/文件页面与 Fluent 图标；
  控件布局与顺序已对齐，像素级细节仍以人工点测为准。
- 开始选项卡的「绘图 / 设计 / 布局 / 引用 / 邮件 / 帮助」仅保留标签入口与占位；
  下标/上标、文本效果、字符边框、段落排序/底纹/边框为入口提示，尚未实现对应 Typst 序列化。
- 剪贴板大按钮受 WebView2 权限限制时，仍可用 Ctrl+C / Ctrl+X / Ctrl+V 完成编辑。

---

## 9. 人工验收步骤（建议顺序）

1. **安装**：运行 `TypDoc_0.1.1_x64-setup.exe`（或 MSI），启动后确认原生窗口标题 `TypDoc`、开始页无崩。
2. **测试 4 回归**：选项 → 常规 → 「新建文档默认中文字体」等线改宋体 → 点「确定」→
   检查标签不竖排、无横向滚动条 → 关闭重开 → 新建空白文档 → 确认生成源码含 `"SimSun"` 且页面不崩。
3. **主题与防闪烁**：切深色 / 经典蓝 / 跟随系统，改 Windows 深色模式验证实时响应；关闭重开确认不闪浅色。
4. **编辑与预览（选区同步回归）**：新建文档 → 输入中文与英文 → 选中一段文字，切换字号
   （五号 / 小五 / 12pt）与字体 → 确认状态栏显示对应样式、字体、字号，右侧「预览」同步变化；
   切「标题 1」→ 状态栏显示「标题 1」，光标移回正文 → 状态栏回到「正文」。
   故意输入非法 `#` 指令验证诊断与保留上次预览。
4b. **设置联动回归**：选项 → 常规把默认字体改为宋体 → 点「应用到当前文档」→
   当前画布字体与预览同步更新；再新建空白文档确认含 `"SimSun"`。
5. **导出 PDF**：点「导出 PDF」选路径 → 确认生成 PDF；勾选选项「导出 PDF 后自动打开」复测。
6. **导航三模式**：标题大纲点击定位；页面列表；结果搜索并跳转。
7. **批注与修订（可编辑修订回归）**：选中文字添加批注 → 定位/删除；切「审阅模式」直接打字 →
   出现作者色下划线 → 在右侧「审阅」栏点「接受」→ 成为正式正文；再选中文字按 Delete →
   出现删除线 → 点「拒绝」→ 文字恢复；另存 `.typz` 后确认 `state.json` 含修订记录，
   纯 `.typ` 不含批注/未决插入，且审阅模式提示另存 `.typz`。
8. **三模式**：查看模式只读验证，编辑模式恢复正常输入。
9. **图片与链接**：插入本地图片与链接 → 保存 `.typz` → 用压缩软件确认根目录含 `main.typ`、
   `typst.toml`、`assets/`、可选 `state.json`；重新打开确认不丢文件；确认预览显示图片。
10. **最近文件**：搜索过滤、清空记录、重启后设置项恢复。

### v0.0.4 新增回归

11. **默认 .typz 与暂存草稿**：新建文档 → 观察原生窗口标题「未命名 1 - TypDoc」且最近文件不新增 → 直接输入中文，等待自动保存 → 无崩溃；关闭窗口（Alt+F4）→ 弹出「保存 / 不保存 / 取消」→ 选「不保存」，确认 `<app_cache_dir>\drafts\` 中对应草稿被清理。
12. **草稿转正式文件**：新建 → 编辑 → 关闭 → 选「保存」→ 保存对话框默认文件名 `未命名 1.typz` 且默认过滤器 `.typz`（同时可选 `.typ`）→ 保存后最近文件出现该文档、重新打开内容完整；再试一次「另存 .typ」确认兼容格式可用。
13. **已保存文档关闭询问**：打开已保存文档 → 不修改直接关闭（不询问）；修改后关闭（询问，三按钮均有效）。
14. **异常退出恢复**：新建并编辑草稿后强制结束 `typdoc.exe` 进程 → 重新启动 → 弹出「发现未正常关闭的草稿」→ 点「恢复」确认内容回归。
15. **表格与查找替换**：插入 → 表格（3×3、首行表头）→ 输入中文表头与单元格 → 试「＋行 / －列 / 删除表格」，右侧预览确认中文 `#table(...)` 渲染；Ctrl+F 输入中文，验证高亮/上一个/下一个；Ctrl+H 替换当前与全部替换，确认 Ctrl+Z 可撤销；导航「结果」与查找查询一致。
16. **版本快照与打印预览**：保存两次文档 → 右侧「版本历史」查看时间线、点「查看 diff」、点「还原到此版本」确认还原前自动生成当前快照；选项 → 保存调整快照上限与清理；点「打印预览」确认页面预览与「系统打印（打开 PDF）」可用。

### v0.1.0 新增回归（重点）

17. **图片往返（P0）**：新建文档 → 「插入 → 插入图片」选本地 PNG → 保存 `.typz` → 关闭并重开该文件 → 确认画布显示图片、右侧预览可见、画布与 `main.typ` 中无 `#image` 源码块；再「文件 → 导出图片」确认生成 SVG。
18. **3×3 表格往返（P0）**：新建 → 「插入 → 表格」选 3×3 含表头 → 填入中文内容 → 保存 `.typz` → 关闭重开 → 确认表格可编辑、预览正常、无报错；用外部工具打开 `.typz` 放入含 `table.header`/`table.cell(colspan: 2)` 的复杂表格，重开确认原样保留不报错。
19. **开始页布局**：核对左侧 72px 窄导航（开始/新建/打开/账户/选项）、「⌄ 新建 + 更多模板 →」、空白文档卡片、胶囊标签、搜索框与文件行；切四主题确认适配。
20. **开始选项卡分组顺序**：核对「文件 开始 插入 绘图 设计 布局 引用 邮件 审阅 视图 帮助」（无第三方加载项），开始页分组为「剪贴板 / 字体 / 段落 / 样式 / 编辑 / 批注与模式」；点击样式库正文/标题 1/标题 2，移动光标确认高亮跟随；导航面板与状态栏缩放滑块可用。
21. **文件页面（Backstage）**：点「文件」→ 核对左侧栏顺序与返回箭头；点「信息」查看位置/大小/页数/字数/修改时间与保护/检查/管理占位；点「另存为 / 导出 PDF / 打印 / 关闭」确认入口衔接且返回箭头可回编辑界面。

### v0.1.1 紧急修复回归（重点，布局与字体）

22. **主工作区三栏**：新建空白文档 → 立即确认左侧导航、中间白色纸张画布、右侧预览三栏同时可见；画布可点击输入中文、可滚动；点击右侧栏关闭按钮后画布自动变宽且不覆盖 Ribbon；把窗口缩到最小宽度再最大化，布局不塌、不出现空白左半屏。
23. **Ribbon 标签**：核对「文件 开始 插入 绘图 设计 布局 引用 邮件 审阅 视图 帮助」水平单行显示，不换行、不竖排；窗口变窄时标签行可横向滚动，开始选项卡分组顺序不变。
24. **字体默认值与回退**：启动后新建文档 → Ribbon 字体下拉与状态栏应显示 `DengXian`，预览无 `unknown font family` 警告；若历史设置里有 `Noto Serif CJK SC`，重启后应自动回退 `DengXian`；选项页字体下拉只出现本机真实字体；尝试选择不存在的字体应有提示且不改当前字体。
25. **编译状态语义**：正常文档预览显示「✓ 成功」且无警告；故意输入非法 Typst 语法（如 `#let` 不完整）→ 显示「✕ 失败」并保留上次成功预览；仅有警告时显示「✓ 成功（N 条警告）」并单独列警告，不出现「成功 + 错误」矛盾。
26. **原生标题栏与关闭询问**：使用系统标题栏最小化/最大化/关闭均正常；编辑未保存草稿后点原生关闭按钮仍弹「保存 / 不保存 / 取消」，取消后窗口保留且内容不丢。
27. **文件生命周期复核**：新建标题「未命名 N - TypDoc」；默认 `.typz`；选项改默认字体 →「应用到当前文档」后当前画布与预览同步；选区分字号/样式与状态栏同步；审阅模式可打字并接受/拒绝；查看模式只读；图片与 3×3 表格保存 `.typz` 重开仍正常。
