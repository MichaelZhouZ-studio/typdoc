# Word 交互对标参考（TypDoc v0.0.4 起）

本文件是 TypDoc 各功能域的**对外行为对标索引**，服务于 0.2.0「Word 交互对标专项」。
原则：**只参考交互范式、术语与公开规范，不复制微软商标、图标、字体、截图或受限代码**；
视觉资源全部自绘 SVG 或使用开源许可图标（见 `NOTICE.md`）。

## 1. 核心对象模型与功能清单

| Word 参考来源 | 对应行为 / 概念 | TypDoc 实现位置 |
|---|---|---|
| [Word add-ins core concepts（Microsoft Learn）](https://learn.microsoft.com/zh-cn/Office/dev/add-ins/word/word-add-ins-core-concepts) | `Document` / `Range` / `Selection` / `Paragraph` / `Table` / `Font` 对象模型；Ribbon 控件与当前选区同步 | `src/editor/EditorKernel.ts`、`src/editor/selection.ts`、`src/components/Ribbon.tsx` |
| 同上 | 选区驱动的格式状态、样式与段落设置 | `src/editor/selection.ts`、`src/pages/SettingsPage.tsx` |
| [Word 键盘快捷方式（Microsoft Support）](https://support.microsoft.com/word/keyboard-shortcuts-in-word) | Ctrl+F 查找、Ctrl+H 替换、Ctrl+S 保存、Ctrl+N 新建、Ctrl+O 打开 | `src/pages/EditorPage.tsx`、`src/components/FindReplacePanel.tsx` |

## 2. 修订与审阅

| Word 参考来源 | 对应行为 | TypDoc 实现位置 |
|---|---|---|
| [Track changes in Word（Microsoft Support）](https://support.microsoft.com/word/track-changes-in-word) | 修订开启后正文仍可编辑；插入显示为作者色下划线、删除显示为删除线；逐条接受/拒绝；查看模式只读 | `src/editor/extensions.ts`（`TrackChanges` / `SuggestionMark`）、`src/editor/revisionDiff.ts`、`src/pages/EditorPage.tsx`、`src/components/EditorSidePanels.tsx` |
| Advanced Track Changes（Word 桌面版审阅范式） | 修订元数据（作者、时间、类型）、未决修订与正式内容分离 | `SidecarData.suggestions` → `.typz` 内 `state.json`；`serializeInline` 排除未决插入 |

## 3. OOXML WordprocessingML 结构（对标文档结构，不导入/导出 docx）

| 规范概念 | 含义 | TypDoc 对应 |
|---|---|---|
| `styles.xml` | 文档级默认字体/字号/段落样式 | `preamble` 中的 `#set text` / `#set page` / `#set par`，`src/editor/typstModel.ts` |
| `w:p` | 段落 | TipTap `paragraph` / `heading` → Typst 段落与 `= 标题` |
| `w:r` | 带格式的文本运行（run） | TipTap `text` + `marks`（`textStyle` / `bold` / `color` 等） |
| `w:tbl` / `w:tr` / `w:tc` | 表格 / 行 / 单元格 | TipTap `table` / `tableRow` / `tableCell` → Typst `#table(columns: N, ..)` |

## 4. 中文排版与字号映射

| 参考项目 | 对应行为 | TypDoc 实现位置 |
|---|---|---|
| [Typst-Writing-zh_cn](https://github.com/MichaelZhouZ-studio/Typst-Writing-zh_cn)（MIT） | 中文 Typst 文档排版参数：A4、2.5cm 页边距、首行缩进 2em、`lang: "zh"` | `src/services/defaults.ts`、`src/editor/typstModel.ts`、`src-tauri/src/commands/settings.rs` |
| [pointless-size](https://github.com/YDX-2147483647/typst-pointless-size)（MIT，vendored 0.1.3） | `zh(n)` / `zihao(n)` 中文字号映射（五号 `zh(5)` = 10.5pt） | `src-tauri/resources/pointless-size/`、`src-tauri/src/commands/typst_engine.rs`、`src/services/defaults.ts` |

## 5. 可参考的开源实现（只读思路，不复制受限代码）

| 项目 | 参考范围 | TypDoc 实现位置 |
|---|---|---|
| [ortic/typst-wysiwyg](https://github.com/ortic/typst-wysiwyg)（MIT） | 图形编辑 ↔ Typst 源码双向映射、增量渲染思路 | `src/editor/typstModel.ts`、`src/pages/EditorPage.tsx` |
| [Explosion-Scratch/typst-wysiwyg](https://github.com/Explosion-Scratch/typst-wysiwyg)（许可证未确认，仅读公开设计思路） | 预览与诊断展示、页面导航设计 | `src/components/EditorSidePanels.tsx` |
| [mwb0350/marklight](https://github.com/mwb0350/marklight)（Apache-2.0） | Tauri 2 + TipTap 分层、`assets/` 目录组织 | `src-tauri/src/commands/files.rs` |

## 6. v0.0.4 新增功能对标速查

| 功能 | 对标 Word 行为 / 入口 | 实现位置 |
|---|---|---|
| 默认 `.typz` + 暂存草稿 + 关闭询问 | 文件→新建（未命名 N）、文件→保存/另存为、未保存修改关闭时「保存 / 不保存 / 取消」 | `src-tauri/src/commands/files.rs`、`src/App.tsx`、`src/components/Dialogs.tsx` |
| 表格基础（不合并单元格） | 插入→表格；表格布局→增删行列 / 删除表格 | `src/editor/extensions.ts`、`src/editor/typstModel.ts`、`src/components/Ribbon.tsx` |
| 查找替换 | 开始→查找 / 替换（Ctrl+F / Ctrl+H），上一个/下一个/替换/全部替换/区分大小写 | `src/components/FindReplacePanel.tsx`、`src/editor/findHighlight.ts`、`src/pages/EditorPage.tsx` |
| 本地版本快照与恢复 | 文件→信息→版本历史（TypDoc 为本地明文快照 + 文本 diff + 还原） | `src-tauri/src/commands/snapshots.rs`、`src/components/EditorSidePanels.tsx`、`src/pages/SettingsPage.tsx` |
| 打印预览与系统打印 | 文件→打印（基于 Typst PDF 导出） | `src/components/PrintPreviewDialog.tsx`、`src-tauri/src/commands/typst_engine.rs` |
| 插件入口预留 | 加载项 / Ribbon 扩展点（仅接口与 manifest 空壳） | `src/plugins/PluginHost.ts`、`src/plugins/manifests.ts` |
