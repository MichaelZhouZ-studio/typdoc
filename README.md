# TypDoc

**作者：Zhou Michael**

面向 Windows 办公用户的 Typst 图形化文字处理器：目标形态类似 Word，底层使用 Typst，
界面不向普通用户暴露源码。**当前版本：v0.0.3（真实图形编辑 + Typst 编译预览 + 导航/批注/审阅/图片）**。

> **License: Source Available, not OSI Open Source.** 源码采用 `LICENSE` 所载
> Business Source License 1.1 + 保留署名条款（占位文本，正式发布前需填写参数并复核）。
> 参考来源与许可证见 `NOTICE.md`。本仓库不打包任何商业字体文件，仅引用系统字体名。

---

## 1. v0.0.3 范围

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

## 2. 环境与工具链（本机实测）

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

## 3. 启动与构建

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
新建文档默认位于系统「文档」目录。

---

## 4. 构建与验收命令结果（v0.0.3）

| 命令 | 结果 |
|---|---|
| `npm run build` | PASS（tsc + vite build，97 modules） |
| `cd src-tauri && cargo check` | PASS，零错误零警告 |
| `cd src-tauri && cargo build` | PASS |
| `cd src-tauri && cargo test` | PASS，3/3（真实 Typst 离线中文编译、.typz 往返、默认字体回归） |
| `npm run tauri build` | PASS，NSIS + MSI 双包 |

`tauri.conf.json`：`productName = "TypDoc"`、窗口标题 `TypDoc`、`version = "0.0.3"`、
`bundle.targets = ["nsis", "msi"]`。输出路径由 `CARGO_TARGET_DIR=C:\typdoc-target` 决定：

| 产物 | 路径 |
|---|---|
| 免安装调试版 | `C:\typdoc-target\debug\typdoc.exe` |
| 免安装正式版 | `C:\typdoc-target\release\typdoc.exe` |
| **NSIS 安装包** | `C:\typdoc-target\release\bundle\nsis\TypDoc_0.0.3_x64-setup.exe`（10.07 MiB） |
| **MSI 安装包** | `C:\typdoc-target\release\bundle\msi\TypDoc_0.0.3_x64_en-US.msi`（14.23 MiB） |

---

## 5. 目录结构

```text
C:\typdoc\
├── LICENSE / README.md / NOTICE.md
├── index.html                      # 渲染前主题预应用（防闪烁）
├── src/
│   ├── App.tsx / main.tsx
│   ├── pages/                      # StartPage / SettingsPage / EditorPage
│   ├── components/                 # Sidebar / Dialogs / Ribbon / EditorSidePanels
│   ├── editor/                     # EditorKernel / extensions / typstModel
│   ├── theme/  i18n/  styles/  services/
└── src-tauri/
    ├── tauri.conf.json  capabilities/  icons/
    ├── resources/pointless-size/   # vendored 0.1.3（离线编译）
    └── src/
        ├── lib.rs / main.rs / models.rs / state.rs
        └── commands/               # settings / fonts / files / typst_engine
```

---

## 6. 已知限制与风险

- 表格、脚注、目录、交叉引用、多栏布局、模板商店、云同步、登录、多人协作均在范围外（表格留待 v0.0.4）。
- 外部 `.typ` 为**基础反解析**：已识别标题、段落、列表、`*strong*`/`_em_`/`#link`/`#text` 等；
  其他 `#` 指令与公式以 `verbatimBlock` 原样保留，不作结构化编辑。
- 审阅模式为 Word 式可编辑修订：直接打字/删除即记录插入（作者色下划线）与删除（作者色删除线），
  在右侧「审阅」栏逐条接受/拒绝；查看模式只读。未决插入不写入纯 `.typ`，修订存 `.typz` sidecar。
- `.typz` 重新打包使用 Deflate；可读入 Zstandard 压缩条目（zip crate 不提供 zstd 写入）。
- 导航「页面」为页码列表，不含页面缩略图。
- 批注/建议/锚点仅在 `.typz` 完整支持；纯 `.typ` 保存会提示另存为 `.typz`。
- 未做逐像素截图循环微调；Word 视觉结构、密度和控件风格已就位，细节留待人工验收后调整。

---

## 7. 明天人工验收步骤（建议顺序）

1. **安装**：运行 `TypDoc_0.0.3_x64-setup.exe`（或 MSI），启动后确认标题 `TypDoc`、开始页无崩。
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
