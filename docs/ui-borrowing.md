# UI 皮肤借鉴与复刻记录（v0.1.4）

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

## 3. 明确不复制

- 不复制微软 Word 的 logo、产品图标、界面截图或专有资源；不整体套用参考项目源码；仅保持布局语义与交互结构一致。
