# 阶段 B 原型：真实 Typst 渲染进入画布（v0.1.5）

> 承接 `docs/architecture-plan.md`：阶段 A 止血 + 真实编译结果校准；阶段 B 把真实 Typst 页面渲染层铺进画布。
> v0.1.5 落地「真实渲染底图 + 现有编辑覆盖层校准」原型；**该叠加方案已于 v0.1.7 架构性废弃**（见 §2.2 与 §5），真实排版改由独立只读「分页预览」视图呈现。不等同于完整的双向选区映射（后者留在 v0.2.x 完成）。

## 1. 目标与边界

- **目标**：用真实 Typst 编译结果作为页面尺寸、页数、分页与只读分页预览的数据源；编辑态保持单层 HTML（v0.1.7 起）。
- **边界**：
  - 不做 ProseMirror ↔ Typst 源码 span 的完整双向映射（阶段 C / v0.2.x）。
  - 不删除右侧「编译结果」面板（保留为可选诊断面板，标题诚实标注「编译结果（Typst 真实排版）」）。
  - 不改变文档模型、`.typz` 往返、审阅/批注、文件生命周期；未知内容仍走 verbatim。

## 2. 实现方案

### 2.1 Rust：逐页真实渲染

新增命令 `compile_pages(source, assets_dir)`（`src-tauri/src/commands/typst_engine.rs`）：

- 使用与 `compile_preview` 相同的 `TypstWorld` + `typst::compile::<PagedDocument>` 离线编译。
- 对每一页调用 `typst_svg::svg(page)` 得到单页 SVG；从 `page.frame.width()/height()` 读取页面的真实 pt 尺寸。
- 返回 `CompilePagesResult { ok, pages: [{ index, svg, widthPt, heightPt }], errors, warnings, pageCount, elapsedMs, truncated }`。
- **性能上限**：最多渲染前 `MAX_RENDER_PAGES = 12` 页（覆盖可见区域）；超出部分只返回页数并标 `truncated = true`，不拖垮内存/耗时。
- 编译失败：`ok = false`，`pages` 为空，`errors` 返回真实诊断；前端**保留上次成功的页面渲染**（与 `compile_preview` 的失败保留策略一致）。

### 2.2 前端：真实分页预览层（v0.1.7 起；底图叠影方案已废弃）

> **⚠️ 已废弃（v0.1.7）：「底图叠影 / underlay」方案。**
> 废弃原因：编辑态是 TipTap（浏览器排版）、导出态是 Typst，两套排版引擎不同源，行高、字宽、段距、分页位置必然不同。
> 只要真实页面与编辑层同时可见（无论透明度多低），就必然错位——画布会出现两份标题与正文/表格重叠。
> 这不是参数问题，是架构死路。v0.1.7 起**硬约束**：编辑态任何时刻都是单层 HTML，不叠加任何真实渲染层
> （含底图、半透明覆盖、ghost 层）；精确排版只能通过独立的只读「分页预览」视图查看。
> 相关移除：`PageRenderLayer` 的 `underlay` 模式与 `opacity`、`pageGeometry.clampRenderOpacity`、
> 视图页签「底图叠影 / 分页视图 / 关闭底图」三选一与透明度滑块、`.stage.stage-underlay .paper`、`.w-opacity-slider`。

`src/components/PageRenderLayer.tsx`（v0.1.7 后）：

- 把 `pages[]` 按真实 `widthPt × heightPt`（换算 px：`px = pt * 96 / 72`）铺成一列页面，带阴影与页间距。
- **仅在「分页预览」视图渲染**（`renderMode === 'pages'`）：此时编辑纸张 `.paper` 隐藏（不可见、不可编辑），
  只显示 Typst 真实排版页面；顶部细条出现「返回编辑」按钮，点击即回到单层编辑态。
- 分页预览与编辑态是**互斥的两个视图**，不是叠加；退出分页预览后 DOM 中不存在任何真实渲染层节点。
- 可滚动（外层 `.canvas-scroll`）、可缩放（外层 `.stage` 的 `transform: scale(zoom/100)` 统一缩放页面帧）。
- **校准**：`.paper` 的宽度/最小高度/内边距取自真实编译结果的第 1 页尺寸与 preamble 中的页边距
  （`marginX/marginY` cm → px）；编译成功即校准，失败保留上次成功几何。无编译结果时回退到 A4 默认值。
- 右侧「编译结果」面板保留（含诊断 + 第 1 页真实预览）。

### 2.3 失败降级

| 场景 | 行为 |
|---|---|
| 编译失败 | 保留上次成功 `pages` 与 `.paper` 几何；顶部/侧栏显示错误诊断；不覆盖原文件 |
| 无任何成功编译（新空文档首帧） | 使用 A4 默认几何（595.28×841.89pt → 794×1123px）；分页预览无页面可显示 |
| 页面数 > 12 | 编辑层仍完整；真实分页只铺前 12 页并提示「仅渲染前 12 页」 |
| `compile_pages` 不可用（mock 适配器） | `pages=[]`，不显示分页预览，仅用单层 CSS 编辑画布 |

## 3. 验证与结果（v0.1.5 实测）

- **Rust `cargo test --release` 16/16 PASS**：新增 `compile_pages_returns_real_page_geometry`（默认 A4 单页宽高约 595×842pt、SVG 含 `<svg`；120 段长文返回多页且 `pages.len() == min(page_count, 12)`；未闭合源码返回 `ok=false` 与真实诊断）。
- **`verify-core.mjs` 23/23 PASS**：`pageGeometry` 纯函数断言（72pt=96px、A4 校准 794×1123、50% 缩放 397px、透明度夹紧 10–90、flipped/columns 解析）；功能节点序列化/反解析往返；保存后二次序列化括号闭合。
- **`verify-dom.mjs` 107 项 PASS**：`PageRenderLayer` 在 underlay 模式输出 `opacity:0.45` 与真实页面尺寸 794×1123；pages 模式 `opacity:1` 且 50% 缩放输出 397px；无页时不渲染；`NavigationPanel` 页面缩略图渲染真实 SVG 并回退页码占位。
- **构建**：`npm run build` PASS（315 modules）；`npm run tauri build` PASS（NSIS 13.71 MiB / MSI 19.90 MiB）；release exe 冒烟 `Responding=True`。
- **保存往返回归**：原有 v0.1.2/v0.1.3 往返与括号校验断言全部保留通过（真实渲染校准不改变 `.typz` 模型与 sidecar 写入链路）。
- 说明：本机自动化未启动 WebView 做像素级对齐测量；v0.1.5 的底图叠加方案已于 v0.1.7 废弃（见 §5），不再做底图与编辑层的逐字对齐。


## 4. v0.1.6 收尾（单次编译复用 / 对齐原型 / 低风险技术债）

### 4.1 单次编译复用
- v0.1.5 每次防抖同时调用 `compile_preview` 与 `compile_pages`，同一源码被完整编译两次（含逐页 SVG）。
- v0.1.6 起 `EditorPage` **只调用 `compilePages` 一次**：成功时同时得到
  - `pages`（逐页 SVG + 真实页面 pt 几何）→ 真实渲染层与页面缩略图；
  - `previewSvg = pages[0].svg` → 右侧「编译结果」面板预览第 1 页；
  - `errors` / `warnings` / `pageCount` / `elapsedMs` / `truncated` → 诊断与状态。
- 失败时**不覆盖**上次成功的 `pages`、`previewSvg` 与画布几何，仅更新诊断（`compileOk=false`）。
- `compile_preview` 命令仍保留（打印/兼容路径与旧测试使用），但编辑期防抖链路不再双编译。
- mock 适配器 `compilePages` 返回 `ok:true, pages:[]`：浏览器开发态自动回退纯 CSS 画布。

### 4.2 对齐改进与光标页映射原型
- 页面设置写入四边独立边距 `margin: (top:, bottom:, left:, right:)` 后，`parsePageLayout` 按左右/上下平均值校准画布 `.paper` 内边距，真实底图与编辑层继续共用同一套几何（宽度/最小高度/内边距/缩放）。
- 快速布局（只改纸张/方向/栏数）不再删除页眉页脚托管行，也不再静默丢弃四边独立边距。
- 新增 `caretPageFromOffset(offsetYPx, pageHeightPx, pageCount)`：按真实页面帧高度线性估算光标所在页，显示在阶段 B 横幅与状态栏（`第 X/Y 页`）。
- **降级方案**：当前不解析 Typst 断行/行盒，也不做字级 span 映射，因此仅用于「当前页」估算，不用于点击定位；完整 span ↔ 节点映射与按页定位编辑层留待 v0.2.x（见 `docs/roadmap.md` 第 2 节与 `docs/tech-debt.md` #19/#34）。

### 4.3 低风险技术债清理
- **纸张名归一化**：Rust `normalize_settings_paper`（`iso-b5`/`b5`→`b5`、`us-letter`/`letter`→`letter`，其余→`a4`）读设置时自动修正并写回；前端 App 加载设置时同样归一化（与 Rust 对齐），修复 v0.1.4 旧配置/旧文档残留。
- **单实例早到兜底**：Rust 单实例回调先把路径写入 `AppState.pending_open` 再 emit；前端启动注册监听后立即调用 `take_pending_open` 取走早到请求，事件竞态不丢文件。
- **`state.json` 与手工改 `main.typ` 冲突提示**：打开 `.typz` 时比较 ZIP 中 `main.typ` 与 `state.json` 条目时间，若 `main.typ` 更晚则在 sidecar 注入 `mainTypNewer: true`，前端提示「已按模型快照恢复正文，preamble 取 main.typ，请核对后另存」。
- **`h-N` / `fig-N` 重排风险**：已在交叉引用对话框与 `docs/roadmap.md`、`docs/tech-debt.md` #20/#28 记录，后续改稳定 ID。

### 4.4 v0.1.6 实测
- `verify-core.mjs` **26/26 PASS**（新增 §26：单次编译静态断言、`caretPageFromOffset` 边界、`pending_open`/`take_pending_open`、`mainTypNewer`、纸张归一化、适配层实现）。
- `verify-dom.mjs` **175 项 PASS**（新增样式库主行/展开入口、插入页签 页眉页脚/文本框/目录 下拉入口、布局页签页面设置入口、四页签对话框与各对话框字段渲染）。
- `cargo test --release` **18/18 PASS**（新增 `v016_header_footer_textbox_styles_compile`：真实 Typst 编译三栏页眉+页码页脚、首页不同+奇偶页不同 context 条件、`{}` 代码分支、文本框旋转、四边页边距+分栏、目录属性、题注标签 `fig-1` 引用、自定义纸张；`normalize_settings_paper_maps_legacy_typst_names`）。


## 5. v0.1.7 止血版：废弃底图叠影，保留分页预览与单次编译复用

### 5.1 变更摘要
- **删除**：`EditorPage` 中真实渲染层与编辑层叠加的全部状态/DOM/样式（`renderOpacity`、`stage-underlay`、`renderMode` 默认值由 `underlay` 改为 `off`）；视图页签改为「分页预览 / 关闭」两项；顶部细条改为「真实排版校准 · N 页 · Xms」。
- **保留**：`compile_pages` 单次编译复用（逐页 SVG + 编译结果预览 + 诊断同源）、独立只读分页预览视图（互斥、不可编辑、可滚动/缩放、返回编辑）、导航页面真实 SVG 缩略图与跳页、右侧「编译结果」面板、`caretPageFromOffset` 光标页估算与状态栏「第 X/Y 页」、编译失败保留上次成功渲染。
- **默认态**：`renderMode` 默认 `off`；新建/打开文档时编辑态为纯单层 HTML，不渲染 `PageRenderLayer`。
- **分页预览编辑保护**：进入分页预览时 `editor.setEditable(false)`，返回编辑恢复；编辑纸张以 `.paper.is-hidden` 隐藏。

### 5.2 为什么不做「调参对齐」
两套排版引擎的断行/行高/字距/分页算法独立，逐字偏差不是常量偏移，无法通过透明度、缩放或偏移参数消除；v0.1.8 改为「测量驱动布局」：把 `compile_pages` 的真实页面几何（baseline 间距、段距、页容量）反向注入 CSS 变量，让编辑态逼近 Typst 输出——但仍不会把真实渲染层叠进编辑态。

### 5.3 v0.1.7 实测
- `verify-core.mjs` **29/29 PASS**（新增 §27 去底图叠影静态约束、§28 标题单一真源四条链路、§29 测试残留清除）。
- `verify-dom.mjs` **193 项 PASS**（新增新建空白画布单层 `data-render-mode="off"`、无 `page-render-layer`、无 `<table>`、无叠影/透明度控件断言）。
- `cargo test --release` **19/19 PASS**（新增 `default_source_has_single_title_and_no_test_residue`）。
