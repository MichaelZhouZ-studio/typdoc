# UI 皮肤借鉴与复刻记录（v0.1.5 更新液态玻璃）

> 参考项目仅用于对照布局/交互与 token 组织思路，不复制代码、不复制微软 Word 商标/截图/专有图标。
> 图标使用 Fluent UI System Icons（MIT，`@fluentui/react-icons`）；来源登记见 `NOTICE.md`。

## 1. 参考项目 UI 写法摘要

| 项目 | 可借鉴点 | TypDoc 落地 |
|---|---|---|
| `ortic/typst-wysiwyg`（MIT） | Word 式 Ribbon 分组（Home/Layout/Insert/View），组内控件紧凑排布；**窄窗放不下的组收进溢出菜单/横向滚动**而不是换行叠字；模板选择器以卡片呈现 | Ribbon 分组顺序维持 Word 截图：开始=剪贴板/字体/段落/样式/编辑/批注与模式；插入=表格/插图/链接；视图=显示；审阅=批注/修订/修订处理。窄窗由 `.w-ribbon{overflow-x:auto}` 横向滚动 + `flex:0 0 auto` 禁止压缩，不叠字 |
| `Explosion-Scratch/typst-wysiwyg`（许可证未确认，只读思路） | Google Docs 式顶栏工具栏 + 侧栏；页面缩略图/大纲/版本历史面板；紧凑密度备选 | 左侧导航面板保留「标题/页面/结果」三 tab；右侧面板「批注/审阅/预览/版本历史」四 tab + 计数徽标；版本历史用左侧列表 + 右侧 diff |
| `flatflax/typst-editor`（未确认许可证，只读思路） | 语义化 CSS token；System/Light/Dark 正交；渲染前恢复主题防首帧闪烁 | `tokens.css` 定义 `--accent`、`--surface`、`--border`、`--text` 等语义变量；`ThemeProvider` 支持浅色/深色/跟随系统/经典蓝，`index.html` 渲染前预应用主题缓存 |

## 2. 本轮复刻落地项（对照截图）

- **开始页**：左侧 72px 窄导航（开始/新建/打开/账户/选项）、「⌄ 新建 + 更多模板」行、空白文档卡片、胶囊标签（最近/收藏夹/与我共享）、搜索、名称/修改日期列；未实现的模板卡片与「与我共享」禁用并注明「尚未实现」。
- **开始选项卡 Ribbon**：标签行水平单行、`white-space:nowrap`；剪贴板（粘贴大按钮 + 剪切/复制/格式刷竖排）、字体（字体/字号下拉 + 增/减字号 + 清除格式 + B/I/U/S/上下标/文本效果/突出显示/字体颜色）、段落（列表/缩进/对齐/行距/底纹/边框）、样式库、编辑（查找/替换/选择）、批注与模式；未实现按钮统一 `disabled` + `title="尚未实现：…"`。
- **文件页面 Backstage**：左侧功能栏顺序与截图一致；模板/导出/共享入口做「禁用或说明页」处理，不留点了没反应的按钮。
- **导航面板 / 状态栏**：导航三 tab；状态栏字数/语言/模式/保存态/专注/预览/打印布局/缩放滑块。
- **右侧面板**：默认 280px，拖拽 220–560px，可关闭；关闭后画布变宽，不覆盖 Ribbon/画布；窄窗由 `flex:0 1 auto` 收缩不自动折叠。
- **语义 token**：`surface / surface-2 / border / text / text-muted / accent` 统一在 `tokens.css`，组件不直接写死颜色（图标色除外）；新增调色板只需扩展 `[data-theme]` 变量块。
- **首帧防闪烁**：`index.html` 内联脚本读取 `localStorage` 主题并立即设置 `data-theme`；加载完成后再同步系统主题缓存。
- **死样式清理**：删除 `Sidebar.tsx` 与 `.sidebar/.brand/.nav-item/.ribbon-*` 遗留规则。

## 3. 液态玻璃 / 毛玻璃双色视觉（v0.1.5 提取）

> 来源：`Explosion-Scratch/typst-wysiwyg`（许可证未确认，仅观察其 Fro/Frosted 双色皮肤思路：半透明表面 + `backdrop-filter` 模糊 + 柔和阴影 + 多层描边，浅/深两套；**只提取视觉 token 思路，不复制其 CSS/组件代码**）。
> 另参考 Apple Liquid Glass / Windows Acrylic 公开设计语义（不涉及代码）。

### 3.1 语义 token（`src/styles/tokens.css`）

| token | 浅色玻璃（`glass-light`） | 深色玻璃（`glass-dark`） | 用途 |
|---|---|---|---|
| `--glass-surface` | `rgba(255,255,255,.55)` | `rgba(30,41,59,.55)` | Ribbon/面板/状态栏主表面 |
| `--glass-surface-strong` | `rgba(255,255,255,.74)` | `rgba(30,41,59,.72)` | 弹出层/输入框/选中卡片 |
| `--glass-border` | `rgba(255,255,255,.65)` | `rgba(255,255,255,.14)` | 高光描边 |
| `--glass-shadow` | `0 8px 32px rgba(31,58,110,.12)` | `0 8px 32px rgba(0,0,0,.45)` | 浮层柔和阴影 |
| `--glass-blur` | `22px` | `26px` | `backdrop-filter` 模糊半径 |
| `--glass-tint-a/b/c` | 蓝/紫/青 低饱和渐变光斑 | 深蓝/靛/青 暗色光斑 | 页面背景 mesh 渐变 |
| `--glass-saturate` | `1.5` | `1.35` | 背景饱和度增强 |

浅/深两套玻璃皮肤作为 **可切换皮肤** 加入主题系统（`ThemeMode` 新增 `glass-light` / `glass-dark`），
与 `light` / `dark` / `auto` / `classic-blue` 并存；`auto` 仍解析为系统明暗的普通主题。
首帧防闪烁：`index.html` 预应用脚本把新增值原样写入 `data-theme`，无需额外逻辑即可生效。

### 3.2 落地范围

- `body`：三处 `radial-gradient` 光斑叠底（`background-attachment: fixed`），随主题切换明暗。
- `.w-ribbon` / `.w-tab-row` / `.word-start-nav` / `.nav-panel` / `.side-panel` / `.editor-statusbar` / `.track-changes-bar` / `.ruler`：
  `background: var(--glass-surface)` + `backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate))` + 1px 高光边框 + 柔和阴影。
- `.paper`（纸张）保持高不透明度（`rgba(255,255,255,.94)` / 深色 `#1c2028`），保证正文可读性不被背景干扰。
- 按钮/输入框/卡片：`--card`、`--input-bg`、`--hover` 在玻璃皮肤下改为半透明，边框使用 `--glass-border`。
- 旧主题（浅色/深色/经典蓝）无 `--glass-*` 依赖，保持 v0.1.4 视觉不回退。

## 4. 明确不复制

- 不复制微软 Word 的 logo、产品图标、界面截图或专有资源；不整体套用参考项目源码；仅保持布局语义与交互结构一致。
- 液态玻璃皮肤只借鉴“半透明 + 模糊 + 高光边框 + 柔和阴影”的视觉语言，所有 CSS 为自写。


## 4. v0.1.6：主题「皮肤 × 模式」与截图组件

- **主题模型重构**：`ThemeMode` 由平铺值改为「皮肤（builtin / glass / classic-blue）× 模式（light / dark / system）」组合 token：
  `light / dark / system / classic-blue / glass-light / glass-dark / glass-system`；旧值 `auto` 自动迁移为 `system`，旧 6 个选项映射不丢用户选择。
  两套跟随系统：**跟随系统（内置）** 与 **跟随系统（液态玻璃）**；经典蓝保留为手动预设，不参与跟随系统（选项页禁用模式下拉并说明）。
  `index.html` 首帧预应用脚本同步支持 `glass-system` 与 `classic-blue`，重启保持选择且首帧不闪。
- **新增组件 token 复用**：样式库展开菜单（`.w-ribbon-menu`）、页眉页脚/文本框/目录下拉、四页签页面设置对话框、文本框节点（`.typst-textbox`）全部使用 `--card/--fg/--border/--accent/--page-white` 等语义 token；玻璃皮肤下 `.w-ribbon-menu` 与 `.modal` 共用 `--glass-surface-strong` + `backdrop-filter`，双色明暗可读。
- **合规**：图标继续使用 Fluent UI System Icons（MIT，`@fluentui/react-icons`）；预设缩略图为 CSS 自绘；未使用微软截图/商标资源。
