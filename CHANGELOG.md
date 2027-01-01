# Changelog

TypDoc 的变更记录。版本号遵循主版本.次版本.修订号；修复轮可在同版本内追加条目并注明。

## 0.1.12 (2027-01-01)

真机验收反馈修复轮，不新增功能。基线 `v0.1.11`（`3075271`）。**不改更新器内核（`updaterSources.ts`/`commands/updater.rs`）、不改 docx 内核（`docx.rs`/`ConversionReport`）、不重做选项页、不碰字体链路**；W3-2 表设计层与字体嵌入设置页未被提前实现（截图已齐，分别排期 v0.1.14 / v0.1.13）；W3-3 未插队。

### Fixed

- **更新入口迁移（P0-1，commit `f4a235e`）**：更新弹窗/静默检查/锁源此前全挂在 EditorPage（仅打开文档时挂载），未打开文档时应用级功能不可达。上提 App 层单一实例；「文件 → 选项」新增「更新」分类（当前版本号 / 检查更新 / 启动自动检查开关 `autoUpdateCheck`（默认开）/ 锁定源展示），未打开文档可进入并操作；帮助页签快捷入口保留，共用同一弹窗；选项页其余分类与底部按钮不变；安装前保存纪律由编辑页经 ref 回调注册、安装流程 await。
- **表布局紧凑化 + 窄窗口缩放（P0-2，commit `574ca95`）**：按钮由透明边框文字链改为描边按钮容器（既有 token）；收紧组内/组间间距；按钮集合与行为不变（v0.1.9 全集）。窄窗口改为「进入页签实测宽度 → 放不下从尾部折叠进『更多』溢出菜单（portal）、有余量反向展开」，1280/1366/1024 由真实测量覆盖，不出现横向滚动条；另设三档 CSS 断点递减间距/字号。
- **`.docx` 入口接通（P0-3，commit `f4a235e`，内核零改动）**：① 打开对话框新增 `pick_document_path` 命令（typ/typz + `Word 文档 (*.docx)` filter），前端按扩展名路由（`.docx` → 导入 + 报告 + 另存为提示）；② `pick_save_path` 新增 docx 分支，filter 标签为 `Word 文档 (*.docx)`（原走通用分支显示 `DOCX`）；③ 导出转换报告对话框从 EditorPage 上提 App 层——原先 Backstage 触发导出时 editor-mount 为 `display:none`，报告不可见（「弹不出对话框」感知根因之一）。

### Added

- 设置项 `autoUpdateCheck`（types/defaults/Rust `Settings` serde default），对应「启动 3s 静默检查」开关；静默检查同时受其控制并上提 App 层（未打开文档也执行）。
- `docs/roadmap.md` 新增「特色功能开发波次」小节（四列：落点轮次/进入条件/是否待截图/当前状态）：v0.1.13 字体嵌入设置页、v0.1.14 W3-2 表设计层、v0.1.15 起 W5-1 分发保真/字体嵌入内核、之后版本历史/Git 留档 → `.typstyle` 样式包+模板库 → 数学理科强化；本轮结束下一轮默认进入特色轮第一发。

### Tests

- `npm run verify:all` 5 阶段全绿：verify-core 35/35、verify-dom **395 项**（v0.1.12 新增 34 项：更新入口应用级、选项更新分类、docx filter/路由/报告上提、表布局折叠与断点）、cargo test 27/27（docx 6 项单测全保留）。
- 发布：NSIS（14.89 MiB）+ MSI（21.50 MiB）+ 两个 `.sig` + `updates/latest.json`（v0.1.12，URL 分支 `main`）随 Release 上传。冒烟：冷启/带文件冷启/二次启动单实例转发均通过。
- **端点复测（#57）**：raw 直连已恢复可达，`refs/heads/main` 路径返回 0.1.12 且签名一致；`/main/` 短路径暂为 CDN 边缘缓存滞后（仍 0.1.11）；ghproxy.net/ghfast.top 本机仍不可达（DNS 失败 + 代理 502）。GitHub API 核对 main 分支清单为 0.1.12 且签名一致。

## 0.1.11 (2027-01-01)

用户真机反馈修复（阶段 A，P0）+ W4 `.docx` 互操作最小闭环（阶段 B，P1）+ 文档台账（阶段 C）。基线 `v0.1.10`（`7e95f61`）。未改动任何字体链路代码，未触碰「文件 → 选项」结构，W3-2 表设计层未被提前实现（待 2 张截图），W3-3 未插队，更新器既有逻辑未改。

### Fixed（阶段 A，单独 commit `f6c8630`）

- **插入 → 表格下拉被裁剪（P0-1）**：根因是 `.w-ribbon`（`word-ui.css`）的 `overflow-x:auto; overflow-y:hidden` 裁剪了绝对定位下拉；改为 `createPortal` 挂到 `document.body`（`TableMenuPortal` / `.w-portal-menu` `z-index:60`、fixed 定位、视口边界收敛、窗口 resize 自动关闭）。菜单项不变（8×10 网格选择器 + 「插入表格(I)…」+ 4 项禁用）。
- **表布局上下文选项卡按 Word 分组重排（P0-2）**：从平铺单行改为分组堆叠（**表 / 绘图 / 行和列 / 合并 / 单元格大小 / 对齐方式 / 数据**），组内 `w-ribbon-row w-tl` 22px 双/三行；按钮集合与 v0.1.9 等价，新增「绘制表格 / 橡皮擦」禁用占位。

### Added（阶段 B，commit `849eb27`）

- **W4 `.docx` 导入（P1-1，全 Rust 自研 OOXML 子集，零新依赖）**：`src-tauri/src/commands/docx.rs` 解析 `word/document.xml`、`word/styles.xml`、`word/numbering.xml`、`word/_rels/document.xml.rels`、`word/footnotes.xml`、`word/media/*` → TipTap 文档模型（标题按 `outlineLvl`/Heading、段落与对齐、粗/斜/下划/删除/颜色/字号/高亮、有序/无序/嵌套列表、引用、代码块、表格含 `gridSpan`/`vMerge` → colspan/rowspan 与表头行、图片写入 `assets/media/` 并生成 `image` 块 + 题注、分页符、行内/块级公式降级、脚注、超链接）；导入模型直接进入既有 `serializeModelToTypst`/`parseTypstToModel` 幂等链。
- **模型 → 最小 OOXML 包导出（P1-2）**：`docx_export` 生成 `[Content_Types].xml`、`_rels/.rels`、`word/document.xml`、`word/styles.xml`、`word/numbering.xml`、`word/_rels/document.xml.rels`、`word/media/*`；中文 UTF-8 往返、标题/粗斜下划删除、列表、表格（表头/合并格）、图片与题注、脚注、分页符。
- **转换报告（P1-3）**：`ConversionReport`（direction `docx->model` / `model->docx`，按类别统计 converted / degraded / preserved / unsupported，逐项 issues 含位置与说明，JSON + Markdown 输出）；前端 `DocxReportDialog` 展示；不支持项降级为占位文本并进报告，不静默丢。
- **入口与生命周期（P1-4）**：命令 `pick_docx_document` / `docx_import` / `docx_export` 与 bridge 方法；文件页「打开 Word 文档（.docx）」→ 导入进编辑页弹报告；「导出 → Word 文档（.docx）」→ 导出弹报告；编辑器快捷事件 `typdoc-quick-exportdocx`。
- **安全**：ZIP 条目数上限 4096、解压总量上限、`enclosed_name()` 拒绝路径穿越、zip 炸弹与损坏文件明确报错。
- **测试（P1-5）**：cargo 新增 6 项 docx 单测（样例 1/2/3 导入、最小包中文往返、带 assets 图片导出、炸弹/穿越/损坏拒绝）；verify-core §35（35/35）；verify-dom 361 项。

### Docs

- README（当前版本/§1/§8/§9 F1–F9 待补验）、本 CHANGELOG、NOTICE（v0.1.11 新增登记：无新依赖、自研 OOXML）、`docs/roadmap.md`、`docs/tech-debt.md`（#54 同类下拉隐患、#55 docx 子集边界）、`docs/word-reference.md`（文档互操作域）、`docs/docx-interop-assessment.md`（实现状态回填）、`docs/verify-guide.md`、`docs/word-feature-coverage.md`。

### Tests

- `npm run verify:all` 5 阶段全绿：verify-core 35/35、verify-dom 361 项、cargo test 27/27。
- 发布：NSIS + MSI + 两个 `.sig` + `updates/latest.json`（v0.1.11，URL 分支 `main`）随 Release 上传。发布机网络对 `raw.githubusercontent.com` 连接重置、`ghproxy.net`/`ghfast.top` 解析失败，端点直连实测未能完成（如实记 tech-debt #57）；改用 GitHub API 验证 main 分支清单为 0.1.11 且签名一致、Release 附件可下载且内容一致。

## 0.1.10 (2026-12-31)

外围波次：应用内更新 + 国内镜像回退。基线 `v0.1.9`（`723b142`）。本轮未改动任何字体链路代码，未触碰「文件 → 选项」结构，W3-2 表设计层未被提前实现（待 2 张截图）。

### 应用内更新（P0-1）

- 基于 Tauri 官方 `tauri-plugin-updater`（本轮唯一新增运行时依赖）实现：静态更新清单 `updates/latest.json`（version/pub_date/platforms/url/signature）随 Release 发布；minisign 签名密钥管理（私钥存本机安全位置不进仓库，公钥写 `tauri.conf.json`）；`createUpdaterArtifacts` 自动为 NSIS/MSI 生成 `.sig`。
- 版本检查入口：启动 3s 后静默检查（不阻塞、不弹窗，发现新版仅通知栏提示一次）+「帮助 → 检查更新」手动入口（弹窗自动检查）。

### 多源自动回退（P0-2）

- 源序列：`ghfast.top` → `ghproxy.net` → GitHub Releases 直连；镜像仅代理 release 资产与更新清单 JSON，不拉仓库目录。
- 任一源成功即止；检查失败或下载/验签不通过自动切下一源（每次安装前重新检查该源）；重试有界（源数量）；单源检查超时硬顶 30s，启动检查不挂起。
- 手动锁定源在**更新弹窗内**选择（自动/仅使用某源），不写入选项页；全部源失败给逐源错误列表 + GitHub Releases 手动下载入口，不卡死、不假装成功。

### 更新弹窗（P0-3）

- 版本说明、当前源/源选择、「立即更新」「稍后」；下载进度条；完成后沿用 Tauri updater 标准流程自动重启安装（NSIS/MSI passive 一致）。视觉沿用现有主题 token，不新增视觉语言。
- 未保存修改先保存再安装（沿用「关闭询问」纪律，不静默丢内容）。

### 测试与回归（P0-4）

- verify-core §34：多源顺序/任一成功即止/检查失败切换/全败错误+手动入口/锁源/安装前重查/验签失败切换（mock api 离线，不依赖网络）；verify-dom 326 项（弹窗 SSR 可访问性、镜像形态约束、入口与静默检查、渲染层不触碰）。
- `npm run verify:all` 5 阶段全绿：verify-core 34/34、verify-dom 326 项、cargo test 21/21。

## 0.1.9 (2026-12-31)

W3 功能攻坚第一波：表格进阶（结构 + 表布局 + 表格属性 + 插入入口 + 右键菜单）转正为 Word 对标交互面；#42/#43 校准搭车收敛。基线 `v0.1.8`（`7afe8d7`）。本轮未改动任何字体链路代码，未触碰「文件 → 选项」结构。

### Added
- **表格字段真源（P0-1）**：表格级 tableWidth/tableAlign/indentLeftPt/textWrap、行级 rowHeightPt/rowHeightRule/allowBreakAcrossPages/headerRepeat、单元格级 verticalAlign/altTitle/altDescription/textDirection、colspan/rowspan/colwidth。`src/editor/tableModel.ts` 纯模型变换层（虚拟网格重建）：合并区域（Word 语义拼段）、拆分单元格（列数/行数/拆分前合并；段落按阅读顺序分散，拆分合并格可还原原状）、删除单元格四模式（左移/上移/整行/整列）、拆分表格、分布行/列、字段收集。
- **表格完整形式序列化与可编辑反解析**：`table.header(..., repeat: false)`、`table.cell(colspan:, rowspan:, width:, align:)`、`columns` 数组（px/pt 显式列宽）、`width` 表格宽度、`rows` 行高数组、`#align(center/right, table(...))` 对齐包装、`#pad(left: Npt, ...)` 左缩进；单元格内容多块（多段落/嵌套表格/列表）递归还原；外部含表头/合并单元格的表格可编辑还原（不再降级 verbatimBlock）；函数计算列宽等仍 verbatimBlock 原样保留。无表头无字段的简单表保持 v0.1.8 紧凑形式。
- **表格属性对话框（P0-2）**：表格/行/列/单元格/替代文字 五页签（`TablePropertiesDialog`），「上一行/下一行/前一列/后一列」页内导航，确定才写模型、操作进撤销栈；边框和底纹/定位/选项(O) 子对话框禁用+「暂未实现」（留 W3-2）；入口：表布局「属性」+ 右键「表格属性(R)…」。
- **插入入口（P0-3）**：插入 → 表格下拉（8×10 网格选择器 `InsertTableGrid` + 「插入表格(I)…」对话框 `InsertTableDialogEx`：列数/行数/自动调整三选一（固定列宽[自动/数值]→显式 px 列宽、根据内容→auto、根据窗口→表宽 100%）+「为新表格记忆此尺寸」存应用设置（TS Settings + Rust `table_insert_*` serde default，不进 `.typz`）；绘制表格/文本转表格/Excel/快速表格禁用+说明。
- **上下文选项卡与右键菜单（P0-3）**：光标进表格出现「表设计」「表布局」（`selection.inTable` 驱动，离开自动收起）；表设计占位禁用（W3-2）；表布局实现 选择（单元格/行/列/表格，CellSelection）/查看网格线/属性/定向插入行列/删除单元格对话框（右移/下移/整行/整列）/合并/拆分单元格/拆分表格/自动调整三式/行高/分布行/分布列/九宫格对齐/文字方向/重复标题行；排序/转换为文本/公式 fx 禁用。表格内右键菜单（`TableContextMenu`）：插入(I)▸/删除单元格(D)…/拆分单元格(P)…/合并/边框样式(B)▸禁用/文字方向(X)/表格属性(R)…/链接(I)▸/新建批注(M)。不做浮动迷你工具栏与第三方加载项。
- **编辑器命令层 `src/editor/tableOps.ts`**：CellSelection 矩形 → 纯模型变换 → schema.nodeFromJSON 写回（默认进撤销栈）；行/单元格属性批量设置、列宽按列设置、表格属性快照与应用、自动调整、拆分表格。
- **TipTap 扩展字段真源**：`TypDocTable/TableRow/TableCell/TableHeader` 注册 Word 对标 attrs（含 parseHTML/renderHTML），`TypDocTableView` 渲染对齐/宽度/缩进（attrs 变化重建视图）。
- **幂等夹具 4 组新增（共 17）**：合并单元格+列宽行高+表格对齐、单元格多段+嵌套表格 2 层、表头不重复+替代文字、无表头紧凑表+固定行高+左缩进。verify-core 新增 §33（合并/拆分/删格/拆表/分布纯变换 + 完整形式往返逐值一致 + sidecar 字段边界 + 嵌套往返），verify-dom 新增 82 项（上下文选项卡/下拉/对话框/命令层接线），共 310 项。
- **校准（P0-4）**：Rust `BaselineMetric` 增加 `xPt`（行首最左文字 x）；`extractLayoutMetrics` 输出 `headingSizes`（≤3 级标题字号/行高/段前后）与 `listItemGapPt`，段后距只统计正文-正文间隙；`buildLayoutCssVars` 输出 `--td-h1/2/3-size/-line-height/-above/-below`、`--td-list-item-gap`；CSS 标题消费实测变量（回退 v0.1.8 倍数常量）、列表按 Typst 紧排校准（li>p margin 0、ul/ol margin 承担段距、嵌套 ul margin 0）、表格 margin 走段距变量/单元格字号继承/实测 padding 2px；`measure-layout.mjs` 表格统一「同基线合并」口径并修正嵌套列表样本 HTML。
- **实测收敛**：标题/列表样本最大偏差 100.10px → **6.75px**；表格（统一口径）59.32px → **5.46px**；纯文本恒定偏移 3.36px 不变（#41）。残差如实记录 tech-debt #42/#42a/#42c，未用魔法系数。

### Fixed
- 反解析器两处结构缺陷：表头行后行号双重递增导致整表错位；单元格列宽在有 columns 数组时被误删。修复后完整形式往返幂等且模型逐值一致（verify-core §33.7）。
- `parseTypstTable` 外部表判定收紧：`columns` 必须为首个参数，其余顺序视为外部表降级 verbatimBlock（不静默丢内容）。

### Notes
- Typst 无原生对应项（替代文字/跨页断行/文字环绕/文字方向）仅随 `.typz` state.json 保存；`rows` 行高 min/fixed 在 `.typ` 中同为固定高度；fr/% 列宽往返记为 auto（tech-debt #42b）。
- 本轮明确不做：W3-2 表格样式层全部（禁用+说明占位）、字体嵌入/分发保真（W5 第一条，含产品口径）、字体嵌入设置页（待用户截图后单独出提示词）、分页线占位（#44 待确认）。

## 0.1.8 (2026-12-31)

地基版：往返保真加固 + 自动化回归体系 + 测量驱动布局；不加新功能、不改 `.typz` 格式、不改配色/圆角/阴影/图标/控件尺寸/Ribbon 分组。基线 `v0.1.7`（`2dfe13a`）。

### Fixed
- **幂等矩阵暴露并修复 3 处往返缺陷**：
  1. `hardBreak` 序列化为 `' \\ \n'`（空格+反斜杠+空格+换行），解析时被 `\ ` 转义为空格并丢反斜杠，二次序列化不一致；改为 Typst 合法行尾反斜杠 `\\\n`，`parseInline` 还原 `hardBreak` 节点。
  2. 嵌套列表被压平：`serializeBlock` 只包装 `listItem` 的 `paragraph`，解析只认顶层列表行；新增 `serializeListItems`（2 空格缩进）与 `parseListBlock`（按缩进递归），3 层有序/无序混排结构保留。
  3. `textStyle` 多属性（font/size/color）输出组合 `#text(...)` 但解析拆成独立 mark，二次序列化漂移；且 `fontSize` 字符串会输出非法 `size: zh:4.5`。改为按 font→size→color 规范嵌套 + `normalizeTextStyleFontSize`。
- 复核并收窄 verify-core 默认模板残留扫描：由 `#[cfg(test)]` 之前整段改为精确截取 `default_typst_source` 函数体（`pub(crate) fn default_typst_source` 至 `record_recent` 之间）。

### Added
- **幂等矩阵（verify-core §30）**：13 类样本（`tests/fixtures/*.typ` + `*.expected.typ`）：空文档、默认空白、中英混排、多级标题+连续列表、3 层嵌套列表、空单元格表格、图片题注、行内/块级公式、脚注+链接、特殊字符全集（硬换行/连续空格/词中加粗/引号书名号/行首标记）、marks 组合、目录+分页+引用+代码块、空标题空题注图片。断言：`serialize(parse(serialize(M)))===serialize(M)`、二次往返模型（含 marks）一致、`.typz` 保存→重开→再保存无漂移、preamble 无重复注入、夹具一致性。`scripts/fixture-samples.mjs` + `npm run fixtures:gen` 生成夹具。
- **一键回归 `npm run verify:all`**（`scripts/verify-all.mjs`）：串行 build → verify-core → verify-dom → cargo check → cargo test --release；失败立即打印失败阶段并退出。
- **verify-dom 228 项**：新增分页预览与编辑态互斥、光标页估算、编译失败保留上次成功且布局回退、布局度量纯函数与 11 个 CSS 变量 SSR 断言。
- **测量驱动布局**：Rust `compile_pages` 复用同一次编译输出第 1 页 `metrics{widthPt,heightPt,baselines[{baselinePt,sizePt}]}`；`pageGeometry.ts` 新增 `parsePageMarginsPt`、`extractLayoutMetrics`（行距/段前后/页容量/字号行高映射）、`buildLayoutCssVars`（`--td-line-height`、`--td-para-before`、`--td-para-after`、`--td-page-width`、`--td-page-height`、`--td-margin-top/right/bottom/left`、`--td-page-capacity`、`--td-baseline-grid`）；`EditorPage` 注入 `.paper`，CSS 消费变量并保留 v0.1.7 常量回退；编译失败/度量缺失 `setLayoutMetrics(null)` 回退。
- **实测校准**（`scripts/measure-layout.mjs`，Edge headless + Rust 度量钩子）：纯文本行距 14.05pt（18.73px）、段后 5.77pt 精确对齐（偏差 <0.05px）；绝对基线恒定偏移 3.36px；标题/列表最大 100.10px、表格 ≥10.69px 未达标——如实写入 `docs/tech-debt.md` #41–#45，未用魔法系数掩盖。
- **文档**：`docs/verify-guide.md`（一键命令/断言位置/校准方法/实测表）、`docs/word-reference.md`（10 个能力域 Word 对照）；更新 `docs/roadmap.md`、`docs/tech-debt.md`、`NOTICE.md`、`README.md`。

### Tests
- `verify-core` 32/32；`verify-dom` 228 项；`cargo test --release` 20/20；`npm run verify:all` 5 阶段 PASS；NSIS + MSI 重新打包。

## 0.1.7 (2026-12-31)

止血版：只修 v0.1.6 暴露的三个缺陷，不新增功能、不改 UI 视觉、不改 `.typz` 格式。基线 `v0.1.6`（`79e953c`）。

### Fixed
- **P0-1 彻底删除底图叠影（架构性移除）**：移除 `EditorPage` 中把真实排版层作为编辑层底图的全部逻辑（`renderMode` 默认 `off`），删除 `PageRenderLayer` 的 `underlay` 模式与 `opacity`、删除 `pageGeometry.ts` 的 `clampRenderOpacity`、删除视图页签「底图叠影 / 分页视图 / 关闭底图」三选一与透明度滑块（改为「分页预览 / 关闭」两项）、删除 `.stage.stage-underlay .paper` 与 `.w-opacity-slider` CSS。编辑态任何时刻都是单层 HTML；分页预览为独立只读互斥视图（`PageRenderLayer` 仅在 `renderMode==='pages'` 时渲染，隐藏编辑纸张并禁用编辑，提供「返回编辑」按钮，可滚动/缩放）。顶部细条文案改为「真实排版校准 · N 页 · Xms」，不再含「底图叠影」。保留：`compile_pages` 单次编译复用、导航页面真实 SVG 缩略图与跳页、右侧「编译结果」面板、光标页估算与状态栏「第 X/Y 页」、编译失败保留上次成功渲染。
- **P0-2 重复标题 / 重复正文（单一真源 + 防回归断言）**：按「新建 → 保存 → 重开」「草稿恢复」「旧 `.typz`」链路实测，模型层顶层标题节点恒为 1；画布上第二份「未命名 4」来自底图叠影：`PageRenderLayer` 以 underlay 模式把 Typst 渲染页（含 `= 标题`）垫在 TipTap 编辑层（同一标题）下方，两套排版引擎错位导致视觉重复与正文/表格重叠。随 P0-1 移除后恢复单一真源：有 `model` 快照时以 model 为准，`main.typ` 只提供 preamble 与无 model 时的兜底解析；新增断言覆盖四条路径与「model 优先」规则。
- **P0-3 清除测试内容残留**：`Z1/Z2/W1/W2` 验收测试表格仅存在于历史验收测试保存的 `D://User//Documents//未命名 4.typz` 的 `main.typ` 与 `state.json.model` 中（以及其解压工作目录 `%TEMP%\typdoc-typz\...` 与快照副本）；默认模板（Rust `default_typst_source` / 前端 `buildDefaultTypstSource`）、`app_cache\drafts`、构建产物中均无 fixture 残留（dist 中 `Z1` 仅为压缩变量名巧合）。已清理 `%TEMP%\typdoc-typz` 残留工作目录；新建空白文档初始内容仍严格只有「未命名 N」标题与正文占位。新增断言：新建序列化后不含 `Z1/Z2/W1/W2/验收/测试表格`，模型顶层只有 heading+paragraph、无 table；verify-dom 断言新建画布 DOM 无 `<table>` 元素。确认草稿「稍后处理」忽略标记逻辑未被破坏。

### Tests
- `verify-core.mjs` 29/29；`verify-dom.mjs` 193 项；`cargo test --release` 19/19。

### Docs
- 更新 `README.md` 第 1 节范围、第 8 节已知限制、第 9 节 v0.1.7 验收；`docs/stage-b-prototype.md` 标记底图叠影已废弃并保留单次编译复用/分页预览说明；`docs/tech-debt.md` 新增 #36–#40。

## 0.1.6 (2026-12-31)

承接 v0.1.5：主题模型改为「皮肤 × 模式」双跟随系统；按 Word 截图复刻样式库/页眉页脚/文本框/页面设置/目录与交叉引用；阶段 B 收尾与低风险技术债；GitHub Release 自动化。基线 `v0.1.5`（`b3d2c6a`）。

### Added
- **主题双跟随系统**：`ThemeMode` 组合为 `light / dark / system / classic-blue / glass-light / glass-dark / glass-system`；`parseThemeToken / toThemeToken / normalizeThemeToken / followsSystem / resolveTheme / themeSummary`，旧 `auto` 迁移为 `system`，旧 6 个选项映射不丢选择；经典蓝保留手动预设不参与跟随。选项页改为「皮肤 + 颜色模式」两个下拉并明确显示「跟随系统（内置）/ 跟随系统（液态玻璃）」与当前解析摘要；`index.html` 首帧预应用同步支持两套跟随系统与经典蓝；`ThemeProvider` 对两套皮肤统一监听 `prefers-color-scheme`。
- **样式库复刻**：`src/editor/styles.ts` 内置样式目录（主行 6 样式：正文/无间隔/标题1/标题2/标题/副标题；展开菜单分组：不明显强调/强调/明显强调/要点/引用/明显引用、不明显参考/明显参考/书籍标题/列表段落）；Ribbon 样式库主行 + 展开菜单 + 启动器；创建样式 / 清除格式 / 应用样式对话框；`applyStyleToEditor` 应用到当前段落/选区；`computeSelectionState` 通过 `detectStyleLabel` 让样式块高亮跟随光标；自定义样式写入 `#let typdoc-styles = "<json>"` 随 `.typ`/`.typz` 往返；`StylePack` 接口预留给样式包模块。
- **页眉和页脚下拉**：预设 空白 / 空白（三栏）/ 边线型 / 简单编号（页码），其余（奥斯汀/花丝/怀旧）缩略图+禁用；编辑页眉/页脚对话框（三栏左中右、边线型文字、页码开关、首页不同/奇偶页不同及其文字、页眉页脚距边界）；删除；`buildHeaderFooterTypst` 生成 `#set page(header:, footer:, header-ascent:, footer-descent:)`，页码 `context [第 #counter(page).display() 页 / 共 #counter(page).final().first() 页]`，首页/奇偶 `context { … }` + `calc.odd`；与页面设置「布局」页签共享选项。
- **文本框下拉**：简单/横排/竖排文本框节点（`TextBox` 块级原子节点）映射 `#block(width: 100%, …, inset: 8pt, stroke: 0.5pt + luma(150), radius: 2pt)[…]`；竖排 `#rotate(90deg, reflow: true)` + `height: 5em`；插入与双击编辑对话框；奥斯汀/边线/花丝/提栏等预设禁用并标注「暂未实现」。
- **页面设置四页签对话框**：页边距（上/下/左/右厘米、装订线、装订线位置、纵向/横向、多页普通、应用于整篇）、纸张（A4/A5/B5/Letter/Legal/自定义宽高、纸张来源禁用说明）、布局（节起始/取消尾注/垂直对齐偏好、行号/边框禁用说明）、文档网格（文字方向/网格选项/每页行数/字符跨度偏好 + 栏数生效；顶部明确说明 Typst 流式排版无固定网格，不假装强制生效）；实时简化页面预览；`设为默认值` 写回新建文档默认 `paper/marginX/marginY`；取消不修改；生效项写入 `#set page(…, margin: (top/bottom/left/right))`，偏好写入 `#let typdoc-page-setup = "<json>"`；装订线折算进对应侧页边距。
- **目录下拉与交叉引用升级**：自动目录1（标题「目录」+depth 3+indent auto）、自动目录2（title none+depth 2+indent 1em）、自定义目录对话框、删除目录、保存到目录库（禁用）；`tocBlock` 支持 title/hideTitle/depth/indent 属性往返；交叉引用对话框支持 引用类型（标题 / 图表题注）、引用内容（段落编号；标题文本/页码禁用说明）、插入为超链接（固定开启说明）、见上方/见下方前缀、编号分隔符、编号项列表；带题注图片按顺序生成 `<fig-N>` 标签并可 `@fig-N` 引用；引用前缀随节点序列化。
- **阶段 B 收尾**：`EditorPage` 单次 `compilePages` 调用同时提供逐页 SVG、首頁预览、诊断与页数（移除防抖链路里的第二次 `compilePreview` 编译）；新增 `caretPageFromOffset` 光标页估算原型并显示在横幅/状态栏；`parsePageLayout` 支持四边独立边距平均校准并忽略页眉页脚行；`applyLayoutToPreamble` 保留页眉页脚托管行与四边独立边距。
- **低风险技术债**：Rust `normalize_settings_paper` 归一化旧纸张名（`iso-b5`/`us-letter` 等）；前端加载设置同样归一化；`pending_open` + `take_pending_open` 单实例早到事件兜底；`.typz` 打开时比较 ZIP 条目时间，`main.typ` 晚于 `state.json` 注入 `mainTypNewer` 并在前端提示。
- **文档**：新增 `docs/roadmap.md`、`docs/docx-interop-assessment.md`；更新 `docs/stage-b-prototype.md`（§4）、`docs/tech-debt.md`（#28–#35）、`docs/ui-borrowing.md`（§4）、`docs/word-feature-coverage.md`（v0.1.6 覆盖）、`NOTICE.md`、`README.md`。
- **测试**：`verify-core.mjs` 26/26；`verify-dom.mjs` 175 项；`cargo test --release` 18/18（新增 `v016_header_footer_textbox_styles_compile`、`normalize_settings_paper_maps_legacy_typst_names`）。
- **GitHub 自动化**：补建 `v0.1.5` Release（含 NSIS/MSI 附件）；本轮 `v0.1.6` 自动 tag/push/Release 并上传安装包（详见 README）。

### Fixed
- 首页不同/奇偶页不同生成的 Typst `if/else` 代码分支需用 `{ … }` 包裹（`grid(...)`/`block(...)` 不能直接作为 else 分支）；四边独立边距 + 装订线 case 在 `parsePageSetupFromPreamble` 中保留原始边距并检测源码外部修改。

## 0.1.5 (2026-12-31)

承接 `docs/architecture-plan.md` A/B/C 路线：阶段 A 收尾 + 阶段 B 真实渲染原型 + 液态玻璃皮肤 + 单实例热双击 + 低风险功能点亮。基线 `v0.1.4`（`aaee287`）。

### Added
- **阶段 B 真实 Typst 渲染原型**：Rust `compile_pages`（`typst_svg::svg(page)` 逐页 SVG + 真实页面 pt 几何，最多 12 页并返回 `truncated`）；前端 `PageRenderLayer` 支持「底图叠影 / 分页视图 / 关闭」三模式与 10–90% 透明度；`.paper` 宽度/最小高度/内边距改为按真实编译页面 + preamble 边距校准（失败保留上次成功渲染与几何）；阶段 B 状态条与状态栏模式切换；右侧「预览」页签更名「编译结果」并保留；导航「页面」页签显示真实 SVG 缩略图并点击跳页。详见 `docs/stage-b-prototype.md`。
- **液态玻璃双色皮肤**：`glass-light` / `glass-dark` 加入主题系统（`THEME_OPTIONS`），新增 `--glass-surface / --glass-border / --glass-shadow / --glass-blur / --glass-tint-*` token；`backdrop-filter` 模糊应用于 Ribbon、标签行、开始导航、侧栏、状态栏、审阅细条、标尺与文件页导航；首帧防闪烁沿用 `index.html` 预应用。
- **低风险功能点亮**（见 `docs/word-feature-coverage.md`）：
  - 插入：图片宽度 25/50/75/100%、图片题注（`#figure(image(...), caption: [...])`）、Ctrl+V 粘贴图片（`save_image_data` 写入 assets/）、链接对话框（替换 `window.prompt`）、行内公式（`$...$`，含公式时自动把内嵌 `New Computer Modern Math` 追加进 font 链，`typst-kit` 启用 `embed-fonts`）、脚注（`#footnote[...]`）、目录（`#outline()`）、分页符（`#pagebreak()`）、交叉引用（标题自动标签 `<h-N>` + `@h-N`，含引用时自动 `#set heading(numbering: "1.")`）、参考文献基础块（`= 参考文献` + 编号条目）。
  - 设计：5 套文档主题预设（经典蓝/水墨/松石绿/朱砂/紫藤）写入 `#show heading: set text(fill: ...)` 与 `#show link: ...`。
  - 布局：纸张 A4/B5/Letter、横向（`flipped: true`）、页边距、分栏（1/2/3）、首行缩进 0/2em、段距 0.8/1.2em，映射到 `#set page(...)` / `#set par(...)`。
  - 视图：页面缩略图、网格线开关、缩放 +/-/100%、真实渲染三模式与透明度滑块。
  - 帮助：静态帮助 + 快捷键（加载自 `get_shortcuts`）+ 项目文档/反馈链接（`openInShell`）。
  - 加载项：OfficePLUS / AxMath / PDF 工具箱仅保留禁用入口，不做功能、不留假动作。
- **热双击单实例**：接入 `tauri-plugin-single-instance`，第二实例的参数经 `typdoc-open-file-request` 转发给已有窗口并聚焦；前端监听后直接打开到编辑页；坏文件回首页并提示。
- **文档**：新增 `docs/word-feature-coverage.md`、`docs/stage-b-prototype.md`；更新 `docs/ui-borrowing.md`（玻璃 token）；`NOTICE.md` 登记视觉借鉴与单实例插件。
- **测试**：`verify-core.mjs` 23/23（阶段 B 几何、功能节点往返、设计/布局映射、玻璃/单实例/文档静态断言）；`verify-dom.mjs` 107 项（七页签 Ribbon、真实渲染层/缩略图渲染）；Rust 16/16（`compile_pages` 页面几何与截断、功能节点真实 Typst 编译、`save_image_data`）。

### Fixed
- 设置/布局的 `b5` / `letter` 纸张名映射为 Typst 合法值 `iso-b5` / `us-letter`（此前直接写入会编译失败）。
- 图片题注序列化为 `#figure(image(...), ...)`（Typst 代码模式嵌套调用不能带 `#`），并支持反解析。
- 数学公式：启用 `typst-kit` 内嵌字体，含公式文档自动追加 `New Computer Modern Math`。

## 0.1.4 (2026-12-31)

修复阻断缺陷（草稿弹窗/双击直达/审阅右栏/按钮审计），输出架构纠偏与 UI 借鉴文档，清理死代码。基线 `v0.1.3`（`71abc1c`）。

### Added
- **`docs/architecture-plan.md`**、**`docs/ui-borrowing.md`**、**`docs/button-audit.md`**：当前架构与参考项目差距、向真 WYSIWYG 收敛的分阶段路线、UI 复刻落地项、全部按钮审计表。
- **双击 `.typz/.typ` 直达编辑页**：Rust 启动参数解析（`startup_file_from_args` → `startup_file*` 状态 → `take_startup_file` 命令）；`tauri.conf.json` `bundle.fileAssociations` 注册 `.typz`/`.typ`；前端启动取路径直接 `openDocument` 进编辑页，失败回首页提示。
- **草稿治理**：`dismissed` 标记实现「稍后处理」持久忽略（`dismiss_draft` / `dismiss_all_drafts`）；`list_all_drafts` / `delete_all_drafts`；`DraftsDialog` 草稿管理（恢复/单删/清空历史草稿/刷新），入口在 选项 → 保存 → 草稿管理；正常离开草稿（无未保存改动）自动清理草稿目录；恢复草稿清除忽略标记。
- **审阅单一状态源**：新增 `src/editor/reviewSync.ts` 的 `mergeSuggestions()`；`EditorPage` 每次 `docChanged` 从文档 `typdocSuggestion` 标记实时派生修订列表（修复 TipTap `onTransaction` 读不到追加事务 meta 导致「正文有修订但右栏为空」）；`collectSuggestionRuns` 导出并带 `createdAt`；审阅卡片可点击定位正文；进入审阅模式自动切到「审阅」页签。
- **测试**：`verify-core.mjs` 22/22（新增 `mergeSuggestions` 增/改/删/保留语义、重复文本锚点漂移场景、快捷键 effect 位置断言、草稿/启动/按钮审计/清理静态约束）；新增 `scripts/verify-dom.mjs` 组件级渲染检查（58 项断言：Ribbon 标签/分组顺序/禁用态、SidePanel 审阅/批注/诊断）；Rust 测试 13/13（新增草稿忽略标记往返、启动参数解析）。

### Fixed
- **快捷键失效**：v0.1.2 搬运时快捷键 `useEffect` 被嵌入 `deleteComment` 函数体内部，导致全局快捷键只在删除批注时才注册；已移出并加断言防回归。
- **按钮假实现**：Ribbon 下标/上标/文本效果/字符边框/多级列表/排序/编辑标记/行距/段落边框/更改大小写/无间隔/副标题/共享、开始页「更多模板」「收藏夹」「与我共享」、文件页「从模板新建」「导出」改为禁用 + 「尚未实现」tooltip；底纹 tooltip 说明以突出显示实现；占位标签页移除假动作；不再保留点击只弹提示的按钮。
- **死代码**：删除 `Sidebar.tsx`（`View` 类型迁入 `WordStartNav.tsx`）及 `global.css` 中 `.sidebar/.brand/.nav-item/.sidebar-footer` 死样式。

### Changed
- 版本号统一为 `0.1.4`；`package.json` 新增 `verify:dom` 脚本。

## 0.1.3 (2026-12-31)

参考成熟项目收敛序列化/反解析与状态恢复，新增构建磁盘守卫；回归保留 v0.1.2 全部修复。基线 `v0.1.2`（`8e1b221`）。

### Added
- **`docs/architecture-borrowing.md`**：对照 `ortic/typst-wysiwyg`（`serialize.ts`/`typimport.ts`）、`flatflax/typst-editor`、`Explosion-Scratch/typst-wysiwyg` 的写法摘要、TypDoc 差距、本轮吸收项与暂不重构项；`NOTICE.md` 登记参考来源与许可证核对结果。
- **状态双路径恢复**：保存 `.typz` 时 `state.json` 附带 `model`（TipTap JSON 快照）；重开时 `restoreModelFromSidecar()` 优先用 `model` 精确恢复正文，`main.typ` 仅提供 preamble 与兜底；外部 `.typ` 或旧 `.typz` 继续走 `parseTypstToModel` best-effort 解析。`SidecarData` 新增 `model?: unknown`。
- **构建磁盘守卫** `scripts/build-guard.mjs`：`npm run build` 前（`prebuild`）自动清理 `C:\typdoc-target\release\build\typdoc` 过期哈希目录（默认仅保留最新一份），并检查目标盘可用空间，低于 `TYPDOC_MIN_FREE_MB`（默认 1500MB）直接报错中止构建；支持 `TYPDOC_SKIP_GUARD=1` / `TYPDOC_KEEP_BUILD_DIRS`。
- **测试**：`verify-core.mjs` 扩至 21/21（新增全量转义往返、行首 `1.`、函数形式标记、字符串字面量转义、多行/嵌套/字符串内括号/块注释平衡扫描、边界文档连续两次保存稳定、未知节点降级不抛错、双路径恢复、构建守卫静态约束）；`cargo test` 11/11（新增逐字符 + 组合转义文本真实 Typst 编译校验）。

### Changed
- **全量转义**：`escapeTypstText` 改为转义 `\ # $ * _ < > @ ~ [ ] = + - /` 与反引号，并处理行首 `1.`；`escapeTypstString`/`unescapeTypstString` 支持 `\n`/`\t`/`\"`/`\\` 往返。
- **函数形式内联标记**：加粗/斜体序列化为 `#strong[…]` / `#emph[…]`（词中部分加粗不再因 `*…*` 被当字面量而丢标记）；反解析兼容函数形式与旧版 `*…*` / `_…_`。
- **序列化绝不抛错**：`serializeModelToTypst` 对每个块 `try/catch`，未知节点降级为转义文本，异常节点不中断整篇保存；`scanBalancedBlock` 跳过整行 `//` 与 `/* … */` 块注释。
- 版本号统一为 `0.1.3`（`package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json`、`APP_VERSION`、安装包文件名）。

## 0.1.2 (2026-12-31)

修复轮：解决 `.typz` 保存后重开变成空白 / `unclosed delimiter`、画布露出文档级源码、Ribbon 按钮重叠，并重做 Word 式审阅/批注与核心快捷键。基线 `v0.1.1`（`24d2f7e`），不覆盖旧标签。

### Fixed
- **保存丢包与 `unclosed delimiter`**：根因是反解析 `parseTypstToModel` 的 `PREAMBLE_LINE` 只收单行，多行 `#set text(` 仅保留首行，把 `font: (...)` / `size: zh(5),` / `)` 当正文原文回显，再保存时 preamble 截断导致括号不闭合。现改用 `scanBalancedBlock` 跨行括号配对整块收集文档级指令，未闭合时截到首个空行不吞正文；`parseInline` 改 `findBalanced`/`findUnescaped` 平衡扫描，支持嵌套 `#text(...)[...]` 与反斜杠反转义；`serializeInline` 固定 mark 包裹顺序保证二次往返一致。
- **保存链路三重防线**：前端 `buildSavableSource()`（编辑器未就绪拒绝保存 → `serializeModelToTypst` → `validateTypstBalance` 括号/引号配对校验）→ Rust `typst_engine::validate_compile` 编译校验（失败提示「保存已取消：文档未通过 Typst 编译校验，原文件保持不变。」）→ 临时文件 + 原子替换写盘，`.typz` 写完 `main.typ` 立即读回比对；草稿另存为转正前同样先校验，校验失败不删草稿。保存前 `createSnapshot` 保留上一版快照；`sidecar` 为空时清理旧 `state.json`。
- **画布去除文档级源码**：文档级 `#import/#set/#let/#show` 统一进隐藏 preamble，画布只显示正文/标题/段落/列表/表格/图片/链接；新建空白只显示「未命名 N」与正文占位；外部 `.typ` 中无法建模的 `#` 指令进 `verbatimBlock` 并改为默认折叠的卡片（「高级源码块 · N 行（默认折叠，点击展开）」）。
- **Ribbon 重叠与分组**：`.w-icon-btn.small` 固定 `width:58px` 改 `width:auto; min-width:58px; flex:0 0 auto`，`.w-insert-row` 改 `flex-wrap:nowrap`，三行堆叠按钮高度 22px 装入 96px Ribbon；按 Word 分组重排插入（表格/图片/链接）/视图（导航面板/标尺/实时预览/全屏）/审阅（批注、修订开关与编辑/查看模式、全部接受/全部拒绝）；审阅状态提示移至 Ribbon 下方 26px 独立细条，可关闭且不遮挡画布。
- **右侧面板**：默认宽 280px，可拖拽调宽（220–560px，`body.col-resizing`），可手动关闭；关闭后画布自动变宽不覆盖 Ribbon。

### Added
- **Word 式审阅**：修订开启后直接打字/删除/格式修改即记录，插入为作者色下划线、删除为删除线；连续输入/删除合并为同一条修订（`collectSuggestionRuns` + `RevisionMeta.mergeOffset`）；逐条或全部接受/拒绝，接受/拒绝后模型与预览同步。
- **批注交互**：选中文字按 `Ctrl+Alt+M` 或点「新建批注」→ 右侧面板内联卡片输入（`Ctrl+Enter` 保存、`Esc` 取消）→ 保存后正文高亮 + 卡片显示作者/时间/内容；支持点击定位与删除，删除同时清除高亮；批注不写入正文 `.typ`。
- **`.typz` 修订/批注持久化**：`CommentItem`/`SuggestionItem` 新增 `anchor: {before, after}`，新增 `src/editor/sidecarMarks.ts` 纯函数（`collectMarkRanges`/`anchorForRange`/`locateAnchor`/`locateComment`/`locateSuggestion`/`planRestore`）；重开 `.typz` 按文本上下文锚点恢复插入/删除修订与批注高亮，锚点缺失时提示「批注锚点未找到，仅保留批注卡片」；纯 `.typ` 存盘提示另存 `.typz`。
- **快捷键**：`Ctrl+N/O/S/P`、`Ctrl+Z/Y(Shift+Z)`、`Ctrl+B/I/U`、`Ctrl+F/H`、`Ctrl+1/2/3`（再按一次回正文）、`Ctrl+Alt+M` 新建批注、`Ctrl+Shift+E` 切换审阅/编辑模式；不拦截 `Ctrl+C/V/X`；输入法组合态与输入框内不误触；Ribbon tooltip 与选项/帮助快捷键清单同步（Rust `get_shortcuts`）。
- **测试**：`scripts/verify-core.mjs` 扩至 20/20（新增新建文档 preamble 整块剥离与二次往返、富文本+图片+3×3 表格三次往返无 `unclosed delimiter`、空/仅标题/仅图片/仅表格边界往返、`validateTypstBalance`、sidecar 锚点恢复、v0.1.2 静态约束）；`cargo test` 10/10（新增 `save_validation_rejects_unclosed_delimiter_and_accepts_default`）。

### Changed
- 版本号统一为 `0.1.2`（`package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json`、`APP_VERSION`、安装包文件名）；不恢复自定义标题栏，保持 `decorations:true`。

## 0.1.1 (2026-12-31)

紧急修复 v0.1.0 引入的主界面布局塌陷、Ribbon 竖排与字体/编译状态矛盾，并收敛架构隐患；不新增功能，保留 `v0.1.0` 标签。

### Fixed
- **主工作区三栏恢复**：编辑视图不再渲染空的 `<main class="main">`（它与 `.editor-mount` 平分宽度导致编辑器偏到右半边、画布被挤没）；`.editor-mount` 固定 `flex:1 1 0; width:0; height:100%`；`.canvas-column` `flex:1 1 0` + `min-width:0; min-height:0`；`.side-panel` 固定列宽可折叠；导航/画布/预览各自内部滚动。
- **Ribbon 标签竖排**：`.w-tab` 补 `white-space:nowrap; flex:0 0 auto`，`.w-tab-row` `flex-wrap:nowrap` 且可横向滚动；Ribbon 分组 `flex:0 0 auto`、内部不压缩。
- **字体传递链**：新增 `src/services/fonts.ts` 与 Rust `commands/fonts.rs` 字体规范化；`list_system_fonts` 改为 Typst `FontBook` 真实字体族；`load_settings`/`save_settings` 校验 `defaultFont`，不存在的旧值回退 `DengXian` 并写回；`preambleFromSettings`/`applySettingsToPreamble`/`sanitizePreambleFonts` 与 Rust `default_typst_source` 只输出真实安装字体，回退链 `DengXian -> SimSun -> Noto Serif CJK SC`（本机可映射 `Noto Serif SC`）；字体下拉只列真实字体，选中不存在字体时提示并保持原字体。
- **编译状态矛盾**：`CompileResult` 新增 `errors` / `warnings`；`compile_preview` 仅在无 error 时 `ok=true`；前端只有无 error 才显示「✓ 成功」，有警告显示「✓ 成功（N 条警告）」并单独列出，有错误显示「✕ 失败」且保留上次成功预览；预览面板中文 SVG 正常。
- **标题栏稳定性**：`tauri.conf.json` 回退 `decorations: true` 原生标题栏；`WordTitleBar` 移除自定义窗口控制与 `data-tauri-drag-region`；原生关闭仍由 Rust `CloseRequested` 拦截并走「保存 / 不保存 / 取消」；capabilities 补 `core:window:allow-set-title`。
- **样式去污染**：删除 `global.css` 中重复的 `.word-titlebar`、`.nav-panel*` 与旧 `.ribbon-*` 规则，移除宽泛选择器 `.app-body > .main`；开始页不再叠加双份内边距。

### Changed
- 版本统一为 `0.1.1`；移除未使用的 `winreg` 依赖（`cargo check` 零警告）。
- 新增 `docs/tech-debt.md`；`verify-core.mjs` 14/14（新增字体规范化与布局结构约束断言）；`cargo test` 9/9（新增未知首选字体清理回归）。

## 0.1.0 (2026-12-31)

修复图片/表格 `.typz` 往返阻塞缺陷，并按用户提供的 6 张 Word 截图复刻开始页、开始选项卡与文件页面。

### Fixed
- **图片往返**：`#image("assets/...")` 优先反解析为 TipTap `image` 节点并保留 `relPath`；新增 Rust `read_image_asset`（路径穿越防护）与前端 `hydrateImageNodes`，重开文档与还原快照时水合 `src` 为 data URL，预览可见、不再出现源码块。
- **表格往返**：`parseTypstTable` 改为括号配对扫描，支持多行/单行简单表并重建 `table → tableRow → tableCell/tableHeader`；复杂外部表格（合并单元格、列宽数组、函数）降级 `verbatimBlock` 原样保留，不报错不丢内容。

### Added
- **开始页**：Word 左侧 72px 窄导航、新建标题与更多模板、空白文档卡片、胶囊标签/搜索/文件列。
- **开始选项卡**：完整标签行（文件/开始/插入/绘图/设计/布局/引用/邮件/审阅/视图/帮助）与剪贴板/字体/段落/样式/编辑/批注与模式分组；Fluent UI System Icons（`@fluentui/react-icons`，MIT）；样式库与选区高亮跟随；Word 式导航面板与状态栏。
- **文件页面（Backstage）**：左侧全功能栏、与开始页共享的最近列表、信息视图（位置/大小/页数/字数/修改时间与保护/检查/管理占位）、另存为/导出 PDF/导出图片（SVG）/打印/关闭入口。
- Word 式无系统装饰单标题栏（快速访问/居中搜索/窗口控制），`decorations = false`。

### Changed
- 版本统一为 0.1.0；`vite.config.ts` 设 `base: './'`；`NOTICE.md` 补齐 v0.1.0 参考项目与 Fluent MIT 声明。
- 验证：`npm run build` PASS，`verify-core.mjs` 12/12，`cargo check` PASS，`cargo test` 6/6，`npm run tauri build` PASS（NSIS + MSI）。

## 0.0.4 (2026-12-31)

默认 `.typz` + Word 式文件生命周期、表格基础、查找替换、本地版本快照、打印预览与插件入口预留。
各功能对标依据见 `docs/word-reference.md`；每一模块构建+测试通过后提交。

### Added
- **P0 默认 .typz / 暂存草稿 / 关闭询问**：新建空白文档默认 `.typz`，先写 `<app_cache_dir>/drafts/<uuid>/` 暂存草稿，窗口标题「未命名 N - TypDoc」，不进最近文件；自动保存到草稿；`onCloseRequested` 拦截 + 应用内「保存 / 不保存 / 取消」询问；异常退出后可恢复草稿；另存为默认 `.typz` 并允许 `.typ`。
- **P1 表格基础**：Ribbon「插入 → 表格」支持指定行列与首行表头，单元格编辑、增删行列、删除表格；序列化为 Typst `#table(columns: N, ..)` 并反解析自身生成表格，外部复杂表格按 `verbatimBlock` 保留；不做合并单元格/嵌套/复杂边框/表内公式。
- **P1 查找替换**：Ctrl+F / Ctrl+H 与 Ribbon 入口，查找/替换输入、上一个/下一个、替换当前、全部替换、区分大小写、匹配高亮；与导航「结果」共享查询；替换进入撤销栈。
- **P2 本地版本快照**：每次保存/自动保存生成按文档哈希分目录的明文快照（`main.typ`/`typst.toml`/`state.json`/`assets/`），版本历史时间线、行 diff、还原前自动保存当前快照；选项可开关、设上限（默认 20）、清理旧快照。
- **P3 打印预览 / 插件入口**：基于真实 Typst PDF 导出提供打印预览与系统打印入口；`PluginHost` 接口、manifest 贡献点（Ribbon 按钮/命令/设置页/状态栏项）与受限 API 文档；第一方「Git 集成」「AI 助手」仅空壳声明，不实现。
- `docs/word-reference.md`：Word 官方参考与 TypDoc 实现位置对照表。

### Changed
- 版本号统一为 0.0.4；`Settings` 新增 `autoSnapshot` / `snapshotLimit`（带 serde 默认值兼容旧配置）；`DocumentFile` 新增 `isDraft`。

## 0.0.3 修复轮 (2026-12-31)

按人工点测反馈重做编辑核心三条链路（版本号保持 0.0.3；基线为 `tag v0.0.3`）。

### Fixed
- **设置 → 文档 → 预览联动**：选项页新增「应用到当前文档」，重写当前文档 `#set text` / `#set page` 并刷新画布与预览；新建文档继续携带默认 `DengXian` / `zh(5)` / A4 2.5cm。
- **选区状态同步**：补齐 `TypstTextStyle` 的 `fontFamily`/`fontSize`/`zhArg` 属性（此前被 ProseMirror 静默丢弃），由 `selection.ts` 统一计算选区状态驱动 Ribbon 与状态栏；字号/样式/字体/加粗等控件改为受控。
- **审阅模式**：改为 Word 式可编辑修订模式；直接打字/删除即记录插入（作者色下划线）与删除（作者色删除线）修订，逐条接受/拒绝；未决插入不写入纯 `.typ`，修订存 `.typz` sidecar；查看模式仍只读。

### Added
- Git 仓库、`.gitignore`（排除 `node_modules`/`target`/构建产物/本机配置与日志，保留锁文件）、`tag v0.0.3`、`CHANGELOG.md`。
- 作者署名 `Zhou Michael`：开始页底部、关于页、安装包发布者、README 与 LICENSE 署名条款。
- `scripts/verify-core.mjs`：修订差分、序列化与 preamble 联动的本地回归断言（5/5 PASS）。

## 0.0.3 (2026-12-30)

真实图形编辑与 Typst 编译预览版本（首个完整 v0.0.3 发布，`tag v0.0.3`）。

### Added
- Word 365 风格全局骨架、四主题（浅色/深色/跟随系统/经典蓝）与渲染前防闪烁；Word「文件 → 选项」式选项页。
- TipTap / ProseMirror 图形编辑核心，Word 式 Ribbon（开始/插入/视图/审阅），中文号数 `zh()` 与 pt 字号档。
- Rust 内嵌 `typst 0.13.1` + `typst-pdf`/`typst-svg`/`typst-kit`，vendored `@preview/pointless-size:0.1.3`，离线中文编译、SVG 实时预览与 PDF 导出。
- `.typ` / `.typz` 读写（解压→编辑→重打包，Deflate/Zstd、zip-slip 防护）、原生打开/保存对话框、图片资源 `assets/` 与 `.typz` sidecar `state.json`。
- 导航三模式、批注基础版、编辑/审阅/查看模式、开始页与最近文件搜索/清空。
- `LICENSE`（BSL 1.1 + 保留署名条款占位）、`README.md`、`NOTICE.md`；NSIS + MSI 双安装包。

### Fixed
- 选项页表单行 `max-content minmax(0,1fr)` 修复改默认字体后的标签竖排与横向溢出。
- 主题持久化与渲染前脚本对齐 `%APPDATA%\com.typdoc.app\settings.json`，重启不闪浅色。

## 0.0.2 (2026-12-30)

编辑核心与真实编译器接入（随 v0.0.3 一并交付，未单独发安装包）。

### Added
- `@tiptap/core` / `@tiptap/pm` / `@tiptap/starter-kit` 与 `EditorKernel.ts` 接口预留。
- `.typ` 文档模型 ↔ 序列化/基础反解析、`verbatimBlock` 保留未知 `#` 指令。
- 后端命令层：`settings` / `fonts` / `files` / `typst_engine`；系统字体枚举（`DengXian` 等）。

## 0.0.1 (2026-12-30)

首个可安装桌面版本。

### Added
- Tauri 2 + React/TS/Vite 工程骨架（`C:\typdoc`，`CARGO_TARGET_DIR=C:\typdoc-target`）。
- 统一 `services/` 适配层（浏览器 mock / 桌面 `invoke`）、设置持久化、四主题、开始页、选项页、EditorPlaceholder。
- 中文默认 Typst 配置生成（`DengXian` 回退链、`pointless-size 0.1.3` 的 `zh(5)`、A4 2.5cm、首行缩进）。
- 后端最小命令层与 `.typz` 读写占位；NSIS + MSI 安装包。
- 新增 Git 仓库、`.gitignore` 与标签 `v0.0.3`（回溯补录基线）。
