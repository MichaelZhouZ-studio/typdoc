# TypDoc 技术债清单（v0.1.2 更新）

> 本轮（v0.1.2）优先修复 `.typz` 保存丢包 / `unclosed delimiter`、画布源码裸露、Ribbon 重叠，
> 并重做 Word 式审阅/批注与快捷键；以下为仍未完全处理的事项，均已评估不阻塞 v0.1.2 编辑主流程。
> 后续处理时请同步补回归断言。

| # | 事项 | 来源 | 风险 | 计划 | 状态 |
|---|---|---|---|---|---|
| 1 | 恢复 Word 式自定义标题栏（`decorations:false`） | v0.1.0 引入，v0.1.1 回退原生 | 中：拖拽/最大化/关闭层级在 capabilities 不全时不稳定；v0.1.2 明确保持 `decorations:true` 不恢复 | 后续版本：补齐 `core:window:allow-start-dragging` / `minimize` / `toggle-maximize` / `close` 并人工验证后再切回 | 暂缓 |
| 2 | 删除未使用的 `Sidebar.tsx` 与旧 `.sidebar` / `.brand` / `.nav-item` 样式 | v0.1.0 引入 Word 窄导航后遗留 | 低：死代码可能被误用 | 随样式模块拆分一并清理 | 下轮 |
| 3 | 布局断言目前为源码/CSS 静态检查（`verify-core.mjs` 第 14、20 项） | v0.1.1 新增，v0.1.2 扩充 | 中：不能捕获运行时尺寸为 0 / 列宽被挤压 / 按钮文字真实溢出 | 下轮引入轻量 DOM 测试或 WebView 启动冒烟，断言 `.canvas-column`、`.paper`、`.nav-panel`、`.side-panel` 计算宽度 > 0 且 Ribbon 按钮 `scrollWidth <= clientWidth` | 下轮 |
| 4 | 全局基础控件样式（`button/input/select/textarea` 重置）仍在 `global.css` | 历史遗留 | 低：新组件需显式覆盖高度/宽度 | 下轮收敛为 `@layer base` 或组件级样式；禁止新增宽泛后代选择器 | 下轮 |
| 5 | 字体枚举首次调用会触发 Typst 字体库扫描 | v0.1.1 改动（`list_system_fonts` 改为 FontBook 真实族名） | 低：首次启动略有延迟（OnceLock 缓存后复用） | 可接受；若启动耗时明显，改为后台预热 | 观察 |
| 6 | 开始页/开始选项卡/文件页面像素级微调 | v0.1.0 复刻未做逐像素截图循环 | 低：不影响可用性 | 按用户截图做第二轮视觉校准 | 下轮 |
| 7 | `Noto Serif CJK SC` 在本机不存在，实际安装为 `Noto Serif SC` | 环境差异 | 低：已通过别名映射与去不存在字体处理 | 文档/默认链继续保留规范名，运行时按真实字体映射 | 已缓解 |
| 8 | C 盘空间长期接近写满，`C:\typdoc-target` 占用约 4GB+，其中 `release\build\typdoc` 会累积多份约 287MB 的历史 `.lib`/`.rlib` 输出 | v0.1.2 构建时暴露（`link.exe` exit 1201 / `ENOSPC`） | 高：会导致链接与 NSIS/MSI 打包失败 | 构建前清理过期哈希目录；将 `TMP`/`TEMP` 指向 D 盘等可用空间；长期应把 `CARGO_TARGET_DIR` 迁到空间充足的分区或扩容 C 盘 | 待处理 |
| 9 | v0.1.2 代码修复集中在单个提交 `5e6ae6c` | 本轮提交时合并 | 低：回溯粒度较粗，但已通过 CHANGELOG 与 `verify-core.mjs` 20 项分组断言弥补 | 后续修复轮恢复「每模块通过后单独 commit」；必要时用 `git log -p` 按文件核查 | 已记录 |
| 10 | 修订/批注重开恢复依赖文本上下文锚点（前后 24 字符） | v0.1.2 新增 `sidecarMarks.ts` | 中：同一锚点在文中重复出现时 `locateAnchor` 可能匹配到首个片段而非原位置；锚点丢失时只保留批注卡片 | 后续引入稳定块 ID 或保存扁平偏移 + 内容校验；在审阅面板提示恢复位置可能漂移 | 观察 |
| 11 | `verify-core.mjs` 的 v0.1.2 断言为纯函数/静态字符串检查，`SidePanel`、`Ribbon` 渲染逻辑未做 DOM 级交互测试 | v0.1.2 新增 | 中：快捷键/拖拽/内联批注卡片的行为只能靠人工点测 | 下轮补 DOM 测试（jsdom + React Testing Library）覆盖审阅接受/拒绝、批注草稿保存/取消、快捷键分发 | 下轮 |
| 12 | 保存时 `validate_compile` 会对整篇文档做一次完整 Typst 编译校验，大文档保存延迟增加 | v0.1.2 新增 | 低：大文档保存可能多出数百毫秒 | 可接受；必要时按文档规模阈值切换为仅做括号校验 + 后台编译 | 观察 |
