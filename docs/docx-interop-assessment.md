# `.docx ↔ .typz/.typ` 互操作：只读评估与下一轮设计（v0.1.6）

> 本轮（v0.1.6）只做只读评估与设计，**不实现**。下一轮优先做最小闭环。

## 1. 现状可复用的基础

- **模型层**：`src/editor/typstModel.ts` 已有 `serializeModelToTypst` / `parseTypstToModel`（TipTap JSON ↔ Typst 源码），覆盖标题、段落、粗斜体、下划线、删除线、高亮、颜色、字体/字号、链接、列表、引用、代码块、表格（简单）、图片（宽度/题注）、目录、分页符、公式、脚注、交叉引用、文本框、参考文献块；未知节点降级为 `verbatimBlock` 原样保留并计数 `unmodeledCount`。
- **文件层**：`.typz` 是 ZIP（`main.typ` + `typst.toml` + `assets/` + `state.json`），Rust 侧 `pack_typz` / `extract_typz` 可直接作为导出容器；`state.json.model` 保存 TipTap JSON 快照。
- **校验层**：保存前 `validate_compile` 真实 Typst 编译校验（类型错误/警告分离）。
- **报告机制**：`unmodeledCount` 已有雏形，可升级为转换报告。

## 2. 方案比较

| 方案 | 优点 | 缺点/风险 | 结论 |
|---|---|---|---|
| A. 外部 Pandoc（`pandoc docx → typst`） | 覆盖广、维护省力 | 需用户装 Pandoc；版本差异大；样式/表格/公式丢失不可控；无法反馈到 TypDoc 模型 | 可作为「高级导入（需安装 Pandoc）」可选路径，不作为主路径 |
| B. 纯前端解 `docx`（ZIP + `word/document.xml`）→ 中间结构 → TipTap 模型 → `serializeModelToTypst` | 无外部依赖、可控、能产出结构化转换报告、直接写入 `.typz` 模型（可继续编辑） | 需自写 OOXML 解析子集（`w:p`/`w:r`/`w:t`/`w:b`/`w:i`/`w:u`/`w:strike`/`w:color`/`w:sz`/`w:pStyle`/`w:numPr`/`w:tbl`/`w:drawing`） | **主路径（推荐）** |
| C. 纯 JS 写 `docx`（如 `docx` npm 包）导出 `.typ → .docx` | 无外部依赖、可控制样式与分节 | 样式映射工作量中等（标题映射 Heading1-3、字体 DengXian/宋体、段落缩进） | **导出主路径（推荐）** |

## 3. 下一轮最小闭环设计（建议 v0.1.7 / v0.2.0）

### 3.1 导入 `.docx → .typz/.typ`

1. Rust 或前端 ZIP 解包读取 `word/document.xml`（及 `word/styles.xml`、`word/media/*`、`word/numbering.xml`）。
2. `docxParser.ts` 产出 `{ blocks: DocNode[], assets: {name, bytes}[], issues: ConversionIssue[] }`：
   - 支持：标题（按 `outlineLvl`/`Heading1-3`）、段落、粗/斜/下划线/删除线/颜色/字号、上标下标（可降级为 `#super`/`#sub` 文本或记 issue）、列表（`numPr` → bullet/ordered）、简单表格（`w:tbl` → Typst `#table`）、图片（`w:drawing` 关系 ID → `media/*` 写入 `assets/` → `assets/xxx.png`）、分页符（`w:br type=page`）、首行缩进/对齐（映射 `#set par` / `#align` 或记 issue）、目录域（`TOC` 域 → `tocBlock`）。
   - 不支持的：批注/修订（记 issue：导入为普通文本或忽略）、SmartArt/图表/文本框嵌入对象（降级为占位说明 + issue）、脚注尾注（基础导入为 `#footnote`，复杂引用记 issue）、域代码/宏。
3. 组装：`preambleFromSettings` 为底 + 文档级样式映射（`word/styles.xml` 默认字体→font 链、页面尺寸/边距→`#set page`）+ 转换报告写入 sidecar `importReport`（仅 `.typz`）与独立 `转换报告.md`。
4. 走真实编译校验；失败时定位到首个问题节点，保留可编辑模型而非整篇失败。

### 3.2 导出 `.typ → .docx`

1. 入口：文件页「导出 → Word 文档 (.docx)」（禁用/规划中入口本轮已存在或新增禁用态）。
2. 解析：`.typz` 优先用 `state.json.model`；纯 `.typ` 用 `parseTypstToModel`（未建模块写入报告为「原样文本」）。
3. 映射：标题 → Heading1/2/3（`标题` 字符样式 → Title 可作为自定义段落样式）、段落 → Normal + 首行缩进、引用 → Quote、列表 → List Paragraph + numbering、表格 → Table、图片 → 内嵌图片 + Caption 样式、脚注 → 脚注、公式 → OMML 或图片降级（记 issue）。
4. 通过纯 JS 写 `word/document.xml`（`docx` npm）打包，输出 `.docx` 与转换报告。

### 3.3 转换报告格式

```json
{ "direction": "docx->typ", "totalBlocks": 128, "converted": 121, "degraded": 5, "dropped": 2,
  "issues": [{ "severity": "warn", "kind": "smartart", "where": "第 12 段", "message": "SmartArt 已降级为占位文本" }] }
```

- 报告同时生成 Markdown 版本（中文），列出每个降级/丢失项与建议；界面在导入/导出完成后的对话框中展示并可保存。

## 4. 边界与风险

- **不追求 100% 保真**：复杂 OOXML（嵌套表格、合并单元格、样式继承链、主题字体、页眉页脚 VML 形状）只做常见子集，其余显式降级进报告。
- **图片与二进制**：仅 `media/*` 常见位图；EMF/WMF 需转码或降级占位。
- **安全**：ZIP 解包限制总大小与条目数（防 zip 炸弹）、拒绝 `..` 路径（沿用 `enclosed_name` 校验）。
- **许可**：`docx` npm（MIT）与自写 OOXML 解析均可；不使用微软私有组件或商标资源。

## 5. 工作量与验收（估算）

- 导入最小闭环：OOXML 子集解析 + 资产抽取 + 报告 + 测试（约 1 个迭代）；
- 导出最小闭环：模型 → `docx` + 报告（约 0.7 个迭代）；
- 验收：用 5 类真实 Word 文档（公文、报告、学术带公式、带表/图、带修订）往返，比对结构与报告项；保存/重开 `.typz` 模型一致（复用 verify-core / verify-dom 模式）。
