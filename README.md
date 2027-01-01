# TypDoc

**作者：Zhou Michael**

面向 Windows 办公用户的 Typst 图形化文字处理器：目标形态类似 Word，底层使用 Typst，
界面不向普通用户暴露源码。**当前版本：v0.1.12（真机验收反馈修复：更新入口迁移 + 表布局紧凑化/窄窗口缩放 + `.docx` 入口接通）**。

> **License: Source Available, not OSI Open Source.** 源码采用 `LICENSE` 所载
> Business Source License 1.1 + 保留署名条款（占位文本，正式发布前需填写参数并复核）。
> 参考来源与许可证见 `NOTICE.md`。本仓库不打包任何商业字体文件，仅引用系统字体名。

---

## 1. v0.1.12 范围（当前 · 真机验收反馈修复）

修复轮，不新增功能。基线 `v0.1.11`（`3075271`）。**不改更新器内核、不改 docx 内核、不重做选项页、不碰字体链路**。

- **P0-1 更新入口迁移到设置/关于（应用级）**：根因是更新弹窗/静默检查/锁源全挂在 EditorPage（仅打开文档时挂载），未打开文档时不可达。修复：状态上提 App 层单一实例；「文件 → 选项」新增「**更新**」分类（当前版本号 / 检查更新按钮 / 启动自动检查开关（新设置项 `autoUpdateCheck`，默认开）/ 锁定源展示），**未打开任何文档时也可进入并操作**；编辑页「帮助 → 检查更新」保留为快捷入口，两入口共用同一弹窗与同一套检查逻辑，不复制实现；选项页其余分类与「确定/取消/应用」逐像素不变；更新弹窗仍为弹窗内源选择。
- **P0-2 表布局紧凑化 + 窄窗口缩放**：按钮由透明边框文字链改为**描边按钮容器**（图标位 + 文字，既有 token）；收紧组内/组间间距，保留组名与分隔；按钮集合与行为完全不变（v0.1.9 全集，禁用项仍禁用+说明）。窄窗口：进入页签实测各组宽度，放不下从尾部**折叠进「更多」溢出菜单**（portal 挂 body，按钮仍可达、禁用项仍带说明），有余量反向展开——**1280 / 1366 / 1024 三档由真实测量覆盖，不出现横向滚动条、不截断不重叠**；另设 1366/1280/1024 CSS 断点递减间距与字号。状态栏缩放滑块行为不变。
- **P0-3 `.docx` 入口接通（内核零改动）**：根因有三——打开对话框 filter 无 docx（`files.rs pick_document`）；`pick_save_path` 的 docx 走通用分支（filter 标签为 `DOCX`）；导出转换报告对话框渲染在 EditorPage 内而 Backstage 视图下 editor-mount 为 `display:none` → 报告不可见（用户感知「弹不出对话框」）。修复：新增 `pick_document_path` 命令（`TypDoc 文档 (*.typ/*.typz)` + `Word 文档 (*.docx)` 过滤器），前端按扩展名路由（`.docx` → 导入流程 + 报告 + 「建议另存为 .typz」提示）；保存对话框 docx 分支 filter 为 `Word 文档 (*.docx)`，**必须弹出保存对话框**选路径后直出最小 OOXML 包；转换报告对话框上提 App 层（导入/导出共用，Backstage 触发也可见）；导入失败回首页给明确错误，损坏/超大文件沿用 v0.1.11 防护。
- **特色功能开发波次固化**：`docs/roadmap.md` 新增「特色功能开发波次」小节——v0.1.13 字体嵌入设置页（截图已齐）、v0.1.14 W3-2 表设计层（截图已齐）、v0.1.15 起 W5-1 分发保真/字体嵌入内核（进条件=设置页落地）、之后依次版本历史/Git 留档、`.typstyle` 样式包+模板库、数学理科强化；应用内更新已转常驻发版纪律。本轮只固化排期，不实现任何一条。
- **测试**：verify-core **35/35**、verify-dom **395 项**（新增 P0-1/P0-2/P0-3 断言）、cargo test **27/27**；docx 内核 6 项单测、§34 更新编排、§35 docx 断言、17 组表格夹具全保留。

## 1.2 v0.1.11 范围（验收修复 + `.docx` 互操作最小闭环）

由用户真机反馈驱动的修复（阶段 A）与 W4 `.docx` 互操作最小闭环（阶段 B）。基线 `v0.1.10`（`7e95f61`）。本轮未改动任何字体链路代码，未触碰「文件 → 选项」结构，W3-2 表设计层未被提前实现（待 2 张截图），W3-3 未插队。

- **P0-1 插入 → 表格下拉被裁剪（阶段 A）**：根因是 `.w-ribbon` 的 `overflow-x:auto; overflow-y:hidden` 裁剪了绝对定位下拉；改用 `createPortal` 挂到 `document.body`（`TableMenuPortal`，`.w-portal-menu` `z-index:60`、fixed 定位、视口边界收敛、窗口 resize 自动关闭）。菜单内容（8×10 网格选择器 + 「插入表格(I)…」+ 4 项禁用）不变。
- **P0-2 表布局上下文选项卡按 Word 分组重排（阶段 A）**：原先平铺长条改为 Word 式分组（**表 / 绘图 / 行和列 / 合并 / 单元格大小 / 对齐方式 / 数据**），组内 22px 双/三行堆叠（`.w-ribbon-row.w-tl`）；按钮集合与 v0.1.9 一致（新增「绘制表格 / 橡皮擦」仅禁用占位）。
- **P1 W4 `.docx` 互操作（阶段 B，全 Rust、零新第三方依赖）**：
  - 导入：`docx_import` 解析 OOXML 子集（`word/document.xml`、`styles.xml`、`numbering.xml`、`rels`、`footnotes`、`media`）→ TipTap 文档模型（标题按 `outlineLvl`/Heading、段落、粗/斜/下划/删除/颜色/字号/高亮、有序/无序及嵌套列表、引用、代码块、表格（含 `gridSpan`/`vMerge` → colspan/rowspan、表头行）、图片（媒体写入 `assets/media/` 并生成 `image` 块 + 题注）、分页符、行内/块级公式降级、脚注、超链接）；导入结果直接进入既有 `serializeModelToTypst`/`parseTypstToModel` 幂等链，可继续编辑与保存 `.typz`。
  - 导出：`docx_export` 从模型生成最小 OOXML 包（`[Content_Types].xml`、`_rels/.rels`、`word/document.xml`、`word/styles.xml`、`word/numbering.xml`、`word/_rels/document.xml.rels`、`word/media/*`），支持中文 UTF-8 往返、标题/粗斜下划删除、列表、表格（表头/合并格）、图片与题注、脚注、分页符。
  - 转换报告：`ConversionReport`（direction `docx->model` / `model->docx`；按类别统计 converted / degraded / preserved / unsupported，逐项 issues 含位置与说明）；界面用 `DocxReportDialog` 展示，不静默丢内容（嵌入对象/不支持项降级为占位文本并进报告）。
  - 安全：ZIP 条目数上限 4096、解压总量上限、`enclosed_name()` 路径穿越拒绝、zip 炸弹/损坏文件明确报错；不依赖外部程序。
  - 入口与生命周期：文件页「打开 Word 文档（.docx）」→ 选文件 → 导入 → 进编辑页并弹出转换报告；「导出 → Word 文档（.docx）」→ 保存对话框 → 导出 → 报告对话框；`Ctrl+Shift+E` 等既有快捷键与撤销/保存/另存行为不变。
- **测试**：verify-core **35/35**（§35 docx 断言：导入模型过幂等链、Rust 安全限制、命令注册、6 项单测存在、降级纪律）、verify-dom **361 项**（表格 portal/分组/报告对话框 + 更新 + docx）、cargo test **27/27**（docx 新增 6 项：样例 1/2/3 导入、导出最小包中文往返、带 assets 图片导出、zip 炸弹/路径穿越/损坏文件拒绝）。
- **文档**：`docs/tech-debt.md`（#54 同类下拉隐患、#55 docx 子集边界）、`docs/roadmap.md`（W4 最小闭环 ✅、W3-2 仍待 2 截图）、`docs/word-reference.md`（文档互操作能力域转正）、`docs/docx-interop-assessment.md`（实现状态回填）、`docs/verify-guide.md`（v0.1.11 基线）、`CHANGELOG.md`、`NOTICE.md`。
- **发布纪律**：`updates/latest.json` 已同步指向 v0.1.11（URL 分支 `main`），随 Release 上传 NSIS + MSI + 两个 `.sig` + 清单。**端点实测（如实记录）**：发布机当前网络出口对 `raw.githubusercontent.com` 连接被重置（ECONNRESET / SSL handshake 失败），`ghproxy.net`/`ghfast.top` 域名解析失败（EAI_AGAIN/ENOTFOUND），两个端点**未能直连实测**，已记 `docs/tech-debt.md` #57；替代验证：经 GitHub API 确认 `main` 分支 `updates/latest.json` 为 0.1.11 且签名一致，经 `gh release download` 确认 Release 附件可下载且内容一致。

## 1.0 v0.1.10 范围（外围波次：应用内更新 + 国内镜像回退）

不依赖 GUI 截图的外围波次：打通应用内检查更新、多源自动回退下载、更新弹窗与自动重启安装。基线 `v0.1.9`（`723b142`）。本轮未改动任何字体链路代码，未触碰「文件 → 选项」结构，W3-2 表设计层未被提前实现（待 2 张截图）。

- **更新器接入（P0-1）**：基于 Tauri 官方 `tauri-plugin-updater`（本轮唯一新增运行时依赖）+ 静态更新清单 `updates/latest.json` 随 Release 发布；minisign 签名（私钥不进仓库，公钥写 `tauri.conf.json`）；`createUpdaterArtifacts` 自动生成安装包 `.sig`。入口：启动 3s 后静默检查（不弹窗）+「帮助 → 检查更新」。
- **多源自动回退（P0-2）**：`ghfast.top` → `ghproxy.net` → GitHub 直连；任一源成功即止，检查失败/下载/验签不过自动切换（有界重试）；镜像仅代理资产与清单，不拉仓库目录；全部失败给逐源错误 + 手动下载入口。
- **更新弹窗（P0-3）**：版本说明、**弹窗内**源选择/锁定（不写选项页）、下载进度条、「立即更新/稍后」；完成后自动重启安装；未保存修改先保存再安装。
- **测试（P0-4）**：verify-core 34/34（§34 更新编排离线断言，mock 不依赖网络）、verify-dom 326 项、cargo test 21/21。
- **文档**：`docs/roadmap.md`（外围波次完成、W3-2 待截图）、`docs/tech-debt.md`（#50–#53）、`NOTICE.md`（插件许可证与镜像服务说明）。

## 1.1 v0.1.9 范围（W3 表格进阶）

把 v0.0.4/v0.1.0 降级为「简单表 + 合并降级 verbatimBlock」的表格能力转正为 Word 对标交互面；并搭车收敛 #42/#43 校准。基线 `v0.1.8`（`7afe8d7`）。

- **表格字段真源（P0-1）**：表格（指定宽度/对齐方式/左缩进/文字环绕）、行（指定高度/最小值或固定值/允许跨页断行/在各页顶端重复）、列（宽度）、单元格（宽度/垂直对齐/替代文字/文字方向）、colspan/rowspan。合并相邻单元格**直接合并不弹窗**（文字按 Word 语义拼段）；拆分单元格**弹对话框**（列数/行数/拆分前合并，取消不写模型）；单元格内嵌套表格 2 层；列宽/行高映射 `table(columns:)/table.cell(width:)/rows:`；表头行生成 `table.header(..., repeat: false)`。序列化/反解析完整闭环：外部含表头/合并单元格的表格**可编辑还原**（不再降级 verbatimBlock），函数计算列宽等仍原样保留。
- **表格属性对话框（P0-2）**：表格/行/列/单元格/替代文字 五页签；「上一行/下一行/前一列/后一列」页内导航；确定写模型、取消不写、操作进撤销栈；边框和底纹/定位/选项(O) 子对话框禁用+「暂未实现」（留 W3-2）；入口：表布局「属性」+ 右键「表格属性(R)…」。
- **插入入口与上下文选项卡（P0-3）**：插入 → 表格下拉（8×10 网格选择器 + 「插入表格(I)…」对话框含自动调整三选一与「为新表格记忆此尺寸」（存应用设置）；绘制表格/文本转表格/Excel/快速表格禁用）；光标进表格出现「表设计」「表布局」、离开收起；表设计页签出现但禁用+说明（W3-2）；表布局实现：选择/查看网格线/属性/定向插入行列/删除单元格对话框/合并/拆分单元格/拆分表格/自动调整/高度/分布行/分布列/九宫格对齐/文字方向/重复标题行；表格内右键菜单（插入▸/删除单元格/拆分单元格/合并/边框样式禁用/文字方向/表格属性/链接/新建批注）。不做浮动迷你工具栏与第三方加载项。
- **校准收敛（P0-4）**：Rust 度量增加行首 x；标题字号/行高/段前后改为实测 CSS 变量驱动（`--td-h1/2/3-*`）；列表按 Typst 紧排校准；表格口径统一（单元格字号继承/外边距走段距变量/实测 padding）。实测：标题/列表最大偏差 **100.10px → 6.75px**，表格 **59.32px → 5.46px**（统一口径），纯文本恒定偏移 3.36px 不变（#41，W5 字体波次处理）。剩余残差如实记录 `docs/tech-debt.md` #42/#42a/#42c。
- **Typst 无对应项的降级纪律**（不硬转、不静默丢）：替代文字/跨页断行/文字环绕/文字方向仅随 `.typz` state.json 保存；`rows` 行高 min/fixed 在 `.typ` 中同为固定高度；fr/% 列宽往返记为 auto。逐项见 tech-debt #42b。
- **文档**：`docs/word-reference.md`（表格能力域）、`docs/roadmap.md`（W3-1 完成、新增 W3-2/W5 与字体嵌入设置页占位）、`docs/verify-guide.md`（17 组夹具与新校准实测表）、`docs/tech-debt.md`（#46–#49）。
- **测试**：verify-core 33/33（新增 §33 表格纯模型变换与字段往返）、verify-dom 310 项、cargo test 20/20；NSIS + MSI 重新打包（见第 6 节）。
- **未触碰**：字体链路（FontBook/字体解析/defaultFont/preamble 清理）与「文件 → 选项」页面结构（字体嵌入设置页待截图后单独出提示词）。

## 1.0 v0.1.8 范围（地基版）

不加新功能、不改 `.typz` 格式与 UI 视觉，只还债：往返保真 + 自动化回归 + 测量驱动布局。基线 `v0.1.7`（`2dfe13a`）。

- **往返保真加固**：幂等矩阵 13 类样本（`tests/fixtures/`）覆盖空文档/默认空白/中英混排/多级标题/3 层嵌套列表/空单元格表格/图片题注/行内与块级公式/脚注链接/特殊字符全集/marks/目录分页/空标题；修复 3 处缺陷（hardBreak 丢反斜杠、嵌套列表压平、textStyle 多属性漂移与非法 `zh:`）。
- **自动化回归体系**：`npm run verify:all` 一条命令串行跑 build → verify-core → verify-dom → cargo check → cargo test --release；`npm run fixtures:gen` 生成夹具；`docs/verify-guide.md` 记录断言位置与校准方法；verify-dom 增至 228 项。
- **测量驱动布局**：`compile_pages` 同一次编译提取第 1 页文字基线/字号 → `extractLayoutMetrics`/`buildLayoutCssVars` → 编辑态 `.paper` 注入 11 个 `--td-*` CSS 变量（行高/段前后/页面宽高/四边页边距/页容量/基线网格），带 v0.1.7 常量回退；编译失败回退常量不塌陷；编辑态仍为单层 HTML，无任何渲染层。
- **实测结论（诚实降级）**：纯文本行距 14.05pt/段后 5.77pt 精确对齐（偏差 <0.05px），绝对基线恒定偏移 3.36px；标题/列表最大 100.10px、表格 ≥10.69px 未达 1px（见 `docs/tech-debt.md` #41–#45）；精确排版以「分页预览」为准。
- **文档**：新增 `docs/verify-guide.md`、`docs/word-reference.md`；更新 `docs/roadmap.md`（W1/W2 台账）、`docs/tech-debt.md`（#41–#45）。
- **测试**：verify-core 32/32、verify-dom 228、cargo test 20/20；NSIS + MSI 重新打包（见第 6 节）。

## 1.1 v0.1.7 范围（止血版）

只修 v0.1.6 暴露的三个缺陷，不新增功能、不改 UI 视觉、不改 `.typz` 格式；基线 `v0.1.6`（`79e953c`）。

- **P0-1 彻底删除底图叠影**：编辑态永远单层 HTML（TipTap），不渲染任何真实排版层；`PageRenderLayer` 仅用于「分页预览」互斥只读视图（可滚动/缩放、不可编辑、有「返回编辑」入口）；视图页签只保留「分页预览 / 关闭」两项并移除透明度滑块；顶部细条改为「真实排版校准 · N 页 · Xms」。
- **P0-2 重复标题 / 重复正文**：模型层顶层标题节点恒为 1（单一真源：有 `state.json.model` 时以 model 为准，`main.typ` 只提供 preamble 与兜底解析）；画布第二份标题来自底图叠影，随 P0-1 移除；新增四条链路断言防回归。
- **P0-3 清除测试内容残留**：`Z1/Z2/W1/W2` 测试表格来自历史验收保存的 `D://User//Documents//未命名 4.typz`（其 `main.typ` 与 `state.json.model`）及其临时工作目录；默认模板/草稿目录/构建产物无残留；新建空白文档严格只有「未命名 N」标题与正文占位；新增断言（序列化不含残留关键词、顶层无 table、新建画布 DOM 无 `<table>`）。
- **保留的 v0.1.6 成果**：`compile_pages` 单次编译复用（逐页 SVG + 编译结果预览 + 诊断同源）、导航页面真实 SVG 缩略图与跳页、右侧「编译结果」面板、光标页估算与状态栏「第 X/Y 页」、编译失败保留上次成功渲染。
- **测试**：`verify-core.mjs` 29/29、`verify-dom.mjs` 193 项、`cargo test --release` 19/19；构建产物 NSIS + MSI（见第 6 节）。

## 1.1 v0.1.6 范围

主题双跟随系统 + Word 截图 UI 复刻 + 阶段 B 收尾 + roadmap；基线 `v0.1.5`（`b3d2c6a`）。

- **主题「皮肤 × 模式」**：皮肤（内置/液态玻璃/经典蓝手动预设）× 模式（浅色/深色/跟随系统）；两套跟随系统「跟随系统（内置）」「跟随系统（液态玻璃）」实时响应 Windows 深浅色，重启保持且首帧不闪；旧设置 `light/dark/auto/classic-blue/glass-light/glass-dark` 自动迁移。
- **开始 → 样式库**：主行 正文/无间隔/标题1/标题2/标题/副标题；展开菜单 不明显强调/强调/明显强调/要点/引用/明显引用 + 不明显参考/明显参考/书籍标题/列表段落 + 创建样式(S)/清除格式(C)/应用样式(A)…；自定义样式写入 `#let typdoc-styles` 随文档保存。
- **插入 → 页眉和页脚 / 文本框 / 目录**：页眉页脚 4 预设（空白/空白三栏/边线型/简单编号）+ 编辑/删除 + 首页不同/奇偶页不同；文本框 简单/横排/竖排 + 双击编辑；目录 自动目录1/自动目录2/自定义/删除。未实现预设（奥斯汀/花丝/怀旧等）禁用并标注「暂未实现」。
- **布局 → 页面设置（四页签对话框）**：页边距/纸张/布局/文档网格 + 实时预览 + 设为默认值；生效项进 `#set page(...)`，Typst 无对应项（网格/垂直对齐/行号/边框/纸张来源）明示仅保存偏好或禁用。
- **引用 → 交叉引用**：标题（`@h-N`）与图表题注（`@fig-N`）引用、见上/见下前缀、编号分隔符；标题文本/页码选项禁用并说明。
- **阶段 B 收尾**：单次 `compilePages` 编译复用（逐页渲染 + 编译结果预览 + 诊断同源）；光标页估算原型；四边边距校准。
- **低风险技术债**：旧纸张名归一化、单实例早到事件兜底、`state.json` 与手工改 `main.typ` 冲突提示。
- **文档**：`docs/roadmap.md`、`docs/docx-interop-assessment.md`（下一轮优先 `.docx ↔ .typz/.typ` 最小闭环设计）、`docs/stage-b-prototype.md` §4、`docs/tech-debt.md` #28–#35、`docs/ui-borrowing.md` §4、`docs/word-feature-coverage.md` v0.1.6 覆盖表。
- **GitHub 自动化**：`v0.1.5` Release 已补建；`v0.1.6` 自动打 tag / push / Release 并附 NSIS + MSI 安装包（见第 6 节）。

## 1.1 v0.1.5 范围

承接 [`docs/architecture-plan.md`](docs/architecture-plan.md) 的 A/B/C 路线；功能覆盖见 [`docs/word-feature-coverage.md`](docs/word-feature-coverage.md)，阶段 B 原型见 [`docs/stage-b-prototype.md`](docs/stage-b-prototype.md)，玻璃 token 见 [`docs/ui-borrowing.md`](docs/ui-borrowing.md)。基线 `v0.1.4`。

- **阶段 B 真实 Typst 渲染原型**：`compile_pages` 逐页输出真实 SVG 与页面 pt 几何；真实排版仅通过独立只读「分页预览」查看（与编辑态互斥；早期叠加渲染方案已于 v0.1.7 移除）；编辑纸张尺寸与边距按真实页面校准；编译失败保留上次成功渲染；导航页面页签显示真实 SVG 缩略图。右侧「编译结果」面板保留不删。
- **液态玻璃双色皮肤**：主题新增「液态玻璃·浅色 / 深色」，半透明表面 + `backdrop-filter` 模糊 + 高光描边 + 柔和阴影；与浅色/深色/跟随系统/经典蓝并存，重启首帧不闪。
- **功能点亮（低风险）**：图片宽/题注/粘贴上传、链接对话框、行内公式、脚注、目录、分页符、交叉引用（标题标签）、参考文献基础；5 套文档主题预设；纸张/方向/页边距/分栏/首行缩进/段距布局映射；网格、缩略图、缩放按钮；静态帮助/快捷键/文档/反馈；第三方加载项仅留禁用入口。
- **单实例热双击**：应用已运行时双击 `.typz/.typ` 转发到已有窗口直达编辑页并聚焦；坏文件回首页提示。
- **测试**：`verify-core` 23/23、`verify-dom` 107 项、`cargo test` 16/16。

## 1.1 v0.1.4 范围

先输出方案再动手：架构纠偏见 [`docs/architecture-plan.md`](docs/architecture-plan.md)，UI 借鉴见 [`docs/ui-borrowing.md`](docs/ui-borrowing.md)，按钮审计见 [`docs/button-audit.md`](docs/button-audit.md)。基线 `v0.1.3`。

- **草稿弹窗不再反复**：「稍后处理」写入 `dismissed` 标记持久忽略，不再每次启动重复弹同一草稿；正常离开/保存/不保存都会清理对应草稿；新增「选项 → 保存 → 草稿管理」（恢复 / 单删 / 清空历史草稿 / 刷新）。
- **双击 `.typz/.typ` 直达编辑页**：启动参数解析 + `take_startup_file` 命令 + `bundle.fileAssociations` 注册；前端启动取到路径直接 `openDocument` 进编辑页，失败才回首页提示；草稿恢复框只在首页出现，绝不覆盖双击打开的文档。
- **审阅/批注右栏实时**：修订列表由编辑器文档的 `typdocSuggestion` 标记在每次 `docChanged` 时实时派生（`mergeSuggestions`），修复 TipTap `onTransaction` 读不到追加事务 meta 导致的「正文有修订但右栏为空」；同步修复 v0.1.2 搬运时把快捷键 `useEffect` 塞进 `deleteComment` 函数体的严重错位；审阅卡片可点击定位正文，进入审阅模式自动切到「审阅」页签。
- **按钮审计**：未实现 Ribbon 按钮（下标/上标/文本效果/字符边框/多级列表/排序/编辑标记/行距/段落边框/更改大小写/无间隔/副标题/共享）、开始页「更多模板/收藏夹/与我共享」、文件页「从模板新建/导出」统一禁用 + 「尚未实现」tooltip；底纹注明以突出显示实现；占位标签页移除假动作。
- **清理**：删除 `Sidebar.tsx` 与 `.sidebar/.brand/.nav-item/.sidebar-footer` 死样式；`View` 类型迁入 `WordStartNav.tsx`。
- **测试**：`verify-core.mjs` 22/22；新增 `scripts/verify-dom.mjs` 组件级渲染检查 58 项断言；`cargo test` 13/13。

## 1.2 v0.1.3 范围

先读参考实现再收敛（对照见 [`docs/architecture-borrowing.md`](docs/architecture-borrowing.md)），回归保留 v0.1.2 全部修复。基线 `v0.1.2`。

- **序列化收敛**：`escapeTypstText` 全量转义 `\ # $ * _ < > @ ~ [ ] = + - /` 及反引号，并处理行首 `1.`；字符串字面量转义换行/制表符/引号/反斜杠；加粗/斜体改为 `#strong[…]`/`#emph[…]` 函数形式（词中标记安全），解析兼容旧 `*…*`/`_…_`；`serializeModelToTypst` 逐块 `try/catch`，未知节点降级为转义文本，绝不因单节点异常中断保存；`scanBalancedBlock` 跳过 `//` 与 `/* */` 注释。
- **双路径恢复**：`.typz` 保存时 `state.json` 附带 `model` 快照，`restoreModelFromSidecar()` 优先精确恢复正文（`main.typ` 仅提供 preamble 与兜底）；外部 `.typ` 或旧 `.typz` 走 `parseTypstToModel` best-effort 解析。
- **编译错误处理保持**：`errors`/`warnings` 分离，有 error 不显示成功、保留上次成功预览，不阻塞编辑与保存；保存链路仍为前端括号校验 → Rust 编译校验 → 临时文件原子替换 + 写后读回比对。
- **构建磁盘纪律**：`prebuild` 自动运行 `scripts/build-guard.mjs`（清理过期 `release/build/typdoc/<hash>` 仅留最新、检查可用空间低于阈值报错中止）；不再用 `node_modules` 目录联接（会导致 Tauri CLI 原生模块解析失败）。
- **测试**：`verify-core.mjs` 21/21、`cargo test` 11/11。

## 1.3 v0.1.2 修复轮范围

基线 `v0.1.1`（commit `24d2f7e`）；只修复缺陷并重做审阅/批注交互，不新增 Word 功能大类。已打新标签 `v0.1.2`，不覆盖 `v0.1.1`。

- **P0-1 保存丢包 / `unclosed delimiter`**：根因是反解析时 `PREAMBLE_LINE` 只抓单行，多行 `#set text(` 被截断，剩余参数行被当作正文原文回显，再保存时 preamble 缺右括号。修复：`scanBalancedBlock` 跨行括号配对收集文档级指令（未闭合时截到首个空行不吞正文）；`parseInline` 改平衡扫描支持嵌套 `#text(...)[...]` 与转义；`serializeInline` 固定 mark 顺序保证二次往返一致。保存链路：前端 `buildSavableSource()`（编辑器未就绪取消保存 → 序列化 → `validateTypstBalance` 括号/引号配对）→ Rust `validate_compile` 编译校验 → 临时文件原子替换 + `.typz` 写后读回比对；草稿另存先校验再转正；保存前保留上一版快照，无 sidecar 时删旧 `state.json`。
- **P0-2 画布去除文档级源码**：`#import/#set/#let/#show` 统一存隐藏 preamble，画布只显示正文/标题/段落/列表/表格/图片/链接；新建空白只显示「未命名 N」与正文占位；外部 `.typ` 无法建模的 `#` 指令进默认折叠的「高级源码块」卡片，不裸露。
- **P0-3 Ribbon / 布局**：按钮 `white-space:nowrap; flex:0 0 auto; width:auto; min-width`，插入行 `flex-wrap:nowrap`，堆叠按钮 22px；按 Word 分组整理插入/视图/审阅；审阅提示改为 Ribbon 下方 26px 独立细条可关闭；右侧预览/批注面板默认 280px，可拖拽（220–560）可关闭；保持 `decorations:true`。
- **P1-1 Word 式审阅与批注**：修订开启后打字/删除/格式修改即记录（插入作者色下划线、删除删除线），连续输入/删除合并为一条修订，逐条或全部接受/拒绝；批注选中文字 `Ctrl+Alt+M` 新建 → 右侧内联卡片输入（`Ctrl+Enter` 保存、`Esc` 取消）→ 高亮 + 卡片（作者/时间/内容）→ 定位/删除；批注与修订分离；未决修订/批注/锚点存 `.typz` `state.json`，重开按文本上下文锚点恢复；纯 `.typ` 提示另存。
- **P1-2 快捷键**：`Ctrl+N/O/S/P`、`Ctrl+Z/Y(Shift+Z)`、`Ctrl+B/I/U`、`Ctrl+F/H`、`Ctrl+1/2/3`（再按一次回正文）、`Ctrl+Alt+M` 新建批注、`Ctrl+Shift+E` 切换审阅/编辑；不拦截 `Ctrl+C/V/X`；输入法组合态与输入框内不误触；Ribbon tooltip 与快捷键清单（选项/帮助、Rust `get_shortcuts`）同步。
- **回归**：`verify-core.mjs` 20/20；`cargo test` 10/10。

## 1.4 v0.1.1 紧急修复范围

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

**构建磁盘纪律（v0.1.3）**：`npm run build` 前会自动运行 `scripts/build-guard.mjs`（`prebuild` 钩子）：
清理 `C:\typdoc-target\release\build\typdoc` 下过期哈希目录（默认只保留最新一份，每份约 200–300MB），
并检查目标盘可用空间，低于 `TYPDOC_MIN_FREE_MB`（默认 1500MB）直接报错中止，避免再次把 C 盘写满。
建议把 `CARGO_TARGET_DIR` 放在空间充足的分区（如 `D:\typdoc-target`）；不要用 `node_modules` 目录联接来省空间
（Tauri CLI 解析原生模块会失败）。手动清理可执行：

```powershell
# 仅保留 release\build\typdoc 下最新一份哈希目录；其余可手动删除
Get-ChildItem "C:\typdoc-target\release\build\typdoc" -Directory | Sort-Object LastWriteTime -Descending | Select-Object -Skip 1 | Remove-Item -Recurse -Force
# 可重新下载的缓存（删后首次构建会重新下载/解压，不影响源码与产物）
Remove-Item "$env:LOCALAPPDATA\npm-cache\_cacache" -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item "$env:USERPROFILE\.cargo\registry\cache" -Recurse -Force -ErrorAction SilentlyContinue
```

应用配置目录：`%APPDATA%\com.typdoc.app\`（`settings.json`、`recent_files.json`）；
暂存草稿位于 `<app_cache_dir>\drafts\<uuid>\`；本地版本快照位于 `<app_data_dir>\snapshots\<hash>\`；
另存为对话框默认打开系统「文档」目录且默认 `.typz`。

---

## 6. 构建与验收命令结果（v0.1.12）

| 命令 | 结果 |
|---|---|
| `npm run verify:all` | **PASS，5 阶段**（build → verify-core → verify-dom → cargo check → cargo test --release，约 38–48s） |
| `npm run build` | PASS（prebuild 磁盘守卫 + tsc --noEmit + vite build） |
| `node scripts/verify-core.mjs` | PASS，**35/35 小节**（v0.1.9 §33 表格、v0.1.10 §34 更新编排、v0.1.11 §35 docx 互操作；保留 §30 幂等矩阵 17 样本、§31 布局度量、§32 文档台账等全部既有断言） |
| `node scripts/verify-dom.mjs` | PASS，**395 项断言**（v0.1.12 新增 34 项：更新入口应用级、选项更新分类、docx filter 与扩展名路由、转换报告上提、表布局折叠与 1366/1280/1024 断点） |
| `cd src-tauri && cargo check` | PASS |
| `cd src-tauri && cargo test --release` | PASS，**27/27**（docx 新增 6 项：样例 1/2/3 导入、最小包中文往返、带 assets 图片导出、zip 炸弹/路径穿越/损坏拒绝） |
| `node scripts/measure-layout.mjs` | 校准实测：纯文本行距 14.05pt(=18.73px)/段后 5.77pt 精确对齐，绝对基线偏移 3.36px；标题/列表 6.75px、表格 5.46px（如实记录 tech-debt #41–#45） |
| `npm run fixtures:gen` | 生成 17 组 `tests/fixtures/<name>.typ` + `.expected.typ` |
| `npm run tauri build` | PASS，NSIS + MSI 双包 + 两个 `.sig`（release 编译 23.38s） |

`tauri.conf.json`：`productName = "TypDoc"`、窗口标题 `TypDoc`、`version = "0.1.12"`、
`decorations = true`（原生标题栏）、`bundle.targets = ["nsis", "msi"]`、
`bundle.fileAssociations` 注册 `.typz`/`.typ`；`plugins.updater.endpoints` 使用 `main` 分支的 `updates/latest.json`。
输出路径由 `CARGO_TARGET_DIR=C:\typdoc-target` 决定：

| 产物 | 路径 | 大小 |
|---|---|---|
| 免安装正式版 | `C:\typdoc-target\release\typdoc.exe` | — |
| **NSIS 安装包** | `C:\typdoc-target\release\bundle\nsis\TypDoc_0.1.12_x64-setup.exe` | 14.89 MiB（15,608,603 B） |
| **NSIS 更新签名** | 同目录 `TypDoc_0.1.12_x64-setup.exe.sig` | 436 B |
| **MSI 安装包** | `C:\typdoc-target\release\bundle\msi\TypDoc_0.1.12_x64_en-US.msi` | 21.50 MiB（22,540,288 B） |
| **MSI 更新签名** | 同目录 `TypDoc_0.1.12_x64_en-US.msi.sig` | 436 B |

> 正式版冒烟：冷启动 1 进程、`Responding=True`、标题 `TypDoc`（8s 内窗口就绪，启动 3s 后静默更新检查不阻塞）；
> 带 `typdoc_smoke_112.typ` 参数冷启动标题 `typdoc_smoke_112.typ - TypDoc`；
> 已运行时二次启动 `typdoc_smoke_112b.typ` → 仍只有 1 个进程（PID 不变），已有窗口切换到新文件标题（单实例转发生效）。
> GitHub Release：`v0.1.12` 新 tag 上传 NSIS + MSI + 两个 `.sig` + `updates/latest.json`（5 个资产，不覆盖旧 tag/release）；
> 下载页：<https://github.com/MichaelZhouZ-studio/typdoc/releases>。
> 端点实测（v0.1.12 复测，tech-debt #57 结论）：**raw 直连已恢复可达**（HTTP 200；本机 curl/schannel 需 `--ssl-no-revoke`，PowerShell 系统栈直通）；
> `refs/heads/main` 路径已返回 **0.1.12** 且签名与本地一致；`/main/` 短路径暂为 CDN 边缘缓存滞后（仍返回 0.1.11，查询参数无法绕过该边缘节点缓存，等待过期即可）；
> `ghproxy.net`/`ghfast.top` 本机 DNS 解析失败 + 代理 CONNECT 502，两个镜像仍不可达（与 #51 一致）。另有 GitHub API 核对 main 分支清单为 0.1.12 且签名一致。
> 构建后磁盘：C 盘约 31GB 可用、D 盘约 3.8GB 可用；`prebuild` 磁盘守卫生效。

---

## 7. 目录结构

```text
C:\typdoc\
├── LICENSE / README.md / NOTICE.md
├── index.html                      # 渲染前主题预应用（防闪烁）
├── src/
│   ├── App.tsx / main.tsx
│   ├── pages/                      # StartPage / BackstagePage / SettingsPage / EditorPage
│   ├── components/                 # WordTitleBar / WordStartNav / RecentFilesList / FluentIcons / Dialogs / Ribbon / EditorSidePanels / TableDialogs / UpdateDialog / DocxReportDialog
│   ├── editor/                     # EditorKernel / extensions / typstModel / sidecarMarks / selection / tableModel / tableOps / pageGeometry
│   ├── theme/  i18n/  styles/  services/
└── src-tauri/
    ├── tauri.conf.json  capabilities/  icons/
    ├── resources/pointless-size/   # vendored 0.1.3（离线编译）
    └── src/
        ├── lib.rs / main.rs / models.rs / state.rs
        └── commands/               # settings / fonts / files / drafts / snapshots / typst_engine / updater / docx
```

---

## 8. 已知限制与风险

- **v0.1.12 新增**：① 表布局窄窗口收缩采用「进入页签实测 + resize 折叠」策略，首次进入有一帧全展开后折叠；字体加载晚于测量时宽度缓存可能略偏（有 300ms 复测兜底）（tech-debt #59）。② 选项「更新」区当前只展示锁定源，锁定的持久化仍在弹窗会话内、未写入设置（tech-debt #58）。③ `.docx` 导入路由按扩展名判定；导入产物为未保存新文档（path 空），另存为 `.typz` 前关闭走草稿/询问纪律（tech-debt #60）。④ 更新器内核（`updaterSources.ts`/`commands/updater.rs`）、docx 内核（`docx.rs`/`ConversionReport`）本轮零改动。
- 表格 v0.1.9 起支持合并/拆分/嵌套/列宽行高/表格属性等完整交互，但**表设计层（样式画廊/边框底纹/边框刷/绘制表格/排序/转换为文本/公式 fx）留 W3-2（截图已齐，v0.1.14 可做）**；替代文字/跨页断行/文字环绕/文字方向仅随 `.typz` 保存（Typst 无对应项）；`rows` 行高 min/fixed 在 `.typ` 中同为固定高度；fr/% 列宽往返记为 auto。
  脚注、目录、交叉引用、多栏布局、模板商店、云同步、登录、多人协作均在范围外。
- 外部 `.typ` 为**基础反解析**：已识别标题、段落、列表、表格（含表头/合并/列宽行高）、`*strong*`/`_em_`/`#link`/`#text` 等；
  其他 `#` 指令与公式（含函数计算列宽的表格）以 `verbatimBlock` 原样保留，不作结构化编辑。
- 审阅模式为 Word 式可编辑修订：直接打字/删除即记录插入（作者色下划线）与删除（作者色删除线），
  连续输入/删除合并为一条修订；在右侧「审阅」栏逐条或全部接受/拒绝；查看模式只读。
  未决插入不写入纯 `.typ`，修订存 `.typz` sidecar；重开时按文本上下文锚点恢复，锚点无法唯一匹配时
  批注退化为仅保留卡片并提示，修订可能不恢复标记（v0.1.2 限制）。
- `.typz` 重新打包使用 Deflate；可读入 Zstandard 压缩条目（zip crate 不提供 zstd 写入）。
- 导航「页面」页签显示真实排版 SVG 缩略图（最多前 12 页，可点击跳页）；超出前 12 页的缩略图回退为页码占位。
- 批注/建议/锚点仅在 `.typz` 完整支持；纯 `.typ` 保存会提示另存为 `.typz`。
- v0.1.3 起 `.typz` 的 `state.json` 会附带 `model`（正文 JSON 快照）用于精确恢复，`main.typ` 仍是唯一可互操作的正文来源；
  外部工具手工改写 `main.typ` 后重开 TypDoc 自己保存的 `.typz` 时，会优先恢复 `state.json` 中的模型而不是手工改动。
- 双击 `.typz` 文件关联启动先到首页：v0.1.3 未做一次性补丁，记入 `docs/tech-debt.md` 后续统一处理。
- v0.1.0 已按用户提供的 6 张 Word 截图复刻开始页/开始选项卡/文件页面与 Fluent 图标；
  控件布局与顺序已对齐，像素级细节仍以人工点测为准。
- 开始选项卡的「绘图 / 设计 / 布局 / 引用 / 邮件 / 帮助」仅保留标签入口与占位；
  下标/上标、文本效果、字符边框、段落排序/底纹/边框为入口提示，尚未实现对应 Typst 序列化。
- 剪贴板大按钮受 WebView2 权限限制时，仍可用 Ctrl+C / Ctrl+X / Ctrl+V 完成编辑。
- v0.1.9 起编辑态按真实 Typst 度量校准行高/段距/标题层级/列表紧排/表格行距（标题/列表最大偏差 6.75px、表格 5.46px，较 v0.1.8 大幅收敛），但跨引擎存在约 3.36px 恒定绝对基线偏移与字体半行距近似残差，不承诺 1px 对齐；精确排版请切到「视图 → 分页预览」，详见 `docs/verify-guide.md` §4.3 与 `docs/tech-debt.md` #41–#45。
- v0.1.10 起内置应用内更新（`tauri-plugin-updater` + minisign 验签）：更新清单为静态 JSON 入库（`updates/latest.json`），每次发版需在构建后取 `.sig` 回填清单再发布——漏更新会导致旧版检查不到新版（流程依赖，记 tech-debt #50）；镜像 `ghfast.top`/`ghproxy.net` 为第三方公共服务，可用性不受本项目控制（失败自动回退直连，记 #51）；更新签名私钥存发布者本机仓库外位置（#52）。
- 更新源锁定保存在弹窗会话内（不持久化到选项页）；启动静默检查失败静默忽略，手动「检查更新」失败才展示逐源错误。
- v0.1.11 起提供 `.docx` 互操作最小闭环（导入 OOXML 子集 → 模型、模型 → 最小 OOXML 包、转换报告），**不承诺 100% 保真**：批注/修订/域/宏/SmartArt/图表/文本框/EMF·WMF 等不支持或降级为占位文本并在报告中逐项列出；不引入 pandoc 等外部程序；导出不写页眉页脚/分节（后续增强，记 tech-debt #55）。

---

## 8.1 v0.1.7 编辑态与分页预览边界

- 编辑态（TipTap/HTML）与导出态（Typst）是两套排版引擎，允许存在微小差异，但不允许结构性错位；编辑态不叠加任何真实渲染层（含低透明度底图/ghost 层）。
- 精确排版只能通过「视图 → 分页预览」的独立只读视图查看；分页预览与编辑态互斥，进入后不可编辑，可滚动/缩放，有「返回编辑」入口。
- 阶段 B 早期「底图叠影」方案已架构性废弃（两套排版引擎不同源，无法对齐）；v0.1.8 将做「测量驱动布局」，把 `compile_pages` 的真实页面几何反向注入 CSS 变量逼近 Typst 输出。

---

## 9. 人工验收步骤（建议顺序）

### v0.1.12 人工验收（真机验收反馈修复，按 G1–G9 顺序；**全部待用户补验**，本轮仅自动化验证 + 进程级冒烟）

G1. `npm run verify:all` 一条命令全绿；用例数：verify-core 35/35、verify-dom 395 项、cargo test 27/27。
G2. **不打开任何文档** → 文件 → 选项 → 「更新」分类：当前版本号、检查更新按钮、启动自动检查开关均可用；选项页其余分类与确定/取消/应用不变。
G3. 打开文档 → 帮助 → 检查更新仍可用，与 G2 行为一致（同一弹窗）。
G4. 光标进表格 → 表布局：按钮态明确（描边按钮）、七组紧凑无重叠无空白条；**全屏 → 缩小到 1280/1366/1024 均不出现横向滚动条、文字不截断不重叠**；再缩窄时分组收进「更多」溢出菜单且按钮仍可达、禁用项仍带说明。
G5. 打开页/打开对话框选 `.docx` → 导入 → 转换报告对话框出现 → 「建议另存为 .typz」提示出现。
G6. 文件 → 导出 Word(.docx) → **弹出保存对话框**（filter「Word 文档 (*.docx)」）→ 选路径确认 → 转换报告出现（从 Backstage 触发也可见）→ Word/WPS 打开正常、中文正常。
G7. 坏文件/超大 `.docx` 给明确错误、不崩溃、不污染现有文档。
G8. 帮助 → 检查更新能发现 v0.1.12（验证清单已同步，闭环未断）；选项 → 更新 → 检查更新同样能发现。
G9. GitHub Release `v0.1.12` 带 NSIS + MSI + 两个 `.sig` + `updates/latest.json`（指向 0.1.12、URL 分支为 `main`）。

### v0.1.11 人工验收（验收修复 + `.docx` 互操作，按 F1–F9 顺序；**全部待用户补验**，本轮仅自动化验证）

F1. `npm run verify:all` 一条命令全绿；用例数：verify-core 35/35、verify-dom 361 项、cargo test 27/27。
F2. 新建文档 → 插入 → 表格下拉：网格选择器完整显示（不被 Ribbon 截断）、悬停高亮、点击插入；「插入表格(I)…」打开对话框并生效；按 Esc 或点击外部关闭；调小/调大窗口时菜单自动收起且不残留。
F3. 光标进表格 → 表布局上下文选项卡：按 **表 / 绘图 / 行和列 / 合并 / 单元格大小 / 对齐方式 / 数据** 分组显示，组内为双/三行紧凑堆叠而非一条平铺长条；按钮文案不叠字、不溢出；v0.1.9 全部表格操作（插入行列、删除单元格、合并、拆分、分布、对齐、文字方向、重复标题行、查看网格线、属性）仍可用。
F4. 用一份含标题、粗/斜体/下划线、有序/无序（含嵌套）列表、表格、合并单元格、图片、脚注的 `.docx`：文件 → 打开 Word 文档（.docx）→ 选文件 → 进入编辑页，正文结构基本还原，弹出转换报告。
F5. 导入后继续编辑 → 保存 `.typz` → 关闭重开 → 内容不丢；切「视图 → 分页预览」Typst 真实排版编译通过、无 `unclosed delimiter` 类错误。
F6. 「文件 → 导出 → Word 文档（.docx）」→ 选路径导出 → 用 Word/WPS 打开：中文无乱码，标题层级、粗/斜/下划、列表、表格（含表头/合并格）、图片与题注基本正确。
F7. 转换报告对话框：逐项列出 converted / degraded / unsupported 与原因（如嵌入对象已降级为占位文本），可关闭；不出现静默丢内容。
F8. 选一个损坏/非 docx 文件导入 → 明确报错「不是有效的 .docx」且不崩溃、不影响当前文档；超大/异常压缩包被拒绝（zip 炸弹/路径穿越防护）。
F9. GitHub Release `v0.1.11` 存在且带 NSIS + MSI + 两个安装包 `.sig` + `updates/latest.json`（指向 0.1.11、URL 分支为 `main`）；安装 v0.1.10 后「帮助 → 检查更新」可检测到 0.1.11。

### v0.1.8 人工验收（地基版，按 B1–B9 顺序）

B1. `npm run verify:all` 一条命令全绿；用例数：verify-core 32/32、verify-dom 228 项、cargo test 20/20。
B2. 打开一份长中文文档，编辑态行距/段距/分页位置与「分页预览」逐行对照：纯文本行距/段距肉眼一致（实测相对偏差 <0.05px；存在约 3.4px 整体偏移）；标题/列表/表格存在已知偏差（见 `docs/verify-guide.md` §4.3，不虚假达标）。
B3. 故意输入非法 Typst 语法 → 编辑态不塌陷、不空白（`setLayoutMetrics(null)` 回退 v0.1.7 常量），仍可继续写字，诊断显示 `✕ 失败` 且保留上次成功预览。
B4. 滚动时状态栏「第 X/Y 页」与光标页估算随分页变化。
B5. UI 与 v0.1.7 逐像素叠合比对，除文字行位置外无差异（配色/圆角/阴影/图标/控件尺寸/Ribbon 分组均未改）。
B6. 分页预览仍为独立只读互斥视图，返回编辑后画面干净单层（无 `page-render-layer`）。
B7. `docs/word-reference.md` 存在且覆盖 10 个能力域（字体/段落/标题样式/页面设置/审阅/查找导航/打印页眉脚注/表格/公式/模板）。
B8. `.typz` 保存重开、审阅/批注、冷热双击单实例、主题双跟随首帧不闪、坏文件回首页提示全部回归正常。
B9. GitHub Release `v0.1.8` 存在且带 NSIS + MSI 两个安装包。

### v0.1.9 人工验收（表格进阶，按 C1–C13 顺序）

C1. `npm run verify:all` 一条命令全绿；用例数：verify-core 33/33、verify-dom 310 项、cargo test 20/20。
C2. 插入 → 表格下拉：网格选择器悬停高亮、点击插入；「插入表格(I)…」对话框改列数/行数/自动调整三项均生效；「为新表格记忆此尺寸」勾选后再次打开对话框带出记忆值（存应用设置，不进 `.typz`）。
C3. 选中相邻单元格 → 直接合并（**无弹窗**）→ 保存 `.typz` → 重开 → 结构完整、文字为多段。
C4. 选中单元格 → 表布局「拆分单元格」→ **弹出对话框**（列数/行数/拆分前合并）→ 确定后正确拆分（含扩展列）；取消不改动；操作可撤销（Ctrl+Z）。
C5. 右键「表格属性(R)…」或表布局「属性」打开表格属性：5 页签逐项改设置 → 确定生效、取消不生效；「上一行/下一行/前一列/后一列」页内导航可用；「边框和底纹(B)…」「选项(O)…」禁用且有「暂未实现」说明。
C6. 单元格内再插表格（光标进单元格 → 插入 → 表格）→ 保存 `.typz` 重开 → 嵌套层级正确；打开一份含合并单元格的外部 `.typ` → 可编辑还原（不再整体变源码块）。
C7. 光标进表格出现「表设计」「表布局」，离开收起；表布局内：选择行/列/表格、在上方/下方插入行、左侧/右侧插入列、删除单元格（四选一对话框）、合并、拆分表格、自动调整三式、分布行/列、九宫格对齐、文字方向、重复标题行、查看网格线均可用；排序/转换为文本/公式 fx 禁用有说明；表设计页签为占位说明（W3-2）。
C8. 一份含「多级标题 + 列表」的文档，编辑态与分页预览切着看：标题/列表行位置偏差明显小于 v0.1.8（实测最大 6.75px，v0.1.8 为 100.10px）。
C9. 故意输入非法 Typst 语法 → 编辑态不塌陷、不空白，仍可继续写字，诊断显示失败并保留上次成功预览。
C10. UI 与 v0.1.8 逐像素叠合：光标不在表格内时无任何视觉差异（配色/圆角/阴影/图标/控件尺寸/Ribbon 分组未改；标题/列表行位置按 C8 允许变化）；进表格后新增「表设计/表布局」两个上下文页签与表格控件属预期差异。
C11. 分页预览仍为独立只读互斥视图、返回编辑后画面干净单层；「文件 → 选项」页面结构与交互完全不变（本轮未触碰）。
C12. 审阅/批注/双击单实例/主题双跟随/`docs/word-reference.md` 回归正常。
C13. GitHub Release `v0.1.9` 存在且带 NSIS + MSI 两个安装包。

### v0.1.10 人工验收（应用内更新，按 D1–D6 顺序；**全部待用户补验**，本轮仅自动化验证）

D1. `npm run verify:all` 一条命令全绿；用例数：verify-core 34/34、verify-dom 326 项、cargo test 21/21。
D2. 「帮助 → 检查更新」→ 弹窗显示版本说明与源选择（自动/ghfast/ghproxy/直连）→ 立即更新 → 下载进度 → 完成自动重启安装 → 关于版本号为 0.1.10。
D3. 断开/屏蔽首选镜像（如 hosts 屏蔽 ghfast.top）→ 弹窗进度或状态显示已自动切到下一源并成功。
D4. 断网或全部源被屏蔽 → 弹窗展示逐源错误 + 「前往下载页」按钮，不卡死、不误报成功。
D5. 「文件 → 选项」结构不变；编辑态仍单层干净；v0.1.9 表格进阶与审阅/批注/双击/主题回归正常。
D6. GitHub Release `v0.1.10` 带 NSIS + MSI + `updates/latest.json`（更新清单）+ 安装包 `.sig` 签名文件。

### v0.1.7 人工验收（止血版，按 A1–A14 顺序）

A1. 新建空白文档 → 画布只有一份「未命名 N」，无表格、无示例文字（仅正文占位「在这里开始输入正文。」）。
A2. 输入三段中文 + 一个标题 → 画布无重叠、无错位、无双份内容。
A3. 保存 `.typz` → 关闭 → 重开 → 内容完整、无双份标题。
A4. 强杀进程 → 重启 → 恢复草稿 → 内容完整、无双份标题。
A5. 视图 → 分页预览 → 看到 Typst 真实排版（可滚动/缩放、不可编辑）→ 返回编辑 → 编辑态干净（单层）。
A6. 视图页签中不存在「底图叠影」选项与透明度滑块（仅 分页预览 / 关闭 两项）。
A7. 顶部细条文案不含「底图叠影」，形如「真实排版校准 · N 页 · Xms」。
A8. 导航「页面」页签仍有真实 SVG 缩略图，点击可跳页。
A9. 右侧「编译结果」面板仍在，显示第 1 页真实预览。
A10. 状态栏仍显示「第 X/Y 页」，滚动时光标页估算随之变化。
A11. 故意输入非法 Typst 语法 → 显示「✕ 失败」并保留上次成功渲染。
A12. UI 与 v0.1.6 逐像素对比无差异（除明确要求的文案/控件删改外；可用截图叠合比对）。
A13. 三条测试命令全绿：`verify-core` 29/29、`verify-dom` 193 项、`cargo test --release` 19/19。
A14. GitHub Release `v0.1.7` 存在且带 NSIS + MSI 两个安装包。

### v0.1.6 人工验收（新增，请按顺序先做前六项）

U1. **两套跟随系统**：文件 → 选项 → 外观与界面 → 皮肤选「内置（Word 风格）」、颜色模式选「跟随系统（内置）」→ 切换 Windows 深色/浅色（设置 → 个性化 → 颜色）→ 应用实时变深/变浅、无需重启；再选皮肤「液态玻璃」、颜色模式选「跟随系统（液态玻璃）」→ 同样实时响应且为玻璃深浅两套；「经典蓝（手动预设）」时颜色模式下拉禁用并说明不参与跟随；每种组合都关闭重开应用，首帧即正确主题不白屏闪烁；旧版配置（旧 `light/dark/auto/classic-blue/glass-light/glass-dark`）升级后选择不丢。
U2. **截图 UI 对照**：① 开始 → 样式库主行 正文/无间隔/标题1/标题2/标题/副标题，点右侧 ▾ 展开菜单应有 不明显强调/强调/明显强调/要点/引用/明显引用 + 不明显参考/明显参考/书籍标题/列表段落 + 创建样式(S)/清除格式(C)/应用样式(A)…；点样式应用到当前段落/选区，光标移动后样式块高亮跟随；创建自定义样式后保存重开仍在（`#let typdoc-styles`）。② 插入 → 页眉和页脚下拉：空白/空白（三栏）/边线型/简单编号可用，奥斯汀/花丝/怀旧为禁用缩略图；编辑页眉/页脚可改文字、首页不同/奇偶页不同、距边界；删除可清除。③ 插入 → 文本框下拉：简单/横排/竖排可插入，双击文本框可编辑；其余提要栏禁用注明。④ 布局 → 页面设置… 应弹出四页签（页边距/纸张/布局/文档网格）对话框，含实时预览、设为默认值、确定/取消；取消不改文档；文档网格页应明确提示 Typst 流式排版无固定网格（仅栏数生效、其余偏好）。⑤ 引用 → 目录下拉（自动目录1/2/自定义/删除）与交叉引用对话框（标题 + 图表题注、见上/见下、分隔符；标题文本/页码禁用说明）。
U3. **`.typz` 往返**：新建文档 → 应用样式库样式 + 插入页眉页脚（三栏+页码）+ 文本框（横/竖）+ 目录（自动目录1）+ 带题注图片并插入图表交叉引用 → 保存 `.typz` → 关闭重开：内容/样式/页眉页脚/文本框/目录/图注标签完整、预览成功；用压缩软件看 `main.typ` 含 `#set page(header: …, footer: …)`、`#block(…)`、`#outline(title: [目录], …)`、`#figure(… ) <fig-1>`、`#let typdoc-styles`。另存纯 `.typ` 重开同样往返。
U4. **阶段 B 画布校准（v0.1.7 口径）**：新建文档输入多段中文与标题 → 顶部细条显示「真实排版校准 · N 页 · Xms」与「光标约在第 N 页」，状态栏显示「第 X/Y 页」；滚动到多页文档不同位置确认光标页估算随之变化；视图页签仅有「分页预览 / 关闭」两项，无「底图叠影」与透明度滑块；点击分页预览显示 Typst 真实排版并可滚动/缩放，顶部出现「返回编辑」，返回后编辑态单层无叠加；编译失败（故意写非法 `#`）时保留上次成功页面与预览，诊断区分错误/警告；右侧「编译结果」仍显示第 1 页真实预览。
U5. **冷/热双击与审阅右栏回归**：关闭应用后双击 `.typz/.typ` 直达编辑页；应用运行中再次双击另一个 `.typ` 不出现第二进程、窗口切到新文件；`Ctrl+Shift+E` 审阅模式打字/删字右栏实时出现修订卡片并可接受/拒绝；`Ctrl+Alt+M` 批注保存/定位/删除；保存重开修订/批注仍在。
U6. **GitHub Release 状态**：打开 <https://github.com/MichaelZhouZ-studio/typdoc/releases> 确认 `v0.1.6` 存在且带 NSIS/MSI 两个附件（以及补建的 `v0.1.5` Release）；如需重装可下载 `TypDoc_0.1.6_x64-setup.exe`。

### v0.1.5 人工验收（请按顺序先做前六项）

V1. **液态玻璃皮肤切换 + 重启不闪**：文件 → 选项 → 外观与界面 → 选「液态玻璃·浅色」应用（再试「液态玻璃·深色」）→ Ribbon/标签行/导航/侧栏/状态栏出现半透明模糊与柔和阴影，画布背景有蓝紫青渐变光斑；关闭重开应用瞬间主题正确无白屏闪烁；切回浅色/深色/经典蓝/跟随系统仍是旧观感。
V2. **阶段 B 画布按真实 Typst 渲染校准（历史版本 v0.1.5，底图叠影已于 v0.1.7 废弃）**：新建文档输入几段中文与标题 → 画布顶部出现「真实排版校准 · N 页 · Xms · 画布几何已按真实页面校准」细条；视图 → 真实渲染可用「分页预览 / 关闭」；分页预览中页面为 Typst 真实排版，点「返回编辑」回到单层编辑态；导航面板「页面」页签出现真实页面 SVG 缩略图，点击可跳页；右侧「编译结果」面板仍在。
V3. **Word 七选项卡布局与点亮功能**：依次查看 开始/插入/设计/布局/引用/审阅/视图/帮助：插入页签有表格/图片/公式/脚注/链接/交叉引用/目录/分页符/参考文献与禁用的加载项入口；设计页签 5 套文档主题点击后预览标题颜色变化；布局页签切 A4/B5/横向/2栏/页边距，预览页面尺寸与分栏变化；引用页签插入目录/脚注/交叉引用/参考文献；视图页签网格/缩放/真实渲染；帮助页签打开帮助与快捷键、文档/反馈链接；表格增删行列、图片宽度/题注/粘贴图片、链接对话框均可用。
V4. **保存 `.typz` 往返完整**：输入多段中文 + 标题 + 加粗 + 图片（带题注与宽度）+ 3×3 表格 + 公式 + 脚注 + 目录 → `Ctrl+S` 保存 `.typz` → 关闭 → 重开：内容完整、画布不空白、无 `unclosed delimiter`，预览成功；`main.typ` 中公式为 `$...$`、脚注 `#footnote[...]`、题注 `#figure(image(...), caption: [...])`、`#outline()`。
V5. **冷/热双击直达**：关闭应用后双击 `.typz/.typ` → 直达编辑页（标题 `文件名 - TypDoc`）；应用已运行时再次双击另一个文件 → 不出现第二个窗口/进程，已有窗口聚焦并切换到新文件；双击损坏文件 → 回首页并提示「无法打开文件」。
V6. **审阅右栏实时回归**：`Ctrl+Shift+E` 开启修订 → 打字/删字 → 右侧「审阅」立即出现插入/删除修订卡片，点击定位正文；逐条/全部接受拒绝生效；`Ctrl+Alt+M` 新建批注保存/定位/删除；保存 `.typz` 重开后修订与批注仍在。

### v0.1.4 人工验收（回归抽测）

W1. **双击直达**：在资源管理器中双击一个 `.typz`（或 `.typ`）文件（安装 v0.1.4 后或直接拖到 exe 上）→ 应直接进入编辑页并显示文档内容，窗口标题为 `文件名 - TypDoc`，**不弹草稿恢复框**；若文件损坏应回首页并出现失败提示。
W2. **审阅右栏实时**：新建文档 → `Ctrl+Shift+E` 或切「审阅」→ 右栏自动切到「审阅」页签 → 直接输入几个字，右侧立即出现「插入修订」卡片（带修订文本、作者、时间）→ 点卡片正文定位到对应文字；选中文字按 Delete，出现「删除修订」卡片 → 点「接受」/「拒绝」逐条生效；再试「全部接受」「全部拒绝」；再测 `Ctrl+Alt+M` 新建批注、卡片保存/定位/删除与 `Ctrl+S/Z/B/I` 等快捷键（v0.1.2 曾被嵌错导致失效）。
W3. **保存往返**：新建 → 输入多段中文 + 标题 + 加粗（含词中加粗）+ 图片 + 3×3 表格 → 保存 `.typz` → 关闭重开 → 内容完整、不空白、无 `unclosed delimiter`。
W4. **三页面与 Ribbon 复刻**：对照 Word 截图核对开始页、开始选项卡 Ribbon、文件页 Backstage、导航面板、状态栏分组/顺序/密度；窄窗缩小窗口确认标签单行、按钮不叠字（放不下时横向滚动）、右侧面板可拖拽 220–560 并可关闭；未实现按钮（下标/上标/共享等）应为灰色禁用并显示「尚未实现」提示，点击无反应的不再存在。
W5. **草稿治理**：新建草稿编辑后不保存直接关机式强杀进程 → 重启首页出现恢复框 → 点「稍后处理（不再提示）」→ 再次重启不再弹同一草稿；选项 → 保存 → 草稿管理中可找回/删除/清空历史草稿；正常关闭（保存或不保存）后草稿目录不残留。

### v0.1.3 人工验收（回归抽测）

Z1. **保存往返（第一优先）**：新建空白文档 → 输入多段中文 + 标题 + 加粗（含词中加粗，如「中文**加粗**字」）+ 一张图片 + 3×3 表格 → `Ctrl+S` 保存 `.typz` → 关闭 → 重新打开 → 确认内容完整、画布不空白、预览无 `unclosed delimiter`；用压缩软件看 `main.typ` 中加粗为 `#strong[...]`、斜体为 `#emph[...]`、preamble 多行 `#set text(...)` 完整闭合，`state.json` 含 `model` 与 `comments`/`suggestions`。
Z2. **特殊字符**：正文输入 `= 开头 - 列表 + 加号 / 斜杠 1. 编号 -- // /* $x$` 以及反引号字符、`<l>`、`~w`、`@ref`、`#h`、`[x]`、`*b*`、`_i_` → 保存重开确认全部原样显示为文字，不被解析成标题/列表/注释/公式，预览不报错。
Z3. **旧文档兼容**：打开一个旧版（v0.1.2 之前保存、正文含 `*加粗*` / `_斜体_`）的 `.typz` → 确认加粗/斜体仍正确识别，再保存重开内容不变。
Z4. **审阅/批注/快捷键回归**：审阅模式打字生成下划线、删除生成删除线、接受/拒绝生效；`Ctrl+Alt+M` 新建批注卡片可保存/定位/删除；保存 `.typz` 关闭重开修订与批注仍在；快捷键 `Ctrl+S/Z/Y/B/I/U/F/H/1-3/E/N/O/P` 正常、输入法组合态不误触。
Z5. **布局回归**：Ribbon 标签单行、按钮不叠字；右侧面板约 280px、可拖拽 220–560、可关闭；窄窗不覆盖 Ribbon/画布。

### v0.1.2 修复轮人工验收（回归抽测）

A1. **保存丢包（第一优先）**：新建空白文档 → 输入多段中文 + 标题 + 加粗 + 插入一张图片 + 3×3 表格 → `Ctrl+S` 保存 `.typz` → 关闭文档/窗口 → 重新打开该 `.typz` → 确认正文、标题、加粗、图片、表格全部完整、**画布不空白**、无 `unclosed delimiter` 报错；用压缩软件查看 `main.typ` 开头是完整的多行 `#set text(...)` 块（含右括号）。
A2. **画布无源码**：新建空白只显示「未命名 N」与正文占位，不出现 `#import` / `#set text(` 等源码；打开一个含 `#let` / 复杂指令的外部 `.typ`，确认无法建模的内容收进默认折叠的「高级源码块 · N 行」卡片，点击可展开、默认不裸露。
A3. **二次往返**：打开 `.typz` → 不做修改直接再保存 → 关闭重开，内容不变、无重复 preamble；再修改一段文字保存重开仍正常。
A4. **Ribbon 布局**：核对开始/插入/视图/审阅四个选项卡按钮文字不重叠、不溢出、不换行；把窗口缩到最窄再还原，标签行与分组保持水平；左侧「插入」只含表格/插图/链接，「视图」含导航面板/标尺/实时预览/全屏，「审阅」含批注/修订开关/编辑模式/查看模式/全部接受/全部拒绝。
A5. **审阅提示条与右侧面板**：切审阅模式后，状态提示出现在 Ribbon 下方细条（不覆盖画布），点 ✕ 可关闭；右侧面板默认约 280px，拖左边界可调宽、拖回可缩窄，点关闭后画布变宽且不遮 Ribbon。
A6. **审阅修订**：审阅模式下连续输入一段文字 → 整段合并为一条插入修订（作者色下划线）→ 点「接受」→ 文字成为正文、下划线消失；选中文字按 Delete → 出现删除线 → 点「拒绝」→ 文字恢复；再试「全部接受」「全部拒绝」；接受/拒绝后右侧预览同步更新。
A7. **批注**：选中文字 → `Ctrl+Alt+M`（或点「新建批注」）→ 右侧出现内联批注卡片 → 输入内容 `Ctrl+Enter` 保存 → 正文高亮 + 卡片显示作者与时间 → 点卡片「定位」光标跳到对应文字 → 点「删除」确认高亮与卡片同时消失；批注内容不出现在正文 `.typ` 中。
A8. **修订/批注持久化**：审阅模式下留一条未决修订 + 新建一条批注 → 保存 `.typz` → 关闭重开 → 右侧面板仍显示该修订与批注，正文对应位置仍有下划线/删除线/高亮；另存为纯 `.typ` 时应提示修订/批注需保存为 `.typz`。
A9. **快捷键**：在正文中依次按 `Ctrl+S`（保存）、`Ctrl+Z`/`Ctrl+Y`（撤销/重做）、`Ctrl+B/I/U`（加粗/斜体/下划线）、`Ctrl+F`/`Ctrl+H`（查找/替换）、`Ctrl+1/2/3`（标题，再按一次回正文）、`Ctrl+Shift+E`（切换审阅/编辑）、`Ctrl+Alt+M`（新建批注）、`Ctrl+N/O/P`；在查找框内输入文字确认快捷键不误触、输入法组合态不触发；`Ctrl+C/V/X` 正常复制粘贴剪切。
A10. **边界不丢包**：分别测试空文档、仅一个标题、仅一张图片、仅一个表格 → 保存 `.typz` → 关闭重开均完整；保存后确认上一版快照保留在「版本历史」中。

### v0.1.1 及之前回归（可抽测）

1. **安装**：运行 `TypDoc_0.1.5_x64-setup.exe`（或 MSI），启动后确认原生窗口标题 `TypDoc`、开始页无崩。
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
