# Word 能力对照台账（v0.1.11）

> 用途：后续每轮提示词引用本文件与 `docs/roadmap.md`，不再重复贴长链接。
> 参考来源只读思路/字段/行为，不复制微软或其他项目的代码与资源；参考项目登记见 `NOTICE.md`。

## 0. 参考来源清单

| 代号 | 来源 | 用途 |
|---|---|---|
| MS-Word-Help | Microsoft Support — Word 帮助与学习（字体、段落、样式、页面设置、审阅、表格等主题） | 功能命名与用户心智对齐 |
| Word-JS-API | Office JavaScript API：`Word.Document` / `Word.Range` / `Word.Paragraph` / `Word.PageSetup` / `Word.Style` / `Word.Table` / `Word.Comment` / `Word.TrackedChange` | 功能字段与对象模型划分（仅概念参照） |
| MS-Shortcuts | Microsoft Support — Keyboard shortcuts in Word | 快捷键映射（Ctrl+B/I/U、Ctrl+1/2/3、Ctrl+Shift+E 等） |
| Normal.dotm | Word 默认模板与样式说明（Normal 样式、标题 1–3、正文/无间隔/副标题、引用/列出段落等） | 默认样式库命名与分组 |
| ISO 29500 | ISO/IEC 29500 Office Open XML（WordprocessingML） | `.docx` 互操作评估（`docs/docx-interop-assessment.md`） |
| python-docx | python-docx 官方文档（Document / Paragraph / Run / Table / Section 概念） | `.docx` 概念与字段对照 |
| Typst-Docs | Typst 官方文档（`#set page`, `#set text`, `#set par`, `#outline`, `#figure`, `#table`, `#footnote` 等） | 导出态映射边界 |

## 1. 能力域对照

| 能力域 | Word 对应 | 参考来源 | TypDoc 实现位置 | 当前状态（v0.1.12） |
|---|---|---|---|---|
| 字体/字号/颜色/高亮 | 字体下拉、字号（中文字号/磅值）、加粗/斜体/下划线/删除线、文本效果、突出显示颜色、字体颜色、清除格式 | MS-Word-Help、MS-Shortcuts、Normal.dotm | Ribbon `home`（`src/components/Ribbon.tsx`）；mark 序列化 `src/editor/typstModel.ts` `serializeInline`；selection 状态 `src/editor/selection.ts`；样式定义 `src/editor/styles.ts` | 基础可用：DengXian 字体链/五号、加粗/斜体/下划线/删除线/高亮/颜色/字号/字体族/链接样式、清除格式；文本效果/字符边框/上下标禁用（尚未实现） |
| 段落对齐/缩进/列表 | 左/中/右/两端对齐、行距、段前段后、首行缩进、项目符号/编号/多级列表、引用、底纹/边框 | MS-Word-Help、Word-JS-API（`Paragraph`） | Ribbon `home` 段落分组；`src/editor/extensions.ts`；`typstModel.ts` 段落/列表/引用序列化与 `applyLayoutToPreamble`（`#set par(first-line-indent/spacing/justify)`） | 对齐/首行缩进/段距/2 层列表/引用可用；嵌套列表 3 层往返已加固（v0.1.8）；行距滑块/多级列表/底纹/段落边框/排序/编辑标记禁用 |
| 多级标题/样式库 | 标题 1–3、正文、无间隔、副标题、样式库展开菜单（强调/引用/参考/书籍标题/列表段落）、创建/应用/清除样式 | Normal.dotm、MS-Word-Help、Word-JS-API（`Style`） | Ribbon `home` 样式组；`src/editor/styles.ts`（内置样式目录、`applyStyleToEditor`、`StylePack` 预留）；自定义样式写 `#let typdoc-styles` | 主行 6 样式 + 展开菜单 + 创建/应用/清除可用；自定义样式仅字符级（缺段落级）；样式包 `.typstyle` 规划中（本轮不实现） |
| 页面设置（边距/纸张/方向） | 页边距（上下左右/装订线/多页）、纸张大小（A4/A5/B5/Letter/Legal/自定义）、方向（纵向/横向）、栏数、文档网格、行号、页面边框 | MS-Word-Help、Word-JS-API（`PageSetup`：`topMargin/bottomMargin/leftMargin/rightMargin/pageWidth/pageHeight/orientation/gutter`） | 布局页签 + 四页签对话框 `src/components/WordFeatureDialogs.tsx`（`PageSetupDialog`）；`typstModel.ts` `applyPageSetupToPreamble`/`parsePageSetupFromPreamble`/`PAPER_SIZES`；Rust `settings.rs` 纸张映射 | 四页签 + 实时预览 + 设为默认值可用；纸张/方向/四边边距/栏数/装订线折算生效；网格/垂直对齐/行号/边框/纸张来源仅保存偏好并明示 |
| 批注/审阅/修订 | 新建批注、批注窗格、修订开关、接受/拒绝（逐条/全部）、修订显示、审阅窗格 | MS-Word-Help、Word-JS-API（`Comment`、`TrackedChange`） | `src/editor/extensions.ts`（`typdocComment`/`typdocSuggestion` 标记与修订插件）；`src/editor/reviewSync.ts`（`mergeSuggestions`）；`src/editor/sidecarMarks.ts`（24 字符锚点）；右栏 `EditorSidePanels.tsx` 审阅/批注卡片 | 可用：修订教程（插入下划线/删除删除线/格式修订记录）、右栏实时、逐条/全部接受拒绝、批注增删定位、`.typz` sidecar 往返；纯 `.typ` 提示另存 |
| 查找替换/导航 | 查找、替换、转到、导航窗格（标题/页面缩略图/结果） | MS-Word-Help、MS-Shortcuts（Ctrl+F/H） | `src/editor/findHighlight.ts`；`EditorPage.tsx` 查找替换条；`EditorSidePanels.tsx` `NavigationPanel`；`scripts/verify-dom.mjs` | 可用：查找/替换/大小写选项/高亮、标题大纲、页面真实 SVG 缩略图与跳页、搜索结果列表；仅当前文档，无跨文档搜索 |
| 打印/页眉页脚/脚注 | 打印预览、页眉/页脚预设、首页不同/奇偶页不同、页码、脚注/尾注、目录、参考文献 | MS-Word-Help、Word-JS-API（`Section.header/footer`、`Range.footnotes`） | `PrintPreviewDialog`；插入页签页眉页脚下拉（`WordFeatureDialogs.tsx`、`typstModel.ts` `buildHeaderFooterTypst`/`applyHeaderFooterToPreamble`）；脚注节点 `#footnote[...]`；`#outline()`；`bibliographyBlock` | 可用：打印预览、4 个页眉页脚预设 + 编辑/删除 + 首页/奇偶、脚注基础、自动目录（自动1/2/自定义/删除）、参考文献手动条目；尾注/域/更多预设未做（已禁用） |
| 表格 | 插入表格（网格选择器/行列）、表头行、单元格合并（无弹窗）/拆分（列数/行数/拆分前合并）、嵌套表格、列宽/行高、单元格对齐（垂直/文字方向）、表格属性（表格/行/列/单元格/替代文字 五页签）、插入行列/删除单元格（右移/下移/整行/整列）、拆分表格、分布行列、自动调整、重复标题行、查看网格线、表格内右键菜单 | MS-Word-Help、Word-JS-API（`Table`、`Row`、`Cell`：`verticalAlign`、`PreferredWidth`、`HeadingFormat`、`AltTitle/AltDescription`）、ortic/typst-wysiwyg（`serialize.ts` 结构参考）、FidusWriter Typst 导出过滤器（`table.header()`/colspan 结构参考） | `src/editor/tableModel.ts`（纯模型变换：合并/拆分/删格/拆表/分布）；`src/editor/tableOps.ts`（编辑器命令层）；`src/editor/typstModel.ts`（完整形式序列化/反解析：`table.header`/`table.cell(colspan,rowspan,width,align)`/`#align`/`#pad`/columns/rows）；`src/editor/extensions.ts`（字段真源 attrs + `TypDocTableView`）；`src/components/TableDialogs.tsx`（属性 5 页签/拆分/删除/插入对话框/网格选择器）；`src/components/TableContextMenu.tsx`；Ribbon `table-design`/`table-layout` 上下文选项卡 | **v0.1.9 大幅转正**：合并/拆分/嵌套 2 层/列宽行高/垂直对齐/表头重复/表格属性 5 页签/插入下拉/上下文选项卡/右键菜单/17 组幂等夹具可用；替代文字/跨页断行/文字环绕/文字方向仅随 `.typz` 保存（Typst 无对应，tech-debt #42b）；表设计（样式画廊/边框底纹/绘制表格/排序/转文本/公式 fx）禁用留 W3-2 |
| 公式 | 公式编辑器（行内/独立公式）、公式编号、交叉引用 | MS-Word-Help、Typst-Docs（`$...$`） | 插入页签公式对话框（`InsertDialogs.tsx` `PromptDialog`）；`typstModel.ts` `typstMath` 序列化；编译时把 `New Computer Modern Math` 追加进字体链；`verify-core` 幂等样本 `08-math-inline-block` | 基础可用：行内/独立公式输入与 Typst 真实编译；非所见即所得编辑、无 MathLive、无公式编号自动引用（规划中） |
| 模板 | 新建空白/模板库、个人模板、模板预览 | MS-Word-Help、Normal.dotm | 新建空白文档默认模板 `defaults.ts` `buildDefaultTypstSource` / Rust `default_typst_source`；新建样式写入 `#let typdoc-styles`；`docs/docx-interop-assessment.md` | 可用：新建空白模板（标题+正文占位、纸张/字体/字号设置）、自定义样式随文档保存；模板库/更多模板禁用（规划中） |
| 文档互操作（长期） | 打开/另存 `.docx`、兼容模式提示 | ISO 29500、python-docx、Typst-Docs | `src-tauri/src/commands/docx.rs`（OOXML 导入/导出/转换报告，全 Rust 自研）；`src/components/DocxReportDialog.tsx`；入口：文件页「打开 Word 文档(.docx)」「导出 → Word 文档(.docx)」；设计文档 `docs/docx-interop-assessment.md` | **v0.1.11 最小闭环已交付**：导入 OOXML 子集（标题/段落/粗斜下划删除/颜色字号/列表嵌套/引用/代码块/表格含合并与表头/图片题注/脚注/分页/链接）→ 模型 → 既有幂等链；导出最小 OOXML 包（中文往返/表头/合并格/图片/脚注）；转换报告 JSON+Markdown；zip 炸弹/路径穿越防护；**不支持或降级项**（批注/修订/域/宏/SmartArt/图表/文本框/EMF·WMF/公式 OMML）进报告（tech-debt #55/#56）；**v0.1.12 入口接通**：打开对话框含 docx filter（pick_document_path）、保存对话框 filter 为 Word 文档 (*.docx)、转换报告对话框上提 App 层（Backstage 触发可见） |
| 应用内更新入口 | 「账户 → Office 更新」等应用级更新入口（不依赖打开文档） | MS-Word-Help、tauri-plugin-updater 文档 | `src/App.tsx`（App 层 UpdateDialog/静默检查/锁源）、`src/pages/SettingsPage.tsx`（选项「更新」分类）、`src/components/Ribbon.tsx`（帮助页签快捷入口）、`src/services/updaterSources.ts`（编排器） | **v0.1.12 应用级迁移完成**：选项「更新」分类（版本号/检查更新/自动检查开关/锁定源展示）未打开文档可用；帮助页签入口保留共用同一弹窗；编排器/内核/源序列零改动（tech-debt #58） |

## 2. 度量与验证数据来源

- 真实排版/A4 几何、逐页 SVG、基线度量：Rust `compile_pages`（`src-tauri/src/commands/typst_engine.rs`）。
- 测量驱动布局的变量与回退：`src/editor/pageGeometry.ts` + `src/pages/EditorPage.tsx` + `src/styles/global.css`；实测偏差见 `docs/verify-guide.md` §4.3 与 `docs/tech-debt.md` #41–#45。
- 校验命令：`npm run verify:all`（分阶段见 `docs/verify-guide.md`）。

---

## 附录：早期 Word 交互对标参考（v0.0.4 索引，保留）

本文件是 TypDoc 各功能域的**对外行为对标索引**，服务于 0.2.0「Word 交互对标专项」。
原则：**只参考交互范式、术语与公开规范，不复制微软商标、图标、字体、截图或受限代码**；
视觉资源全部自绘 SVG 或使用开源许可图标（见 `NOTICE.md`）。

### 1. 核心对象模型与功能清单

| Word 参考来源 | 对应行为 / 概念 | TypDoc 实现位置 |
|---|---|---|
| [Word add-ins core concepts（Microsoft Learn）](https://learn.microsoft.com/zh-cn/Office/dev/add-ins/word/word-add-ins-core-concepts) | `Document` / `Range` / `Selection` / `Paragraph` / `Table` / `Font` 对象模型；Ribbon 控件与当前选区同步 | `src/editor/EditorKernel.ts`、`src/editor/selection.ts`、`src/components/Ribbon.tsx` |
| 同上 | 选区驱动的格式状态、样式与段落设置 | `src/editor/selection.ts`、`src/pages/SettingsPage.tsx` |
| [Word 键盘快捷方式（Microsoft Support）](https://support.microsoft.com/word/keyboard-shortcuts-in-word) | Ctrl+F 查找、Ctrl+H 替换、Ctrl+S 保存、Ctrl+N 新建、Ctrl+O 打开 | `src/pages/EditorPage.tsx`、`src/components/FindReplacePanel.tsx` |

### 2. 修订与审阅

| Word 参考来源 | 对应行为 | TypDoc 实现位置 |
|---|---|---|
| [Track changes in Word（Microsoft Support）](https://support.microsoft.com/word/track-changes-in-word) | 修订开启后正文仍可编辑；插入显示为作者色下划线、删除显示为删除线；逐条接受/拒绝；查看模式只读 | `src/editor/extensions.ts`（`TrackChanges` / `SuggestionMark`）、`src/editor/revisionDiff.ts`、`src/pages/EditorPage.tsx`、`src/components/EditorSidePanels.tsx` |
| Advanced Track Changes（Word 桌面版审阅范式） | 修订元数据（作者、时间、类型）、未决修订与正式内容分离 | `SidecarData.suggestions` → `.typz` 内 `state.json`；`serializeInline` 排除未决插入 |

### 3. OOXML WordprocessingML 结构（对标文档结构，不导入/导出 docx）

| 规范概念 | 含义 | TypDoc 对应 |
|---|---|---|
| `styles.xml` | 文档级默认字体/字号/段落样式 | `preamble` 中的 `#set text` / `#set page` / `#set par`，`src/editor/typstModel.ts` |
| `w:p` | 段落 | TipTap `paragraph` / `heading` → Typst 段落与 `= 标题` |
| `w:r` | 带格式的文本运行（run） | TipTap `text` + `marks`（`textStyle` / `bold` / `color` 等） |
| `w:tbl` / `w:tr` / `w:tc` | 表格 / 行 / 单元格 | TipTap `table` / `tableRow` / `tableCell` → Typst `#table(columns: N, ..)` |

### 4. 中文排版与字号映射

| 参考项目 | 对应行为 | TypDoc 实现位置 |
|---|---|---|
| [Typst-Writing-zh_cn](https://github.com/MichaelZhouZ-studio/Typst-Writing-zh_cn)（MIT） | 中文 Typst 文档排版参数：A4、2.5cm 页边距、首行缩进 2em、`lang: "zh"` | `src/services/defaults.ts`、`src/editor/typstModel.ts`、`src-tauri/src/commands/settings.rs` |
| [pointless-size](https://github.com/YDX-2147483647/typst-pointless-size)（MIT，vendored 0.1.3） | `zh(n)` / `zihao(n)` 中文字号映射（五号 `zh(5)` = 10.5pt） | `src-tauri/resources/pointless-size/`、`src-tauri/src/commands/typst_engine.rs`、`src/services/defaults.ts` |

### 5. 可参考的开源实现（只读思路，不复制受限代码）

| 项目 | 参考范围 | TypDoc 实现位置 |
|---|---|---|
| [ortic/typst-wysiwyg](https://github.com/ortic/typst-wysiwyg)（MIT） | 图形编辑 ↔ Typst 源码双向映射、增量渲染思路 | `src/editor/typstModel.ts`、`src/pages/EditorPage.tsx` |
| [Explosion-Scratch/typst-wysiwyg](https://github.com/Explosion-Scratch/typst-wysiwyg)（许可证未确认，仅读公开设计思路） | 预览与诊断展示、页面导航设计 | `src/components/EditorSidePanels.tsx` |
| [mwb0350/marklight](https://github.com/mwb0350/marklight)（Apache-2.0） | Tauri 2 + TipTap 分层、`assets/` 目录组织 | `src-tauri/src/commands/files.rs` |

### 6. v0.0.4 新增功能对标速查

| 功能 | 对标 Word 行为 / 入口 | 实现位置 |
|---|---|---|
| 默认 `.typz` + 暂存草稿 + 关闭询问 | 文件→新建（未命名 N）、文件→保存/另存为、未保存修改关闭时「保存 / 不保存 / 取消」 | `src-tauri/src/commands/files.rs`、`src/App.tsx`、`src/components/Dialogs.tsx` |
| 表格基础（不合并单元格） | 插入→表格；表格布局→增删行列 / 删除表格 | `src/editor/extensions.ts`、`src/editor/typstModel.ts`、`src/components/Ribbon.tsx` |
| 查找替换 | 开始→查找 / 替换（Ctrl+F / Ctrl+H），上一个/下一个/替换/全部替换/区分大小写 | `src/components/FindReplacePanel.tsx`、`src/editor/findHighlight.ts`、`src/pages/EditorPage.tsx` |
| 本地版本快照与恢复 | 文件→信息→版本历史（TypDoc 为本地明文快照 + 文本 diff + 还原） | `src-tauri/src/commands/snapshots.rs`、`src/components/EditorSidePanels.tsx`、`src/pages/SettingsPage.tsx` |
| 打印预览与系统打印 | 文件→打印（基于 Typst PDF 导出） | `src/components/PrintPreviewDialog.tsx`、`src-tauri/src/commands/typst_engine.rs` |
| 插件入口预留 | 加载项 / Ribbon 扩展点（仅接口与 manifest 空壳） | `src/plugins/PluginHost.ts`、`src/plugins/manifests.ts` |
