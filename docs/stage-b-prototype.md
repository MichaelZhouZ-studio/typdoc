# 阶段 B 原型：真实 Typst 渲染进入画布（v0.1.5）

> 承接 `docs/architecture-plan.md`：阶段 A 止血 + 真实编译结果校准；阶段 B 把真实 Typst 页面渲染层铺进画布。
> v0.1.5 落地「真实渲染底图 + 现有编辑覆盖层校准」原型，不等同于完整的双向选区映射（后者留在 v0.2.x 完成）。

## 1. 目标与边界

- **目标**：画布不再只是 CSS 模拟排版；用真实 Typst 编译结果作为页面尺寸、页数、分页和视觉底图，编辑层与真实渲染对齐。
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

### 2.2 前端：真实分页层 + 编辑覆盖层校准

`src/components/PageRenderLayer.tsx`：

- 把 `pages[]` 按真实 `widthPt × heightPt`（换算 px：`pt = px * 72 / 96`，即 `px = pt * 96 / 72`）铺成一列页面，带阴影、圆角与页间距。
- 每页作为「真实渲染层」放在编辑覆盖层**下方**；支持三种显示模式：
  - `off`：关闭真实渲染层（回到纯 CSS 模拟画布，便于对比）。
  - `underlay`（默认）：真实渲染层以可调透明度垫在编辑层下方（校准底图），编辑文字覆盖其上；当两侧排版接近时可直观看出偏差。
  - `pages`：只显示真实渲染页面（隐藏编辑层，只读预览），用于验证真实排版。
- **校准**：`.paper` 的宽度/最小高度/内边距**不再写死 794/1123/94px**，而是取自真实编译结果的第 1 页尺寸与 preamble 中的页边距（`marginX/marginY` cm → px）；编译成功即校准，失败保留上次成功几何。无编译结果时回退到 A4 默认值。
- 透明度滑块（10%–90%）放在视图页签/工具栏上（也可用状态栏小按钮切换模式）。
- 打开真实分页层时，`.paper` 编辑层背景半透明（玻璃皮肤下更自然），文字仍按 TipTap 光标/选区编辑；底部有细提示条说明「阶段 B 原型：真实 Typst 渲染校准底图」。
- 右侧「编译结果」面板保留（含诊断 + 合并 SVG 预览）。

### 2.3 失败降级

| 场景 | 行为 |
|---|---|
| 编译失败 | 保留上次成功 `pages` 与 `.paper` 几何；顶部/侧栏显示错误诊断；不覆盖原文件 |
| 无任何成功编译（新空文档首帧） | 使用 A4 默认几何（595.28×841.89pt → 794×1123px）+ 空底图 |
| 页面数 > 12 | 编辑层仍完整；真实分页只铺前 12 页并提示「仅渲染前 12 页」 |
| `compile_pages` 不可用（mock 适配器） | `pages=[]`，自动跳过底图，仅用 CSS 画布 |

## 3. 验证与结果（v0.1.5 实测）

- **Rust `cargo test --release` 16/16 PASS**：新增 `compile_pages_returns_real_page_geometry`（默认 A4 单页宽高约 595×842pt、SVG 含 `<svg`；120 段长文返回多页且 `pages.len() == min(page_count, 12)`；未闭合源码返回 `ok=false` 与真实诊断）。
- **`verify-core.mjs` 23/23 PASS**：`pageGeometry` 纯函数断言（72pt=96px、A4 校准 794×1123、50% 缩放 397px、透明度夹紧 10–90、flipped/columns 解析）；功能节点序列化/反解析往返；保存后二次序列化括号闭合。
- **`verify-dom.mjs` 107 项 PASS**：`PageRenderLayer` 在 underlay 模式输出 `opacity:0.45` 与真实页面尺寸 794×1123；pages 模式 `opacity:1` 且 50% 缩放输出 397px；无页时不渲染；`NavigationPanel` 页面缩略图渲染真实 SVG 并回退页码占位。
- **构建**：`npm run build` PASS（315 modules）；`npm run tauri build` PASS（NSIS 13.71 MiB / MSI 19.90 MiB）；release exe 冒烟 `Responding=True`。
- **保存往返回归**：原有 v0.1.2/v0.1.3 往返与括号校验断言全部保留通过（真实渲染校准不改变 `.typz` 模型与 sidecar 写入链路）。
- 说明：本机自动化未启动 WebView 做像素级对齐测量，底图叠影与编辑层之间的逐字偏差需按 README V2 人工对照。
