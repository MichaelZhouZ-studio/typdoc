# 架构对照与借鉴清单（v0.1.3）

> 目的：停止闭门造车修字符串拼接，先读成熟开源项目的对应实现，明确「吸收什么 / 暂不吸收什么」，
> 再收敛 TypDoc 的序列化 / 反解析、编译错误恢复与文件打开链路。
> 本文件只记录思路与架构对比，**未复制任何参考项目代码**；许可证与参考范围登记在 `NOTICE.md`。

## 1. 参考项目写法摘要

### 1.1 [ortic/typst-wysiwyg](https://github.com/ortic/typst-wysiwyg)（MIT）

| 模块 | 写法要点 |
|---|---|
| `src/serialize.ts` | **单向** ProseMirror → Typst，未知节点回退到 `textContent`，序列化绝不抛错。`escapeMarkup()` 一次转义 `\ # $ * _ ` < > @ ~ [ ] = + / -`（并单独处理行首 `1.`），注释写明理由：行首 `=`/`-`/`+`/`/` 会变成标题/列表/术语表，行内 `--`/`//`/`/*` 会变符号或注释。`rawString()` 对字符串字面量做 `\` `"` `\n` `\t` 完整转义。加粗/斜体/删除线用函数形式 `#strong[…]`、`#emph[…]`、`#strike[…]`，注释指出 `*…*` 在词中会被 Typst 当字面量导致标记未闭合。 |
| `src/typimport.ts` | **marker-free 顶层扫描** `scanTopLevel()`：逐行扫描，只有行首 `#(let|set|show|import|include|bibliography)` 才算逻辑层；多行语句用 `isBalanced()` 续行整段吞并；整行 `//` 与跨行 `/* */` 注释跳过；语句始终不平衡时只收单行，避免一行坏代码吞掉后文。 |
| 平衡工具 | `readBalancedFrom(s, start, open, close)` 维护 `depth` + `inStr`，字符串内 `\` 跳过下一字符、括号不计数，未闭合时返回剩余内容而不抛错；`splitTopLevel(s, sep)` 只在顶层切分并同时尊重 `()[]{}` 与 `""`；`unescapeMarkup` / `unescapeTypstString` / `dedent` 三个小函数集中处理转义。 |
| 未知构造降级 | 内联函数不认识 → 原样按文本推进；块级不认识 → `rawBlock` 冻结整段非空行；表格含未建模参数 → 返回 `null` 退回 raw，绝不静默丢单元格；`#set`/`#show` 未建模参数收集进 `extra` 重存时原样输出。 |
| 状态双路径 | `extractEmbeddedState()` 先找尾部的 `STATE_MARKER` 注释（编辑器自己的文件走精确状态恢复）；没有 marker 的外部 `.typ` 才走 `importTypst()` 的 best-effort 解析。`reimportTypst(text, prev)` 在跨文档再导入时继承旧状态（如 `image path → src` 映射）。 |

### 1.2 [flatflax/typst-editor](https://github.com/flatflax/typst-editor)（未确认许可证，只读思路）

- 数据流：`Typst ⇄ ProseMirror document ⇄ Markdown`；WYSIWYG 直接改 PM 再序列化编译，源码视图与 Live cursor 各有独立缓冲，切换视图时通过解析/序列化刷新目标缓冲。
- **raw-source 节点回退**：未知或复杂结构放入 raw-source 节点（Markdown 中用带类型代码围栏携带）；顶层 `#set` 规则单独存储，在正文前统一输出。
- **编译失败处理**：失败时保留上一次成功的 SVG 与对应源码，出错块显示源码与诊断，其他块几何仍基于成功源码；诊断与「最近一次成功结果」相互独立，失败不替换上次成功结果，修复后需整文档重新编译才恢复。
- 文件链路：源码视图编辑即重编译；保存写盘队列按请求顺序执行，文档代次（generation）防止旧请求影响新文档；Tauri 原生文件菜单与关闭保护（`onCloseRequested` → 检查未保存 → `destroy()`）。
- 往返测试：转换测试覆盖「支持的子集」，不承诺任意 Typst 逐字节保留；复杂结构统一由 raw 节点兜底。

### 1.3 [Explosion-Scratch/typst-wysiwyg](https://github.com/Explosion-Scratch/typst-wysiwyg)（许可证未确认，只读思路）

- 源码仍是真源，但渲染与编辑**解耦**：增量渲染（多数文档 <1ms）、Tinymist LSP 提供诊断与补全。
- **富错误不阻塞编辑**：错误恢复后编辑器仍可输入，不因编译失败锁死界面。
- 页面缩略图 / 大纲 / 版本历史（localStorage）等侧栏交互。

## 2. TypDoc 当前实现与差距

| 维度 | TypDoc v0.1.2 现状 | 差距 |
|---|---|---|
| 文本转义 | `escapeTypstText` 只转义 `\ * _ # [ ] @` | 未转义行首 `=`/`-`/`+`/`/`、行内 `--`/`//`/`/*`、反引号、`$`、`<`、`>`、`~`、`+`、`-`、`=`、`/`；行首 `1. ` 会被 Typst 当有序列表 |
| 字符串字面量 | `escapeTypstString` 只处理 `\` 与 `"` | 换行/制表符未转义，属性或标题含换行会破坏字符串字面量 |
| 内联标记 | 加粗 `*…*`、斜体 `_…_` | 词中加粗（如「中**文**字」）在 Typst 标记模式下可能被当字面量导致未闭合 |
| 反解析 | `findBalanced` / `findUnescaped` 已平衡扫描 | `scanBalancedBlock` 未处理 `/* */` 块注释；行内 `#strong[…]`/`#emph[…]` 未识别 |
| 序列化兜底 | `serializeBlock` 有 default 分支 | 无 `try/catch`，异常节点可能让整次保存抛错 |
| 未知结构 | 未知 `#` 指令 → `verbatimBlock`（v0.1.2 已折叠） | 与参考一致；但外部 `.typ` 中出现于正文中间的 `#set`/`#let` 仍按 verbatim 处理（不自动归入 preamble） |
| 状态双路径 | `.typz` 的 `state.json` 只存批注/修订锚点，正文仍靠 parse `main.typ` 重建 | 缺少「编辑器自有状态精确恢复」路径；正文往返依赖 best-effort 解析 |
| 编译错误 | `CompileResult` 分 `errors`/`warnings`，失败保留上次成功 SVG，不阻塞编辑/保存 | 与参考一致；无「按出错块定位源码」 |
| 保存链路 | 前端括号校验 → Rust `validate_compile` → 临时文件原子替换 + 写后读回 | 与参考的「失败不替换上次成功」一致，更严格 |

## 3. 本轮明确吸收的写法

1. **全量转义**（来自 ortic `escapeMarkup`）：文本转义扩展为 `\ # $ * _ ` < > @ ~ [ ] = + / -`，行首 `1.` 单独转义；字符串字面量按 `rawString` 规则转义 `\ " \n \t`。
2. **函数形式内联标记**（来自 ortic `applyMarks`）：序列化加粗/斜体改为 `#strong[…]` / `#emph[…]`，反解析同时兼容函数形式与旧版 `*…*` / `_…_`，旧文件仍可打开。
3. **序列化绝不抛错**（来自 ortic `serialize.ts`）：`serializeModelToTypst` 对每个块 `try/catch`，异常时降级为纯文本/`verbatimBlock`，保证保存链路永不为畸形节点崩溃。
4. **块注释感知的顶层扫描**（来自 ortic `scanTopLevel`）：`scanBalancedBlock` 跳过整行 `//` 与 `/* … */` 块注释；未闭合时仍按 v0.1.2 规则截到首个空行，防止吞正文。
5. **状态双路径精确恢复**（来自 ortic `extractEmbeddedState` + `typimport.ts` 分流）：TypDoc 自己保存的 `.typz` 在 `state.json` 中附带 `model`（TipTap JSON 快照），重开时优先用 `model` 精确恢复正文，`main.typ` 仅用于取 preamble 与兜底；外部 `.typ` 或缺少 `model` 的旧 `.typz` 继续走 `parseTypstToModel` best-effort 解析。`restoreModelFromSidecar()` 统一该分流逻辑。
6. **未知节点降级不抛错**（来自 ortic `rawBlock` / flatflax raw-source）：未知块保持 `verbatimBlock`（默认折叠），未知内联函数保持原样文本。
7. **编译失败保留上次成功预览**（来自 flatflax）：v0.1.1 已实现，本轮回归保留并补断言。
8. **往返测试对齐**（来自 flatflax「覆盖支持子集」）：`verify-core.mjs` 增补多行 `#set text(...)`/`#set par(...)`、嵌套括号、字符串内括号、连续保存两次、空/仅标题/图片/表格/批注/修订往返与双路径恢复断言。

## 4. 暂不重构及原因

| 项 | 原因 |
|---|---|
| 增量渲染 / WASM 编译器 / Tinymist LSP | TypDoc 走 Rust 内嵌 `typst 0.13.1` 全量编译 + SVG 预览（防抖 450ms），已离线可用；改 LSP/增量渲染属于大工程，与本轮修复目标无关 |
| 文件尾部 embedded state 注释 | TypDoc 的 `.typz` 已有独立 `state.json` 通道，不污染 `main.typ`；纯 `.typ` 保持干净可互操作，不引入 base64 尾注 |
| Markdown 视图 / Live cursor 双缓冲 | TypDoc 产品定位不暴露源码编辑，无此视图 |
| 把正文中间的 `#set`/`#let` 路由进 preamble | 会改变外部 `.typ` 的既有语义与 v0.1.2 已验收行为（verbatim 折叠保留），留待后续单独评估 |
| 类型化代码围栏 / Math 节点 / 参考文献 | 超出本轮 P0 范围，且对应功能未在 TypDoc 建模 |
| 文件代次队列 / 自动保存 2000ms | TypDoc 草稿自动保存与快照机制已覆盖；本轮不改文件生命周期 |

## 5. 参考来源登记

见 `NOTICE.md` 新增行：`flatflax/typst-editor`（许可证未确认，只读思路，未复制代码）、`Explosion-Scratch/typst-wysiwyg`（许可证未确认，只读思路，未复制代码）；`ortic/typst-wysiwyg` 已在表内（MIT）。
