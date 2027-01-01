# NOTICE — 参考来源与许可证说明（TypDoc v0.1.3）

本项目在开发 v0.0.1–v0.1.3 时阅读了下列公开项目与产品公开文档的架构、交互与设计思路，并在此基础上**独立实现**。
未复制任何 GPL 等限制性代码，未复制微软 Word 的 logo、商标、专有图标或截图资源，
也未打包任何商业字体文件（仅按字体名引用系统字体）。
各参考项目的许可证以各自仓库当前 `LICENSE` 文件为准；下表为开发时核对结果，
其中标注「未确认」的项目请在后续版本引入其具体代码或资产前再次核实。

| 参考来源 | 核对许可证 | 参考范围（仅思路，未复制代码） |
|---|---|---|
| `ortic/typst-wysiwyg` | MIT（仓库 `LICENSE`，Copyright Ortic） | 结构化文档模型思路、Word 式 Ribbon、非建模内容原样保留策略；v0.1.3 进一步参考 `src/serialize.ts`、`src/typimport.ts`：全量转义行首与行内危险字符、函数形式内联标记、`readBalancedFrom`/`splitTopLevel`/`isBalanced` 平衡扫描、`scanTopLevel` 注释感知顶层扫描、未知构造 raw 降级、状态双路径（见 `docs/architecture-borrowing.md`） |
| `Explosion-Scratch/typst-wysiwyg` | 未确认（仓库页与 `main/LICENSE` 均返回 404） | 增量渲染、Tinymist LSP、页面缩略图/大纲设计参考 |
| `mwb0350/marklight` | Apache-2.0 | Tauri 2 + TipTap 分层架构、`assets/` 目录管理 |
| `hrkkk/MoJian` | 未确认（仓库页与 `main/master/LICENSE` 均返回 404） | Tauri 2 + TipTap 桌面编辑器工程结构 |
| `Web3dGuy/tauri-theme` | MIT | CSS 自定义属性语义 token 结构、渲染前应用主题避免闪烁 |
| `@raazkhnl/rk-editor-ui` | MIT（npm 包元数据核对） | Word 风格 UI chrome、light/dark/auto 三态切换 |
| `CasualOffice/opencalc` | Apache-2.0 | 浅/深色设计 token 组织方式 |
| Typesetter `.typz` 格式规范 | 规范说明 | ZIP 容器：根目录 `typst.toml` + `main.typ` + 资源目录，可选 sidecar 状态文件 |
| `MichaelZhouZ-studio/Typst-Writing-zh_cn` | MIT | 中文排版默认配置（CJK 字体、首行缩进、A4 边距）与编译/预检流程参考 |
| `pointless-size` Typst 宏包 | MIT | 中文字号号数映射（`zh()` / `zihao()`），默认五号 `zh(5)` = 10.5pt |
| [`yadav-kapil/fluent-ui-sample-design`](https://github.com/yadav-kapil/fluent-ui-sample-design) | 未确认（`main/LICENSE` 返回 404；任务规格标注 MIT，引入具体代码前须复核） | Word Web 版 Fluent UI 复刻的 Ribbon / Backstage / Style Gallery 布局与控件顺序参考（只读思路） |
| [`raazkhnl/rk-word-editor`](https://github.com/raazkhnl/rk-word-editor)（含 `@raazkhnl/rk-editor-ui`） | MIT（已核对 `main/LICENSE`，Copyright 2026 RaaZ Khanal） | Word 风格 toolbar / menubar / find bar / status bar / outline 周边组件交互参考（只读思路） |
| FidusWriter Typst export filter（[FidusWriter](https://github.com/FidusWriter/FidusWriter)） | 未确认（引入具体代码前须核对） | 表格 `#table` 生成、colspan/rowspan → `table.cell()`、图片资源打包思路参考 |
| [`zhyzetton/simple-editor`](https://github.com/zhyzetton/simple-editor) | MIT（已核对 `main/LICENSE`，Copyright 2026 MD编辑器 contributors） | Tauri 2 + React + TipTap 工作区与 `assets/` 图片组织方式参考 |
| [`microsoft/fluentui-system-icons`](https://github.com/microsoft/fluentui-system-icons) / [`@fluentui/react-icons`](https://www.npmjs.com/package/@fluentui/react-icons) | MIT | 界面图标语义集（已作为 npm 运行依赖安装，MIT 声明随依赖保留） |
| Microsoft Word 官方产品帮助（审阅、修订、批注公开文档，如「在 Word 中跟踪更改」） | 文档参考（只读思路，未复制文本/截图/图标） | v0.1.2 Word 式审阅与批注重构的交互思路：修订开启后直接编辑、插入下划线/删除删除线、逐条及全部接受/拒绝、批注卡片锚定正文高亮、Ribbon 分组与提示条位置 |
| [`flatflax/typst-editor`](https://github.com/flatflax/typst-editor) | 未确认（仓库未展示明确 `LICENSE`，引入具体代码前须核对） | 只读思路：ProseMirror ↔ Typst 往返测试覆盖支持子集、raw-source 节点回退、编译失败保留上次成功渲染并显示诊断、原生文件保存/关闭保护 |
| [`Explosion-Scratch/typst-wysiwyg`](https://github.com/Explosion-Scratch/typst-wysiwyg) | 未确认（仓库 `main/LICENSE` 返回 404，仅只读思路） | 只读思路：源码与渲染解耦、增量渲染、富错误下编辑器仍可用、页面/大纲/版本历史交互 |
| [`Explosion-Scratch/typst-wysiwyg`](https://github.com/Explosion-Scratch/typst-wysiwyg)（液态玻璃视觉） | 未确认（仅观察视觉语言，未复制代码） | v0.1.5 液态玻璃双色皮肤：提取「半透明表面 + backdrop-filter 模糊 + 高光边框 + 柔和阴影」token 思路，全部 CSS 自写（见 `docs/ui-borrowing.md` 第 3 节） |

## 第三方运行依赖（主要）

- Tauri 2 / `tauri-plugin-dialog` / `tauri-plugin-single-instance`：Apache-2.0 或 MIT（双许可）
- React / React DOM：MIT
- TipTap / ProseMirror（`@tiptap/core`、`@tiptap/pm`、`@tiptap/starter-kit` 及扩展）：MIT
- Rust crates：`typst` / `typst-pdf` / `typst-svg` / `typst-kit` 0.13.1（Apache-2.0）、
  `serde` / `serde_json`（MIT 或 Apache-2.0）、`zip`（MIT 或 Apache-2.0）、
  `chrono`（MIT 或 Apache-2.0）、`comemo`（MIT 或 Apache-2.0）、`base64`（MIT/Apache-2.0）
- Vendored 宏包：`src-tauri/resources/pointless-size/` 为 `@preview/pointless-size:0.1.3`
  的 MIT 许可源码（用于离线编译，含原 `LICENSE`），未打包任何字体文件。
- 界面图标：`@fluentui/react-icons`（**Fluent UI System Icons**，Microsoft 开源，**MIT** 许可证），
  MIT 声明随依赖与 `package-lock.json` 保留；图标仅作功能语义映射（`src/components/FluentIcons.tsx`），
  未复制微软 Word 产品 logo、商标或截图资源。自绘部分仅限文档徽标与缩略图示意。

完整依赖及版本见 `package-lock.json` 与 `src-tauri/Cargo.lock`。

## 字体与商标

- TypDoc 不包含、不分发任何字体文件；默认配置仅引用系统字体名 `DengXian`（等线），
  回退链为 `SimSun`、`Noto Serif CJK SC`。字体是否可商用由用户按本机授权自行确认。
- 「TypDoc」名称与图标归属本项目权利人，详见 `LICENSE` 中的保留署名条款占位。

## 许可证总述

本项目源码采用 `LICENSE` 所载 **Business Source License 1.1 + 保留署名条款（占位）**，
属于 **Source Available, not OSI Open Source**。正式发布前须填写 `LICENSE` 中的
Licensor / Additional Use Grant / Change Date / Change License 参数并完成法务复核。


## v0.1.6 新增登记

- 页眉/页脚、文本框、目录下拉的预设缩略图为 TypDoc 自绘 CSS（仅按功能命名：空白/三栏/边线型/简单编号等），未使用任何第三方图片、微软截图或商标资源。
- 样式库、页面设置四页签、交叉引用对话框的布局结构参考用户提供的 Word 截图对照手工实现，未复制现成代码；图标沿用 `@fluentui/react-icons`（MIT）。
- 主题「皮肤 × 模式」模型、样式定义 `StylePack` 结构、`.docx` 互操作评估均为本项目原创设计。
## v0.1.8 新增登记

- 未新增第三方运行时依赖；未复制任何参考项目代码。`docs/word-reference.md` 仅引用 Microsoft 官方帮助、Word JavaScript API、快捷键文档、Normal.dotm 样式说明、ISO/IEC 29500、python-docx 与 Typst 文档作为概念/字段对照，未摘录正文内容。
- 校准脚本 `scripts/measure-layout.mjs` 仅作为开发期离线测量工具调用本机已安装的 Microsoft Edge headless，不随安装包分发，不引入外部依赖。

## v0.1.10 新增登记

- 新增运行时依赖 `tauri-plugin-updater`（Tauri 官方插件，MIT OR Apache-2.0），仅按官方静态更新清单 + minisign 验签机制使用，未修改插件、未重新发明更新协议。其传递依赖（reqwest/minisign-verify 等）随官方插件引入。
- 更新源中的 `ghfast.top` 与 `ghproxy.net` 为第三方 GitHub 加速公共服务，仅用于代理 release 资产（安装包）与更新清单 JSON 的下载；本项目与其无任何隶属或担保关系，失败时自动回退 GitHub 直连并保留手动下载入口。
- 更新签名密钥（minisign）私钥存于发布者本机仓库外位置，未提交进本仓库；`tauri.conf.json` 仅含公钥。

## v0.1.11 新增登记

- **未新增任何第三方运行时依赖**（前端与 Rust 均零新增）；`.docx` 互操作（OOXML 导入/导出）为 TypDoc 自研实现（`src-tauri/src/commands/docx.rs`），仅参照 ISO/IEC 29500 WordprocessingML 公开规范与 python-docx 公开文档的概念/字段命名，未复制任何参考项目代码或资源，未调用 Microsoft Word 组件、未使用其商标或图标。
- 表格下拉 portal 与表布局分组为纯前端/ CSS 调整，沿用既有 `@fluentui/react-icons`（MIT）图标集，未新增图标或资源。
