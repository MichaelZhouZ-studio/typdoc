# TypDoc 验证指南（v0.1.12）

> 本轮起，后续每轮提示词直接引用 `npm run verify:all`，不再重复罗列既有断言。
> 所有脚本都不依赖本机 GUI 状态（布局校准脚本除外，它只作为离线测量工具，不在一键回归链路中）。

## 1. 一条命令跑完

```powershell
cd C:\typdoc
npm run verify:all
```

串行执行 5 个阶段，任一阶段失败立即停止并打印 `[verify:all] FAILED at stage: <阶段名>`：

| 阶段 | 命令 | 防什么 |
|---|---|---|
| 1 build | `npm run build` | prebuild 磁盘守卫（清理过期 `release/build/typdoc` 哈希目录、检查可用空间）+ `tsc --noEmit` + Vite 构建；防类型回归与磁盘写满 |
| 2 verify-core | `node scripts/verify-core.mjs` | 修订差分、序列化/反解析、幂等矩阵与夹具、主题映射、阶段 B 几何、v0.1.6/v0.1.7 全部核心断言、布局度量纯函数与 CSS 变量、静态约束（单层编辑、禁止叠影、禁止新渲染层） |
| 3 verify-dom | `node scripts/verify-dom.mjs` | `react-dom/server` 真实渲染 Ribbon / 侧栏 / 导航 / 分页预览层 / 对话框 / 空白 EditorPage；键盘可达文案、禁用态、互斥预览、光标页估算、布局变量 SSR 检查 |
| 4 cargo check | `cargo check` | Rust 命令层类型与依赖完整（不启动 Tauri 窗口） |
| 5 cargo test | `cargo test --release` | 真实 Typst 编译测试：默认模板、幂等生成源码、页眉页脚/文本框/嵌套列表/硬换行、逐页渲染几何与度量、保存校验与草稿标记；v0.1.11 新增 `.docx` 导入/导出/安全 6 项单测 |

单独运行各项：`node scripts/verify-core.mjs`、`node scripts/verify-dom.mjs`、`cd src-tauri && cargo test --release`。

## 2. 幂等矩阵与夹具（P0-1）

- 样本定义：`scripts/fixture-samples.mjs`（**17 类**：空文档、默认空白、中英混排、多级标题+列表、3 层嵌套列表、空单元格表格、图片题注、行内/块级公式、脚注+链接、特殊字符全集、marks 组合、目录+分页符+引用+代码块、空标题+空题注图片、**v0.1.9：合并单元格+列宽行高+表格对齐、单元格多段+嵌套表格 2 层、表头不重复+替代文字、无表头紧凑表+固定行高+左缩进**）。
- 夹具：`tests/fixtures/<name>.typ`（样本文档）与 `<name>.expected.typ`（期望序列化输出）。
- 生成/更新：修改 `fixture-samples.mjs` 后执行 `npm run fixtures:gen`，再跑 `npm run verify:all`。
- verify-core §30 对每个样本断言：
  1. `serialize(parse(serialize(M))) === serialize(M)`（仅规范化换行）；
  2. 二次往返后顶层节点数量/顺序与整棵模型（含 marks）一致；
  3. `.typz` 保存 → 重开（`state.json.model`）→ 再保存，模型与 `main.typ` 均不漂移；
  4. 无 model 兜底解析再保存同样稳定；preamble 的 `#import/#set document/#set page/#set par` 各只注入 1 次；
  5. 夹具 `.typ` / `.expected.typ` 与当前序列化输出完全一致且自身往返幂等。
- 另有专项断言：嵌套列表 3 层缩进结构与项数保留；硬换行序列化为行尾反斜杠并可还原 `hardBreak`；`textStyle` 多属性规范嵌套且不输出非法 `zh:` 写法。

## 3. 新增功能时断言加在哪

| 改动类型 | 加断言位置 |
|---|---|
| 新节点/新 mark 的序列化/反解析/往返 | `scripts/fixture-samples.mjs` 加样本 → `npm run fixtures:gen`；`verify-core.mjs` §30 自动覆盖 |
| 纯函数（几何、样式、主题、校验） | `verify-core.mjs` 新增小节；不要削弱既有断言 |
| Ribbon / 对话框 / 侧栏 / 页面组件结构或禁用态 | `verify-dom.mjs` 用 `renderToStaticMarkup` 断言文案、`aria-label`、disabled 与 tooltip |
| Rust 命令 / 真实 Typst 可编译性 | `src-tauri/src/commands/*.rs` 的 `#[cfg(test)]`；涉及编译的断言必须走真实 `compile_document`/`compile_pages` |
| 布局度量/CSS 变量/回退 | 同时加 `verify-core` 纯函数断言 + `verify-dom` 渲染/CSS 断言 + `verify-core` 静态约束（不得出现渲染层） |
| 文档/版本 | `verify-core` 版本断言（`package.json` / `tauri.conf.json`）与必要的静态文案断言 |

规则红线：不得用「跳过用例」「放宽断言」「收窄扫描范围」让测试变绿；扫描 Rust 默认模板时必须对准 `default_typst_source` 函数体（verify-core §29 已按函数体截取），不得整文件放行。

## 4. 测量驱动布局校准（P0-3）

### 4.1 数据链路

1. `compile_pages`（单次编译）除逐页 SVG 外，返回 `metrics: { widthPt, heightPt, baselines: [{ baselinePt, sizePt }] }`（`src-tauri/src/commands/typst_engine.rs`）。文字基线来自 `FrameItem::Text` 的基线原点（pt，自页面顶部向下），同一基线多 run 合并、字号取最大。
2. `src/editor/pageGeometry.ts`：`extractLayoutMetrics()` 计算行距（最小基线间隙邻域中位数）、段后距（间隙超出部分中位数）、页容量（可用高度/行距取整）、字号→行高映射与四边页边距；`buildLayoutCssVars()` 按 96/72 换算输出 `--td-line-height`、`--td-para-before`、`--td-para-after`、`--td-page-width`、`--td-page-height`、`--td-margin-top/right/bottom/left`、`--td-page-capacity`、`--td-baseline-grid`。
3. `EditorPage` 把变量写到编辑态根节点 `.paper` 的内联样式；`global.css` 的 `.ProseMirror` 行高与 `p` 段距消费变量并保留 v0.1.7 常量回退。度量缺失或编译失败时 `setLayoutMetrics(null)`，变量不输出，回退旧常量（画布不塌陷、不空白）。
4. 禁止任何 SVG/canvas/图片渲染层参与；分页位置由行距/页容量/页高数值推导，不叠加渲染结果。

### 4.2 可重复测量脚本

```powershell
cd C:\typdoc
npm run build
node scripts/measure-layout.mjs
```

- 脚本生成 4 个样本（纯文本有标点、纯文本无标点、多级标题+列表、表格），通过环境变量 `TYPDOC_METRICS_SAMPLE` 调用 Rust 测试钩子取得 Typst 第 1 页基线；
- 用仓库现有 CSS + 测量变量构造同源 HTML，在本机 Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`）headless 中量取 CSS 基线并换算 pt，逐行打印 `Typst / CSS / Δ(pt/px)`；
- 该脚本不修改代码、不写死任何修正系数，结果只用于报告与技术债记录。

### 4.3 v0.1.9 实测值（2026-12-31，DengXian / 行距 14.05pt=18.73px）

| 样本 | 行数（Typst/CSS） | 行距与段距 | 逐行基线偏差（px） | 结论 |
|---|---|---|---|---|
| 纯文本长段落（有标点） | 6 / 6 | 行距 14.05pt 精确一致；段后 5.77pt 一致 | 全部 +3.35 ~ +3.37（恒定） | 相对间距一致；**绝对基线偏移 3.36px**（#41，本轮不追） |
| 纯文本无标点 | 6 / 6 | 同上 | 全部 +3.35 ~ +3.37（恒定） | 同上 |
| 多级标题 + 列表 | 9 / 9 | 行距一致；段后 6.09pt（v0.1.9 起只统计正文-正文间隙，不再被标题间隙污染）；列表为紧列表（项间距=行距） | h1 过渡 +4.51 → 稳定 +6.10~+6.75（最大 **6.75px**；v0.1.8 为 +100.10px） | **大幅收敛**：标题字号/行高/段前后由实测变量驱动；残差为字体半行距/上升部近似（#42），未用魔法系数 |
| 表格（统一口径：同基线合并） | 5 / 5 | 表格行内上下留白实测 2px | 表格行 +3.92~+5.46（最大 **5.46px**）；表后段落 −1.68px（v0.1.8 为 ≥59.32px 且口径不同） | **口径统一后可比**：单元格字号继承正文、外边距走段距变量；残差来自 Typst 表格 inset 与行盒结构（#42） |

结论：**纯文本行距/段距精确对齐（<0.05px）；标题/列表样本最大偏差由 100.10px 收敛至 6.75px；表格统一口径后最大 5.46px**。剩余残差如实写入 `docs/tech-debt.md`（#42/#42a/#42c），未用魔法系数掩盖。精确排版仍以「视图 → 分页预览」为准。

### 4.3.1 v0.1.9 新增校准实现（记录）

- Rust `BaselineMetric` 增加 `xPt`（行首最左文字 x，pt），供缩进/表格口径分析。
- `extractLayoutMetrics` 输出 `headingSizes`（≤3 级标题字号/行高/段前后，半行高近似）与 `listItemGapPt`；`buildLayoutCssVars` 输出 `--td-h1/2/3-size/-line-height/-above/-below`、`--td-list-item-gap`。
- CSS：标题消费上述变量（回退 v0.1.8 倍数常量）；列表按 Typst 紧排（li>p margin 0、ul/ol margin 承担段距、嵌套 ul margin 0）；表格 margin 走段距变量、单元格字号继承、padding 2px（实测）。

### 4.4 人工对照步骤（C8/C10）

1. 安装或直接运行 `C:\typdoc-target\release\typdoc.exe`，新建文档粘贴一段中文长文（≥3 段），保存为 `.typz`。
2. 编辑态与视图 → 分页预览分别截图（同一窗口尺寸、同一缩放 100%），叠合比对：行距/段距应一致，纯文本整体有约 3px 纵向偏移；标题/列表/表格偏差按 §4.3 记录，不要求逐像素一致。
3. 与 v0.1.7 截图叠合：除文字行位置与纸张内文字位置外，不应有配色、圆角、阴影、图标、控件尺寸、Ribbon 分组差异。
4. 故意把正文改成非法 Typst（如行首输入单独 `#` 或删掉某块闭合括号）→ 编辑态继续可写、布局回退旧常量、诊断显示 `✕ 失败` 且保留上次成功预览与页面缩略图。

## 5. 当前基线数字（v0.1.12）

- `verify-core.mjs`：35/35 小节（含 §30 幂等矩阵 17 样本、§31 布局度量、§33 表格进阶、§34 更新编排、§35 docx 互操作）
- `verify-dom.mjs`：395 项断言（含 v0.1.9 表格上下文选项卡/对话框/右键菜单、v0.1.10 更新弹窗、v0.1.11 表格 portal/分组与 docx 报告对话框、v0.1.12 更新入口应用级/选项更新分类/docx filter 与路由/表布局折叠与窄窗口断点）
- `cargo test --release`：27/27（含 docx 6 项：样例 1/2/3 导入、最小包中文往返、带 assets 图片导出、zip 炸弹/路径穿越/损坏拒绝）
- `npm run verify:all`：5 阶段全部通过

## 6. `.docx` 互操作测试（v0.1.11）

- Rust 单测位于 `src-tauri/src/commands/docx.rs` `#[cfg(test)]`：用测试内构建的最小 OOXML 包驱动，不依赖本机安装 Word。
  - `import_sample1_headings_and_marks`、`import_sample2_lists_tables_images`、`import_sample3_degrades_and_footnotes`：三类样例（标题+标记；列表+表格合并+图片；降级项+脚注）导入模型；
  - `export_minimal_package_and_chinese_roundtrip`：导出最小 OOXML 包 + 中文往返 + 表头/合并格/图片/脚注；
  - `export_image_with_assets_dir`：带 `assets/` 图片导出；
  - `import_rejects_bomb_traversal_and_corrupt`：zip 炸弹、路径穿越、损坏文件明确拒绝/报错。
- `verify-core` §35：导入模型形态经 `serializeModelToTypst`/`parseTypstToModel` 幂等链（35.1）；Rust 侧安全限制与命令注册（35.2）；6 项测试存在（35.3）；降级纪律不静默丢（35.4）。
- `verify-dom`：`DocxReportDialog` SSR 渲染、文件页入口、bridge 方法、快捷键事件接线。
- 真实 Word 文档验收归入 README §9 F4–F8（人工，待补验）。
