#!/usr/bin/env node
/**
 * 组件级（DOM 结构）检查（v0.1.4）：用 react-dom/server 真实渲染 Ribbon / SidePanel，
 * 断言三栏组件关键结构、Ribbon 分组顺序、未实现按钮禁用态、审阅右栏实时渲染修订与批注卡片。
 * 不依赖浏览器或 Tauri 运行时。
 */
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

const entry = `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ribbon } from './src/components/Ribbon.tsx';
import { NavigationPanel, SidePanel } from './src/components/EditorSidePanels.tsx';
import { PageRenderLayer } from './src/components/PageRenderLayer.tsx';
import { ApplyStylesDialog, CreateStyleDialog, HeaderFooterDialog, PageSetupDialog, TextBoxDialog, TocDialog } from './src/components/WordFeatureDialogs.tsx';
import { TablePropertiesDialog, SplitCellDialog, DeleteCellsDialog, InsertTableDialogEx } from './src/components/TableDialogs.tsx';
import { CrossReferenceDialog } from './src/components/InsertDialogs.tsx';
import { UpdateDialog } from './src/components/UpdateDialog.tsx';
import { DocxReportDialog } from './src/components/DocxReportDialog.tsx';
import { UPDATE_SOURCES } from './src/services/updaterSources.ts';
import { defaultHeaderFooter, defaultPageSetup, parseTypstToModel } from './src/editor/typstModel.ts';
import { EditorPage } from './src/pages/EditorPage.tsx';
import { SettingsPage } from './src/pages/SettingsPage.tsx';
import { buildDefaultTypstSource, DEFAULT_SETTINGS } from './src/services/defaults.ts';
import { buildLayoutCssVars, extractLayoutMetrics, caretPageFromOffset, parsePageMarginsPt } from './src/editor/pageGeometry.ts';
export { React, renderToStaticMarkup, Ribbon, SidePanel, NavigationPanel, PageRenderLayer, ApplyStylesDialog, CreateStyleDialog, HeaderFooterDialog, PageSetupDialog, TextBoxDialog, TocDialog, TablePropertiesDialog, SplitCellDialog, DeleteCellsDialog, InsertTableDialogEx, CrossReferenceDialog, UpdateDialog, DocxReportDialog, UPDATE_SOURCES, defaultHeaderFooter, defaultPageSetup, parseTypstToModel, EditorPage, SettingsPage, buildDefaultTypstSource, DEFAULT_SETTINGS, buildLayoutCssVars, extractLayoutMetrics, caretPageFromOffset, parsePageMarginsPt };
`;

const out = buildSync({
  stdin: { contents: entry, resolveDir: root, loader: 'tsx' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
}).outputFiles[0].text;
const dir = mkdtempSync(join(tmpdir(), 'typdoc-dom-'));
const file = join(dir, 'dom.cjs');
writeFileSync(file, out);
const { renderToStaticMarkup, Ribbon, SidePanel, NavigationPanel, PageRenderLayer, React, ApplyStylesDialog, CreateStyleDialog, HeaderFooterDialog, PageSetupDialog, TextBoxDialog, TocDialog, CrossReferenceDialog, UpdateDialog, DocxReportDialog, UPDATE_SOURCES, defaultHeaderFooter, defaultPageSetup, parseTypstToModel, EditorPage, SettingsPage, buildDefaultTypstSource, DEFAULT_SETTINGS, buildLayoutCssVars, extractLayoutMetrics, caretPageFromOffset, parsePageMarginsPt, TablePropertiesDialog, SplitCellDialog, DeleteCellsDialog, InsertTableDialogEx } = createRequire(import.meta.url)(file);

let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};

const selection = {
  font: 'DengXian', sizeValue: 'zh:5', sizeLabel: '五号', style: '正文',
  bold: false, italic: false, underline: false, strike: false, highlight: false,
  color: '#000000', align: 'left', bulletList: false, orderedList: false,
};
const noop = () => {};
const ribbonProps = {
  editor: null, selection, tab: 'home', onTabChange: noop, fonts: ['DengXian', 'SimSun'],
  mode: 'edit', onModeChange: noop, showNav: true, showRuler: false, showPreview: true, zoom: 100,
  onToggleNav: noop, onToggleRuler: noop, onTogglePreview: noop, onToggleFullscreen: noop,
  onZoomChange: noop, onAddComment: noop, onAcceptAllSuggestions: noop, onRejectAllSuggestions: noop,
  onInsertImage: noop, onInsertLink: noop, onInsertTable: noop, onFind: noop, onReplace: noop,
  onPrint: noop, onExportPdf: noop, onSave: noop, onSaveAs: noop, onBack: noop,
  onOpenBackstage: noop, onNotify: noop,
  renderMode: 'off', onRenderModeChange: noop,
  showGrid: false, onToggleGrid: noop, designId: 'classic', onApplyDesign: noop, onApplyLayout: noop,
  onInsertMath: noop, onInsertFootnote: noop, onInsertToc: noop, onInsertPageBreak: noop,
  onInsertCrossRef: noop, onInsertBibliography: noop, onImageWidth: noop, onImageCaption: noop,
  onOpenHelp: noop, onOpenShortcuts: noop, onOpenFeedback: noop, onOpenDocs: noop, onCheckUpdate: noop,
  customStyles: [], onApplyStyle: noop, onOpenCreateStyle: noop, onOpenApplyStyles: noop,
  headerFooter: { preset: 'blank', headerText: '', headerLeft: '', headerCenter: '', headerRight: '', footerText: '', showPageNumber: false, firstPageDifferent: false, headerFirst: '', footerFirst: '', oddEvenDifferent: false, headerEven: '', footerEven: '', headerDistanceCm: 1.25, footerDistanceCm: 1.25 },
  onApplyHeaderFooterPreset: noop, onOpenHeaderFooterEdit: noop, onRemoveHeaderFooter: noop,
  onInsertTextBox: noop, onOpenPageSetup: noop, onInsertTocStyle: noop, onRemoveToc: noop,
  tableApi: {
    inTable: false, showGridlines: false, onToggleGridlines: noop,
    onOpenProperties: noop, onOpenSplitCell: noop, onOpenDeleteCells: noop,
    merge: noop, insertRowAbove: noop, insertRowBelow: noop, insertColumnLeft: noop, insertColumnRight: noop,
    deleteRow: noop, deleteColumn: noop, deleteTable: noop, splitTable: noop,
    distributeRows: noop, distributeColumns: noop, autoFit: noop, setRowHeightPt: noop,
    setCellVerticalAlign: noop, setCellTextAlign: noop, toggleHeaderRepeat: noop, cycleTextDirection: noop,
    select: noop, insertTableAt: noop,
  },
};
const renderRibbon = (patch) => renderToStaticMarkup(React.createElement(Ribbon, { ...ribbonProps, ...patch }));

// 1. 标签行单行结构：10 个标签 + 文件按钮存在
const home = renderRibbon({ tab: 'home' });
for (const label of ['文件', '开始', '插入', '绘图', '设计', '布局', '引用', '邮件', '审阅', '视图', '帮助']) {
  ok(home.includes(`>${label}<`), `Ribbon 标签行缺少：${label}`);
}
ok(home.includes('w-tab-row'), 'Ribbon 标签行容器存在');
ok(home.includes('w-ribbon'), 'Ribbon 容器存在');

// 2. 开始选项卡分组顺序：剪贴板 → 字体 → 段落 → 样式 → 编辑 → 批注与模式
const order = ['剪贴板', '字体', '段落', '样式', '编辑', '批注与模式'];
let last = -1;
for (const name of order) {
  const idx = home.indexOf(`<span>${name}</span>`);
  ok(idx > last, `开始选项卡分组顺序错误：${name}`);
  last = idx;
}

// 3. 未实现按钮禁用 + tooltip（不能出现点了只弹提示的假按钮）
const buttonHas = (html, attrText) => {
  const tags = html.match(/<button[^>]*>/g) ?? [];
  return tags.some((t) => t.includes(attrText));
};
const disabledWith = (html, attrText) => buttonHas(html, attrText) && (html.match(/<button[^>]*>/g) ?? []).some((t) => t.includes(attrText) && t.includes('disabled'));
for (const label of ['下标（尚未实现）', '上标（尚未实现）', '文本效果（尚未实现）', '字符边框（尚未实现）', '多级列表（尚未实现）', '排序（尚未实现）', '编辑标记（尚未实现）', '段落边框（尚未实现）']) {
  ok(disabledWith(home, `title="${label}"`), `未实现按钮应 disabled 且有 tooltip：${label}`);
}
ok(disabledWith(home, 'title="尚未实现：共享与协作（仅本地处理）"'), '共享按钮应禁用并说明');
// v0.1.6：主行样式块全部可用（正文/无间隔/标题1/标题2/标题/副标题），不再有禁用假样式
for (const styleLabel of ['正文', '无间隔', '标题 1', '标题 2', '标题', '副标题']) {
  const card = (home.match(/<button[^>]*>/g) ?? []).find((t) => t.includes('w-style-card') && !t.includes('disabled'));
  ok(Boolean(card), '样式库主行应存在可用样式卡片');
  ok(home.includes(`>${styleLabel}</button>`), `样式库主行缺少样式块：${styleLabel}`);
}

// 4. 插入 / 视图 / 审阅选项卡分组
const insert = renderRibbon({ tab: 'insert' });
for (const g of ['表格', '插图与对象', '页面与引用', '加载项（仅入口）']) ok(insert.includes(`<span>${g}</span>`), `插入选项卡缺少分组：${g}`);
for (const b of ['公式', '脚注', '链接', '交叉引用', '目录', '分页符', '参考文献']) ok(insert.includes(`aria-label="${b}"`), `插入选项卡缺少点亮按钮：${b}`);
ok(disabledWith(insert, 'title="尚未实现：第三方加载项，仅保留入口"'), '第三方加载项只留禁用入口');
const view = renderRibbon({ tab: 'view' });
for (const g of ['导航面板', '标尺', '网格', '编译结果', '全屏', '分页预览', '关闭', '缩小', '放大']) ok(view.includes(`aria-label="${g}"`), `视图选项卡缺少：${g}`);
ok(view.includes('真实渲染（阶段 B 原型）'), '视图选项卡应有真实渲染分组');
ok(!view.includes('底图叠影') && !view.includes('底图透明度'), '视图选项卡不得再含底图叠影与透明度滑块文案');
ok(!view.includes('分页视图') && !view.includes('关闭底图'), '视图选项卡旧三项文案应已替换为 分页预览 / 关闭');
ok(!/<input[^>]*type="range"/.test(view), '视图选项卡不得再含透明度 range 滑块');
const designTab = renderRibbon({ tab: 'design' });
for (const preset of ['经典蓝', '水墨', '松石绿', '朱砂', '紫藤']) ok(designTab.includes(`aria-label="${preset}"`), `设计选项卡缺少预设：${preset}`);
const layoutTab = renderRibbon({ tab: 'layout' });
for (const g of ['页面设置', '页边距', '分栏', '段落']) ok(layoutTab.includes(`<span>${g}</span>`), `布局选项卡缺少分组：${g}`);
for (const b of ['A4', 'B5', 'Letter', '横向', '2栏', '缩进2em', '段距0.8']) ok(layoutTab.includes(`aria-label="${b}"`), `布局选项卡缺少按钮：${b}`);
const refsTab = renderRibbon({ tab: 'references' });
for (const g of ['目录', '脚注', '题注与交叉引用', '参考文献']) ok(refsTab.includes(`<span>${g}</span>`), `引用选项卡缺少分组：${g}`);
const helpTab = renderRibbon({ tab: 'help' });
for (const b of ['快速上手', '快捷键', '项目文档', '反馈问题']) ok(helpTab.includes(`aria-label="${b}"`), `帮助选项卡缺少：${b}`);
// 阶段 B：真实渲染层按页渲染并显示模式/透明度
const layer = renderToStaticMarkup(React.createElement(PageRenderLayer, {
  pages: [{ index: 0, svg: '<svg id="p0"></svg>', widthPt: 595.28, heightPt: 841.89 }, { index: 1, svg: '<svg id="p1"></svg>', widthPt: 595.28, heightPt: 841.89 }],
}));
ok(layer.includes('page-render-layer'), '分页预览层应输出容器');
ok(!layer.includes('mode-') && !layer.includes('opacity'), '分页预览层不得含叠影模式类或透明度样式');
ok(layer.includes('data-page-count="2"') && layer.includes('<svg id="p0">') && layer.includes('<svg id="p1">'), '分页预览层应按页输出 SVG');
ok(layer.includes('width:794px') && layer.includes('height:1123px'), '页面帧尺寸应来自真实 pt 几何（A4 → 794×1123px）');
const layerPages = renderToStaticMarkup(React.createElement(PageRenderLayer, { pages: [{ index: 0, svg: '<svg/>', widthPt: 595.28, heightPt: 841.89 }] }));
ok(layerPages.includes('data-page-count="1"') && layerPages.includes('width:794px'), '单页分页预览应按真实几何输出');
ok(renderToStaticMarkup(React.createElement(PageRenderLayer, { pages: [] })) === '', '无真实渲染页时不输出分页预览层');
// 导航面板：页面缩略图使用真实渲染 SVG，回退为页码
const navWithThumbs = renderToStaticMarkup(React.createElement(NavigationPanel, {
  tab: 'pages', onTabChange: noop, headings: [], pageCount: 2, searchQuery: '', onSearchChange: noop,
  searchResults: [], onJumpText: noop, onJumpPage: noop, pageSvgs: ['<svg id="t0"></svg>', ''],
}));
ok(navWithThumbs.includes('nav-page-thumb-svg') && navWithThumbs.includes('<svg id="t0">'), '页面缩略图应渲染真实 SVG');
ok(navWithThumbs.includes('nav-page-thumb-empty'), '无 SVG 的页面应回退为页码占位');
const review = renderRibbon({ tab: 'review' });
for (const g of ['批注', '修订', '修订处理']) ok(review.includes(`<span>${g}</span>`), `审阅选项卡缺少分组：${g}`);
for (const b of ['全部接受', '全部拒绝', '修订开关']) ok(review.includes(`aria-label="${b}"`), `审阅选项卡缺少按钮：${b}`);
// 占位标签页：只剩可用的返回按钮 + 禁用按钮
const draw = renderRibbon({ tab: 'draw' });
ok(draw.includes('本选项卡尚未实现'), '未实现标签页需明确标注');
ok(/<button[^>]*disabled[^>]*>更多功能（尚未实现）<\/button>/.test(draw), '占位页其余按钮需禁用');
// 查看模式：编辑类按钮禁用
const readonlyHome = renderRibbon({ mode: 'view' });
ok(disabledWith(readonlyHome, 'title="加粗 (Ctrl+B)"'), '查看模式下编辑按钮应禁用');

// 5. 侧栏：审阅页签实时显示修订条目 + 接受/拒绝 + 可点击定位
const sideProps = {
  tab: 'review', onTabChange: noop, onClose: noop, width: 280, onWidthChange: noop,
  comments: [], commentDraft: null, onCommentDraftChange: noop, onSaveComment: noop, onCancelComment: noop,
  suggestions: [
    { id: 'rev_1', kind: 'insert', text: '新增文字', status: 'pending', createdAt: '2026-12-31T00:00:00Z', author: 'Zhou Michael' },
    { id: 'rev_2', kind: 'delete', text: '被删文字', status: 'pending', createdAt: '2026-12-31T00:00:00Z', author: 'Zhou Michael' },
  ],
  onAcceptAll: noop, onRejectAll: noop, previewSvg: null, errors: [], warnings: [], compileOk: true,
  onAddComment: noop, onDeleteComment: noop, onLocateComment: noop,
  onAcceptSuggestion: noop, onRejectSuggestion: noop, onLocateSuggestion: noop,
  onTypzHint: noop, isTypz: true, snapshots: [], selectedSnapshot: null, snapshotDiff: [],
  onSelectSnapshot: noop, onRestoreSnapshot: noop, onCleanupSnapshots: noop,
};
const renderSide = (patch) => renderToStaticMarkup(React.createElement(SidePanel, { ...sideProps, ...patch }));
const reviewHtml = renderSide({});
ok(reviewHtml.includes('--side-panel-width:280px'), '右侧面板默认宽 280px');
ok(reviewHtml.includes('side-panel-resizer'), '右侧面板需可拖拽调宽');
ok(reviewHtml.includes('未决修订 2 处'), '审阅面板应实时显示未决修订计数');
ok(reviewHtml.includes('新增文字') && reviewHtml.includes('被删文字'), '审阅面板应渲染修订文本');
ok(reviewHtml.includes('插入修订') && reviewHtml.includes('删除修订'), '审阅面板应区分插入/删除修订');
ok(reviewHtml.includes('点击定位到修订位置'), '修订卡片应可点击定位正文');
ok(reviewHtml.includes('side-tab-count'), '页签应显示计数徽标');
// 审阅为空时的空状态
const emptyReview = renderSide({ suggestions: [] });
ok(emptyReview.includes('未决修订 0 处') && emptyReview.includes('暂无未决修订'), '无修订时显示空状态');
// 批注卡片：作者/时间/内容 + 定位/删除
const commentHtml = renderSide({
  tab: 'comments',
  comments: [{ id: 'c1', quote: '被批注文字', body: '这条批注内容', author: 'Zhou Michael', createdAt: '2026-12-31T00:00:00Z' }],
});
ok(commentHtml.includes('Zhou Michael') && commentHtml.includes('这条批注内容') && commentHtml.includes('被批注文字'), '批注卡片应显示作者/内容/引用');
ok(commentHtml.includes('定位') && commentHtml.includes('删除'), '批注卡片需提供定位与删除');
// 内联批注草稿输入框
const draftHtml = renderSide({ tab: 'comments', commentDraft: { id: 'c2', quote: '选中文字', body: '' } });
ok(draftHtml.includes('<textarea') && draftHtml.includes('保存批注') && draftHtml.includes('取消'), '新建批注应在右栏出现内联输入卡片');
// 编译错误/警告分离展示
const diagHtml = renderSide({ tab: 'preview', compileOk: false, errors: ['第 1 行错误'], warnings: ['一条警告'], previewSvg: '<svg/>' });
ok(diagHtml.includes('失败（1 个错误）') && diagHtml.includes('错误（预览保留上次成功结果）'), '编译失败需明确显示错误并保留上次预览');
ok(diagHtml.includes('警告（不影响预览生成）'), '警告需与错误分开列出');


// ---- v0.1.6：截图 UI 复刻组件级检查 ----
const insertV16 = renderRibbon({ tab: 'insert' });
for (const label of ['页眉和页脚', '文本框', '目录']) {
  ok(insertV16.includes(`aria-label="${label}"`), `插入选项卡缺 v0.1.6 下拉按钮：${label}`);
}
ok(insertV16.includes('页眉和页脚') && insertV16.includes('<span>页眉和页脚</span>'), '插入选项卡应有页眉和页脚分组');
ok(insertV16.includes('<span>文本</span>'), '插入选项卡应有文本（文本框）分组');
const homeV16 = renderRibbon({ tab: 'home' });
for (const cls of ['style-body', 'style-no-spacing', 'style-h1', 'style-h2', 'style-title', 'style-subtitle']) {
  ok(homeV16.includes(`w-style-card ${cls}`), `样式库主行缺卡片类：${cls}`);
}
ok(homeV16.includes('aria-label="展开样式库"') && homeV16.includes('w-ribbon-group-footer'), '样式库应有展开按钮与启动器');
ok(homeV16.includes('aria-label="打开样式窗格"'), '样式组启动器应可打开应用样式窗格');
const layoutV16 = renderRibbon({ tab: 'layout' });
ok(layoutV16.includes('页面设置…') && layoutV16.includes('w-pagesetup-btn'), '布局页签应有页面设置对话框入口');
ok(layoutV16.includes('<span>快捷纸张 / 方向</span>'), '布局页签快捷纸张分组已改名');
const refsV16 = renderRibbon({ tab: 'references' });
for (const label of ['自动目录1', '自动目录2', '自定义目录', '删除目录', '目录库']) ok(refsV16.includes(`aria-label="${label}"`), `引用页签缺目录按钮：${label}`);
const psHtml = renderToStaticMarkup(React.createElement(PageSetupDialog, { initial: defaultPageSetup(), onApply: noop, onSetDefault: noop, onClose: noop }));
for (const t of ['页边距', '纸张', '布局', '文档网格']) ok(psHtml.includes(`>${t}</button>`), `页面设置缺页签：${t}`);
for (const f of ['上边距', '下边距', '左边距', '右边距', '装订线', '装订线位置', '纸张方向', '多页', '应用于', '页面预览']) {
  ok(psHtml.includes(`aria-label="${f}"`), `页面设置缺控件：${f}`);
}
ok(psHtml.includes('取消') && psHtml.includes('确定') && psHtml.includes('设为默认值'), '页面设置底部按钮齐全');
const hfHtml = renderToStaticMarkup(React.createElement(HeaderFooterDialog, { initial: defaultHeaderFooter(), onSave: noop, onRemove: noop, onClose: noop }));
for (const f of ['页眉页脚预设', '首页不同', '奇偶页不同', '页眉距边界', '页脚距边界']) ok(hfHtml.includes(f), `页眉页脚对话框缺：${f}`);
const tfHtml = renderToStaticMarkup(React.createElement(TextBoxDialog, { initial: { text: '盒', vertical: false }, title: '编辑文本框', onSave: noop, onClose: noop }));
ok(tfHtml.includes('文本框内容') && tfHtml.includes('竖排文本'), '文本框对话框缺字段');
const tocHtml = renderToStaticMarkup(React.createElement(TocDialog, { initial: { title: '目录', depth: 3, indent: 'auto' }, onSave: noop, onClose: noop }));
ok(tocHtml.includes('目录标题') && tocHtml.includes('显示级别') && tocHtml.includes('缩进'), '目录对话框缺字段');
const styleHtml = renderToStaticMarkup(React.createElement(CreateStyleDialog, { onSave: noop, onClose: noop }));
ok(styleHtml.includes('样式名称') && styleHtml.includes('加粗') && styleHtml.includes('字号(pt)'), '创建样式对话框缺字段');
const applyHtml = renderToStaticMarkup(React.createElement(ApplyStylesDialog, { styles: [], current: '正文', onApply: noop, onClose: noop }));
for (const label of ['正文', '标题 1', '明显强调', '引用', '不明显参考', '列表段落']) ok(applyHtml.includes(`>${label}`), `应用样式列表缺：${label}`);
const xrefHtml = renderToStaticMarkup(React.createElement(CrossReferenceDialog, {
  headings: [{ level: 1, text: '第一章' }],
  figures: [{ target: 'fig-1', label: '图 1 · 示意图' }],
  onInsert: noop, onClose: noop,
}));
for (const t of ['交叉引用', '引用类型', '引用内容', '包括「见上方/见下方」', '编号分隔符', '插入为超链接', '引用哪一个编号项', '第一章']) {
  ok(xrefHtml.includes(t), `交叉引用对话框缺：${t}`);
}


// ---- v0.1.7：去底图叠影 / 新建空白文档无残留 / 编辑态单层 ----
const blankSettingsV17 = { ...DEFAULT_SETTINGS };
const blankSourceV17 = buildDefaultTypstSource('未命名 5', blankSettingsV17);
const blankParsedV17 = parseTypstToModel(blankSourceV17);
ok((blankParsedV17.doc.content ?? []).every((n) => n.type !== 'table'), '新建空白文档模型不含表格节点');
ok(blankParsedV17.doc.content.length === 2 && blankParsedV17.doc.content[0].type === 'heading' && blankParsedV17.doc.content[1].type === 'paragraph', '新建空白文档模型只有标题与正文占位');
for (const kw of ['Z1', 'Z2', 'W1', 'W2', '验收', '测试表格']) {
  ok(!blankSourceV17.includes(kw), `新建默认源码不含测试残留：${kw}`);
}
const blankDocV17 = {
  name: '未命名 5.typz', path: 'C:/typdoc-smoke/未命名 5.typz', format: 'typz',
  content: blankSourceV17, modifiedAt: new Date().toISOString(), sidecar: null, assetsDir: null, isDraft: true,
};
const editorHtmlV17 = renderToStaticMarkup(React.createElement(EditorPage, {
  doc: blankDocV17, settings: DEFAULT_SETTINGS, settingsVersion: 0, fonts: ['DengXian', 'SimSun'],
  onRegisterGuard: noop, onSave: async () => {}, onSaveAs: async () => {}, onExportPdf: async () => {},
  onBack: noop, onNewBlank: noop, onOpen: noop, onNotify: noop, onOpenBackstage: noop,
}));
ok(editorHtmlV17.includes('class="paper"') || editorHtmlV17.includes('class="paper '), '新建空白文档画布 .paper 存在');
ok(!editorHtmlV17.includes('<table'), '新建后画布 DOM 中不存在 table 元素');
ok(editorHtmlV17.includes('data-render-mode="off"'), '新建文档默认处于编辑态（renderMode=off，单层 HTML）');
ok(!editorHtmlV17.includes('page-render-layer'), '编辑态画布 DOM 不渲染分页预览层（无双层叠加）');
ok(!editorHtmlV17.includes('stage-underlay') && !editorHtmlV17.includes('w-opacity-slider'), '画布 DOM 不含底图叠影类与透明度滑块');
ok(!editorHtmlV17.includes('底图叠影') && !editorHtmlV17.includes('叠影'), '画布 DOM 不含底图叠影文案');
const viewV17 = renderRibbon({ tab: 'view', renderMode: 'pages' });
ok(viewV17.includes('aria-label="分页预览"') && viewV17.includes('aria-label="关闭"'), '视图页签保留 分页预览 / 关闭 两项');
ok(!viewV17.includes('aria-label="底图叠影"') && !viewV17.includes('aria-label="底图透明度"'), '视图页签不存在底图叠影与透明度控件');
const layerNoModeV17 = renderToStaticMarkup(React.createElement(PageRenderLayer, {
  pages: [{ index: 0, svg: '<svg id="only"></svg>', widthPt: 595.28, heightPt: 841.89 }],
}));
ok(layerNoModeV17.includes('aria-label="Typst 真实排版分页预览"') && !layerNoModeV17.includes('opacity'), '分页预览层为只读互斥视图且无叠影透明度');

// ---- v0.1.8：A1–A14 可组件级覆盖项 + 测量驱动布局纯函数 ----
const editorSrcV18 = readFileSync(fileURLToPath(new URL('../src/pages/EditorPage.tsx', import.meta.url)), 'utf8');
const bridgeSrcV111 = readFileSync(fileURLToPath(new URL('../src/services/tauriAdapter.ts', import.meta.url)), 'utf8');
const backstageSrcV111 = readFileSync(fileURLToPath(new URL('../src/pages/BackstagePage.tsx', import.meta.url)), 'utf8');
const appSrcV111 = readFileSync(fileURLToPath(new URL('../src/App.tsx', import.meta.url)), 'utf8');
const globalCssV18 = readFileSync(fileURLToPath(new URL('../src/styles/global.css', import.meta.url)), 'utf8');
ok(editorSrcV18.includes("useState<RenderStageMode>('off')"), 'A6 编辑态默认 renderMode=off');
ok(editorSrcV18.includes('pagesMode && renderPages.length > 0 && (\n                <PageRenderLayer pages={renderPages} />'), '分页预览与编辑态互斥：PageRenderLayer 只在 pages 分支渲染');
ok(editorSrcV18.includes("setEditable(mode !== 'view' && renderMode !== 'pages')"), '分页预览期间编辑层不可编辑');
ok(editorSrcV18.includes("className={`paper${pagesMode && renderPages.length > 0 ? ' is-hidden' : ''}`}"), '分页预览时编辑纸张隐藏（互斥单层）');
ok(globalCssV18.includes('.paper.is-hidden') && globalCssV18.includes('.page-render-layer'), '分页预览样式保留');
ok(caretPageFromOffset(0, 1000, 3) === 1 && caretPageFromOffset(999, 1000, 3) === 1, '光标页估算：第 1 页边界');
ok(caretPageFromOffset(1000, 1000, 3) === 2 && caretPageFromOffset(5000, 1000, 3) === 3, '光标页估算：分页递增并夹到末页');
ok(editorSrcV18.includes('光标约在第') && editorSrcV18.includes('第 {caretPage}/{pageCount} 页'), '横幅/状态栏保留光标页估算与第 X/Y 页');
ok(editorSrcV18.includes('if (success) {') && editorSrcV18.includes('setRenderPages(res.pages)'), '成功分支才更新真实渲染页');
ok(!editorSrcV18.includes('setRenderPages([])') && editorSrcV18.includes('setPreviewSvg(res.pages[0].svg)'), '失败分支不得清空上次成功渲染/预览');
ok(editorSrcV18.includes('setLayoutMetrics(null)'), '编译失败时布局度量回退旧常量');
const samplePreambleV18 = [
  '#set page(paper: "a4", margin: (top: 2.5cm, bottom: 2.5cm, left: 2.5cm, right: 2.5cm))',
];
const marginsV18 = parsePageMarginsPt(samplePreambleV18);
ok(Math.abs(marginsV18.topPt - 70.866) < 0.01 && Math.abs(marginsV18.leftPt - 70.866) < 0.01, '四边页边距 cm→pt 换算（2.5cm≈70.87pt）');
const pageMetricsV18 = {
  widthPt: 595.28,
  heightPt: 841.89,
  baselines: [
    { baselinePt: 80.98, sizePt: 14.7 },
    { baselinePt: 96.08, sizePt: 10.5 },
    { baselinePt: 110.13, sizePt: 10.5 },
    { baselinePt: 124.18, sizePt: 10.5 },
    { baselinePt: 143.96, sizePt: 10.5 },
    { baselinePt: 158.01, sizePt: 10.5 },
  ],
};
const lm = extractLayoutMetrics(pageMetricsV18, samplePreambleV18, 1);
ok(Boolean(lm), 'extractLayoutMetrics 应返回度量');
if (lm) {
  ok(Math.abs(lm.lineHeightPt - 14.05) < 0.05, `行距应为相邻基线差中位数 14.05pt，实际 ${lm.lineHeightPt}`);
  ok(Math.abs(lm.paraAfterPt - 5.73) < 0.1, `段后距应为 5.73pt，实际 ${lm.paraAfterPt}`);
  ok(lm.paraBeforePt === 0 && lm.capacity > 40, '段前 0 + 页容量推导');
  ok(lm.baselinesPt.length === 6 && lm.lineGapsPt.length === 5, '基线序列与相邻基线差序列完整');
  ok(Math.abs(lm.marginTopPt - 70.87) < 0.05, '四边页边距写入度量');
}
const cssVarsV18 = buildLayoutCssVars(lm);
for (const key of ['--td-line-height', '--td-para-before', '--td-para-after', '--td-page-width', '--td-page-height', '--td-margin-top', '--td-margin-right', '--td-margin-bottom', '--td-margin-left', '--td-page-capacity', '--td-baseline-grid']) {
  ok(Boolean(cssVarsV18[key]), `布局 CSS 变量缺失：${key}`);
}
ok(cssVarsV18['--td-line-height'] === '18.73px', `行距应换算为 18.73px（14.05pt*96/72），实际 ${cssVarsV18['--td-line-height']}`);
ok(Object.keys(buildLayoutCssVars(null)).length === 0, '无度量时应返回空对象以回退旧常量');
ok(extractLayoutMetrics(null, samplePreambleV18) === null, '无度量输入返回 null');
ok(extractLayoutMetrics({ widthPt: 595.28, heightPt: 841.89, baselines: [{ baselinePt: 96.08, sizePt: 10.5 }] }, samplePreambleV18) === null, '单行无相邻基线时回退 null');
ok(editorSrcV18.includes('extractLayoutMetrics(res.metrics') && editorSrcV18.includes('layoutCssVars'), 'EditorPage 已注入度量 CSS 变量');
ok(globalCssV18.includes('line-height: var(--td-line-height, 1.75)') && globalCssV18.includes('margin: var(--td-para-before, 0) 0 var(--td-para-after, 0.5em)'), '编辑态 CSS 消费布局变量并带旧常量回退');

// ---- v0.1.9：表格进阶（上下文选项卡 / 插入下拉 / 对话框 / 右键菜单） ----
const tableDialogsSrc = readFileSync(fileURLToPath(new URL('../src/components/TableDialogs.tsx', import.meta.url)), 'utf8');
const tableOpsSrcV19 = readFileSync(fileURLToPath(new URL('../src/editor/tableOps.ts', import.meta.url)), 'utf8');
const tableModelSrcV19 = readFileSync(fileURLToPath(new URL('../src/editor/tableModel.ts', import.meta.url)), 'utf8');
const extensionsSrcV19 = readFileSync(fileURLToPath(new URL('../src/editor/extensions.ts', import.meta.url)), 'utf8');
// 1. 光标不在表格内时上下文选项卡不出现（C10 基线不变）
const homeV19 = renderRibbon({ tab: 'home' });
ok(!homeV19.includes('>表设计<') && !homeV19.includes('>表布局<'), '非表格上下文不得出现表设计/表布局页签');
// 2. 表设计占位（按钮禁用+说明，留 W3-2）
const safeRender = (tabName, patch) => {
  try {
    return renderRibbon(patch);
  } catch (e) {
    throw new Error(`Ribbon 渲染失败（tab=${tabName}）：${String(e.message).slice(0, 160)}`);
  }
};
const tableDesignV19 = safeRender('table-design', { tab: 'table-design', tableApi: { ...ribbonProps.tableApi, inTable: true } });
ok(tableDesignV19.includes('W3-2') && tableDesignV19.includes('表设计'), '表设计页签应有 W3-2 说明占位');
// 3. 表布局页签分组与禁用项（v0.1.11 按 Word 截图重排：表/绘图/行和列/合并/单元格大小/对齐方式/数据）
const tableLayoutV19 = safeRender('table-layout', { tab: 'table-layout', tableApi: { ...ribbonProps.tableApi, inTable: true } });
for (const g of ['表', '绘图', '行和列', '合并', '单元格大小', '对齐方式', '数据']) {
  ok(tableLayoutV19.includes(`<span>${g}</span>`), `表布局页签缺少分组：${g}`);
}
for (const b of ['选择单元格', '选择表格', '查看网格线', '属性', '在上方插入行', '在下方插入行', '在左侧插入列', '在右侧插入列', '删除单元格', '删除行', '删除列', '删除表格', '合并单元格', '拆分单元格', '拆分表格', '高度 1cm', '高度自动', '根据内容', '根据窗口', '固定列宽', '分布行', '分布列', '顶端左对齐', '中部两端对齐', '底端居中', '文字方向', '重复标题行']) {
  ok(tableLayoutV19.includes(`aria-label="${b}"`), `表布局页签缺少按钮：${b}`);
}
for (const label of ['排序（尚未实现）', '转换为文本（尚未实现）', '公式 fx（尚未实现）', '暂未实现：绘制表格（留 W3-2）', '暂未实现：橡皮擦（留 W3-2）']) {
  ok(disabledWith(tableLayoutV19, `title="${label}"`) || disabledWith(tableLayoutV19, `aria-label="${label}"`), `表布局禁用项需说明：${label}`);
}
// v0.1.11 P0-2：组内双/三行紧凑堆叠（w-ribbon-row w-tl），无单行平铺的 w-insert-row
const tlRowCount = (tableLayoutV19.match(/w-ribbon-row w-tl/g) || []).length;
ok(tlRowCount >= 13, `表布局应使用 w-tl 紧凑堆叠行（实际 ${tlRowCount} 行）`);
ok(!tableLayoutV19.includes('w-insert-row'), '表布局页签不应再有单行平铺容器（w-insert-row）');
// 4. 插入 → 表格下拉：网格选择器 + 禁用项 + portal 修复（v0.1.11 P0-1）
const ribbonSrcV19 = readFileSync(fileURLToPath(new URL('../src/components/Ribbon.tsx', import.meta.url)), 'utf8');
const wordUiCssV111 = readFileSync(fileURLToPath(new URL('../src/styles/word-ui.css', import.meta.url)), 'utf8');

// v0.1.12 P0-2：按钮态明确化 + 紧凑化 + 窄窗口溢出折叠（不用横向滚动条）
ok(tableLayoutV19.includes('w-tl-groups'), '表布局应渲染在 w-tl-groups 收纳容器内');
ok(ribbonSrcV19.includes('更多表布局分组') && ribbonSrcV19.includes('TlGroupView'), '表布局应有溢出折叠菜单与数据驱动分组视图');
ok(ribbonSrcV19.includes('offsetWidth') && ribbonSrcV19.includes("addEventListener('resize'"), '表布局应按容器实测宽度折叠（resize 触发，不硬编码截断）');
ok(wordUiCssV111.includes('.w-ribbon.w-tl-mode { overflow-x: hidden; }'), '表布局模式不得出现横向滚动条');
ok(wordUiCssV111.includes('border: 1px solid var(--border'), '表布局按钮应有描边按钮态（不再是文字链）');
for (const w of ['1366px', '1280px', '1024px']) {
  ok(wordUiCssV111.includes(`@media (max-width: ${w})`) && wordUiCssV111.includes('.w-ribbon.w-tl-mode'), `窄窗口收缩断点应存在：${w}`);
}
// 七组组名与按钮集合不变（v0.1.9 全集，数量不减）
for (const g of ['表', '绘图', '行和列', '合并', '单元格大小', '对齐方式', '数据']) ok(tableLayoutV19.includes(`<span>${g}</span>`), `表布局分组名保留：${g}`);
ok(!tableLayoutV19.includes('page-render-layer') && !tableLayoutV19.includes('data-render-mode'), '表布局改动不得触碰渲染层');
const insertV19 = renderRibbon({ tab: 'insert' });
ok(insertV19.includes('aria-label="表格"'), '插入页签应有表格下拉按钮');
ok(tableDialogsSrc.includes('InsertTableGrid') && tableDialogsSrc.includes('拖动选择表格尺寸'), '网格选择器存在');
ok(ribbonSrcV19.includes('createPortal') && ribbonSrcV19.includes('TableMenuPortal'), '表格下拉应经 portal 挂到应用根节点（脱离 .w-ribbon 裁剪容器）');
ok(!ribbonSrcV19.includes('<div className="w-ribbon-menu w-table-menu" role="menu"'), '表格下拉不得再以绝对定位挂在 Ribbon 内部（会被 overflow-y:hidden 裁剪）');
ok(wordUiCssV111.includes('.w-portal-menu') && wordUiCssV111.includes('z-index: 60'), 'portal 菜单层级应高于 w-menu-scrim(z-index:40)');
for (const item of ['插入表格(I)…', '绘制表格(D)', '文本转换成表格(V)…', 'Excel 电子表格(X)', '快速表格(T)▸']) {
  ok(ribbonSrcV19.includes(item), `表格下拉缺菜单项：${item}`);
}
ok(wordUiCssV111.includes('.w-ribbon-row.w-tl'), '表布局 22px 堆叠纪律应写入 CSS');
// 5. 表格属性对话框：5 页签 + 禁用子对话框（各页签分别渲染）
const tpInitial = {
  tableWidthEnabled: false, tableWidth: { value: 100, unit: '%' },
  align: 'left', indentLeftPt: 0, textWrap: 'none',
  rows: [{ heightEnabled: false, heightPt: 20, heightRule: 'min', allowBreak: true, headerRepeat: true }],
  colWidths: [null], cells: [[{ verticalAlign: null, textDirection: null }]],
  altTitle: '', altDescription: '',
};
const tpBase = { initial: tpInitial, initialRow: 0, initialCol: 0, onApply: noop, onClose: noop };
const tpHtml = renderToStaticMarkup(React.createElement(TablePropertiesDialog, tpBase));
for (const t of ['表格', '行', '列', '单元格', '替代文字']) ok(tpHtml.includes(`>${t}</button>`), `表格属性缺页签：${t}`);
for (const f of ['指定宽度', '表格对齐方式：左对齐', '表格对齐方式：居中', '左缩进（磅）', '文字环绕：无', '文字环绕：环绕']) {
  ok(tpHtml.includes(`aria-label="${f}"`), `表格属性缺控件：${f}`);
}
const tpRowHtml = renderToStaticMarkup(React.createElement(TablePropertiesDialog, { ...tpBase, initialTab: '行' }));
for (const f of ['指定高度', '行高值是', '允许跨页断行', '在各页顶端以标题行形式重复出现', '上一行', '下一行']) {
  ok(tpRowHtml.includes(`aria-label="${f}"`), `表格属性（行页签）缺控件：${f}`);
}
const tpColHtml = renderToStaticMarkup(React.createElement(TablePropertiesDialog, { ...tpBase, initialTab: '列' }));
for (const f of ['前一列', '后一列', '列指定宽度', '列宽度值']) {
  ok(tpColHtml.includes(`aria-label="${f}"`), `表格属性（列页签）缺控件：${f}`);
}
const tpCellHtml = renderToStaticMarkup(React.createElement(TablePropertiesDialog, { ...tpBase, initialTab: '单元格' }));
for (const f of ['单元格垂直对齐：顶端', '单元格文字方向：水平']) {
  ok(tpCellHtml.includes(`aria-label="${f}"`), `表格属性（单元格页签）缺控件：${f}`);
}
const tpAltHtml = renderToStaticMarkup(React.createElement(TablePropertiesDialog, { ...tpBase, initialTab: '替代文字' }));
for (const f of ['替代文字标题', '替代文字说明']) {
  ok(tpAltHtml.includes(`aria-label="${f}"`), `表格属性（替代文字页签）缺控件：${f}`);
}
ok(disabledWith(tpHtml, 'title="暂未实现：边框和底纹（留 W3-2 表格样式波次）"'), '边框和底纹子对话框应禁用+说明');
ok(disabledWith(tpCellHtml, 'title="暂未实现：单元格选项（边距/间距，留 W3-2）"'), '单元格选项子对话框应禁用+说明');
ok(tpHtml.includes('确定') && tpHtml.includes('取消'), '表格属性底部按钮齐全');
// 6. 拆分/删除/插入对话框
const scHtml = renderToStaticMarkup(React.createElement(SplitCellDialog, { onApply: noop, onClose: noop }));
for (const f of ['拆分列数', '拆分行数', '拆分前合并单元格']) ok(scHtml.includes(`aria-label="${f}"`), `拆分单元格对话框缺控件：${f}`);
const dcHtml = renderToStaticMarkup(React.createElement(DeleteCellsDialog, { onApply: noop, onClose: noop }));
for (const t of ['右侧单元格左移', '下方单元格上移', '删除整行', '删除整列']) ok(dcHtml.includes(t), `删除单元格对话框缺选项：${t}`);
const itHtml = renderToStaticMarkup(React.createElement(InsertTableDialogEx, {
  defaultCols: 3, defaultRows: 3, rememberDefault: false, onInsert: noop, onClose: noop,
}));
for (const f of ['列数', '行数', '固定列宽', '根据内容调整表格', '根据窗口调整表格', '为新表格记忆此尺寸']) {
  ok(itHtml.includes(`aria-label="${f}"`), `插入表格对话框缺控件：${f}`);
}
// 7. 编辑器命令层与模型变换接线
ok(tableOpsSrcV19.includes('mergeTableRegion') && tableOpsSrcV19.includes('splitTableCell') && tableOpsSrcV19.includes('deleteTableCells'), 'tableOps 应调用纯模型变换');
ok(tableOpsSrcV19.includes('selectedRect') && tableOpsSrcV19.includes('CellSelection'), 'tableOps 应基于 CellSelection 矩形');
ok(tableModelSrcV19.includes('export function mergeTableRegion'), '纯模型变换导出');
ok(extensionsSrcV19.includes('TypDocTableView') && extensionsSrcV19.includes('verticalAlign') && extensionsSrcV19.includes('altTitle'), 'TipTap 扩展应注册表格字段真源属性');
ok(editorSrcV18.includes('tableApi={tableApi}') && editorSrcV18.includes('TableContextMenu'), 'EditorPage 应接线表格上下文选项卡与右键菜单');
ok(editorSrcV18.includes("ribbonTab === 'table-design' || ribbonTab === 'table-layout'"), '光标离开表格时上下文选项卡应自动收起');
ok(editorSrcV18.includes('InsertTableDialogEx') && !editorSrcV18.includes('<InsertTableDialog '), '插入表格对话框应升级为带自动调整的版本');
ok(editorSrcV18.includes('tableInsertRemember') && editorSrcV18.includes('onApplySettingsPatch?.({'), '记忆尺寸应写入应用设置（不进 .typz）');
ok(editorSrcV18.includes("e.preventDefault()") && editorSrcV18.includes('setTableCtxMenu'), '表格右键菜单应 preventDefault 并弹出');

// ==================== §v0.1.10 应用内更新 ====================
const updateDialogSrcV110 = readFileSync(fileURLToPath(new URL('../src/components/UpdateDialog.tsx', import.meta.url)), 'utf8');
const updaterSourcesSrcV110 = readFileSync(fileURLToPath(new URL('../src/services/updaterSources.ts', import.meta.url)), 'utf8');
// 1. 更新弹窗 SSR 渲染（无 Tauri 依赖、不阻塞）
const udHtml = renderToStaticMarkup(React.createElement(UpdateDialog, {
  api: { checkSource: async () => ({ updateAvailable: false, version: null, notes: null, sourceUsed: 'mock', error: null }), install: async () => {} },
  lockedSource: null,
  onLockedSourceChange: noop,
  onInstallAccepted: noop,
  onClose: noop,
}));
ok(udHtml.includes('aria-label="检查更新"') && udHtml.includes('aria-label="更新状态"'), '更新弹窗应有可访问的状态与角色');
ok(udHtml.includes('aria-label="更新源选择"'), '更新弹窗应内置源选择（不放选项页）');
for (const s of ['ghfast.top', 'ghproxy.net', 'GitHub 直连']) ok(udHtml.includes(s), `源选择缺项：${s}`);
ok(udHtml.includes('aria-label="稍后"') && udHtml.includes('aria-label="重新检查"'), '更新弹窗应有稍后/重新检查按钮');
ok(!updateDialogSrcV110.includes('@tauri-apps/api'), '更新弹窗不得直接依赖 Tauri API（由父级注入订阅）');
// 2. 源序列与镜像形态约束
ok(UPDATE_SOURCES.length === 3 && UPDATE_SOURCES[2].mirrorPrefix === null, '源序列应为镜像×2 + 直连兜底');
ok(UPDATE_SOURCES.every((s) => s.endpoint.includes('updates/latest.json')), '各源 endpoint 均指向静态更新清单');
ok(!updaterSourcesSrcV110.includes('releases/download/') || UPDATE_SOURCES.every((s) => !s.endpoint.includes('/tree/')), '镜像不用于拉取仓库目录（ghproxy 形态约束）');
// 3. Ribbon 帮助页签入口 + v0.1.12 更新入口上提（应用级：App 渲染弹窗与静默检查）
ok(ribbonSrcV19.includes('检查更新'), '帮助页签应有「检查更新」入口');
ok(appSrcV111.includes('checkUpdate(updaterApi)') && appSrcV111.includes('setTimeout'), 'App 应有启动静默检查（延迟 3s、不弹窗、未打开文档也执行）');
ok(appSrcV111.includes('autoUpdateCheck'), '静默检查应受「启动时自动检查更新」开关控制');
ok(editorSrcV18.includes('await doSave()'), '安装前应先保存脏文档（编辑页注册保存纪律，不静默丢内容）');
ok(editorSrcV18.includes('onRegisterUpdateSaveGuard'), '编辑页应向 App 注册安装前保存纪律');
ok(appSrcV111.includes('editorUpdateSaveRef') && appSrcV111.includes('await editorUpdateSaveRef.current?.()'), 'App 安装流程应 await 编辑页保存纪律');
ok(appSrcV111.includes('<UpdateDialog'), 'App 应渲染更新弹窗（应用级，未打开文档可达）');
ok(!editorSrcV18.includes('<UpdateDialog'), '更新弹窗不应再留在 EditorPage（避免依赖打开文档）');
// 3b. v0.1.12 P0-1：选项页「更新」分类（未打开文档也可进入并操作）
const settingsSrcV112 = readFileSync(fileURLToPath(new URL('../src/pages/SettingsPage.tsx', import.meta.url)), 'utf8');
ok(settingsSrcV112.includes("{ key: 'update', label: '更新' }"), '选项页应新增「更新」分类');
ok(settingsSrcV112.includes('onCheckUpdate') && settingsSrcV112.includes('检查更新…'), '选项页更新区应有「检查更新」按钮');
ok(settingsSrcV112.includes('autoUpdateCheck'), '选项页更新区应有启动自动检查开关');
ok(settingsSrcV112.includes('updateLockedSource'), '选项页应展示当前锁定源（复用弹窗状态，不新增一套）');
ok(!settingsSrcV112.includes('typdoc-update-source'), '源选择节点应仍在弹窗内而非选项页');
ok(settingsSrcV112.includes("v{APP_VERSION}") || settingsSrcV112.includes('当前版本'), '选项页更新区应显示当前版本号');
const settingsPageHtml = renderToStaticMarkup(React.createElement(SettingsPage, {
  settings: { ...DEFAULT_SETTINGS },
  fonts: [],
  hasActiveDocument: false,
  onChange: noop,
  onApplyToCurrent: noop,
  onClearRecent: noop,
  onCleanupSnapshots: noop,
  onManageDrafts: noop,
  onShowShortcuts: noop,
  onShowNotice: noop,
  onCheckUpdate: noop,
  updateLockedSource: null,
  onClose: noop,
}));
ok(settingsPageHtml.includes('TypDoc 选项') && settingsPageHtml.includes('>更新<'), '选项页 SSR 应渲染且分类含「更新」');
ok(settingsPageHtml.includes('>取消<') && settingsPageHtml.includes('>应用<') && settingsPageHtml.includes('>确定<'), '选项页底部确定/取消/应用保持不变');
// 4. 弹窗不触碰编辑态单层与分页预览互斥（弹窗为独立 overlay，不改 stage 结构）
ok(!updateDialogSrcV110.includes('page-render-layer') && !updateDialogSrcV110.includes('data-render-mode'), '更新弹窗不得触碰编辑/预览渲染层');

// ==================== §v0.1.11 W4 docx 互操作 ====================
const docxDialogSrcV111 = readFileSync(fileURLToPath(new URL('../src/components/DocxReportDialog.tsx', import.meta.url)), 'utf8');
const drHtml = renderToStaticMarkup(React.createElement(DocxReportDialog, {
  report: { direction: 'docx->model', totalBlocks: 10, converted: 8, degraded: 1, dropped: 1, issues: [{ severity: 'warn', kind: 'embedded-object', where: '第 2 段', message: '文本框已降级为占位文本' }] },
  fileName: '样例',
  onClose: noop,
}));
ok(drHtml.includes('aria-label="转换报告"') && drHtml.includes('aria-label="转换统计"') && drHtml.includes('aria-label="转换问题列表"'), '转换报告对话框应有可访问标签');
for (const s of ['总块数 10', '已转换 8', '已降级 1', '已丢弃 1', 'embedded-object']) ok(drHtml.includes(s), `转换报告缺内容：${s}`);
ok(drHtml.includes('aria-label="关闭报告"'), '转换报告应有关闭按钮');
// bridge 与入口
ok(bridgeSrcV111.includes('pickDocxDocument') && bridgeSrcV111.includes('docxImport') && bridgeSrcV111.includes('docxExport'), 'bridge 应有 docx 三方法');
ok(backstageSrcV111.includes('打开 Word 文档（.docx）'), 'Backstage 打开视图应有 docx 入口');
ok(backstageSrcV111.includes("key: 'exportDocx'"), 'Backstage 应有导出 Word(.docx) 项');
ok(editorSrcV18.includes("'exportdocx'") && editorSrcV18.includes('onExportDocx'), 'EditorPage 应接线 docx 导出快捷事件');
ok(editorSrcV18.includes('hasHeaderFooter'), 'docx 导出应带页眉页脚标记');
ok(appSrcV111.includes('建议另存为 .typz 以保留完整编辑状态'), '导入后应提示另存为 .typz');

// ==================== §v0.1.12 P0-3 docx 入口接通 ====================
const filesRsSrcV112 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/files.rs', import.meta.url)), 'utf8');
ok(filesRsSrcV112.includes('pick_document_path') && filesRsSrcV112.includes('"Word 文档 (*.docx)"'), '打开对话框应有 docx 过滤器（pick_document_path）');
ok(/"docx" => dialog\.add_filter\("Word 文档 \(\*\.docx\)"/.test(filesRsSrcV112), '保存对话框 docx 分支 filter 应为「Word 文档 (*.docx)」');
ok(appSrcV111.includes('pickDocumentPath') && appSrcV111.includes("endsWith('.docx')"), '打开应按扩展名路由：.docx → 导入转换流程');
ok(appSrcV111.includes('importDocxFromPath'), '导入流程应可从任意 .docx 路径触发（打开对话框与专用按钮共用）');
ok(appSrcV111.includes('setDocxReport({ report: result.report'), '导出转换报告应由 App 层触发（Backstage 下 editor-mount hidden，报告留在 EditorPage 不可见）');
ok(!editorSrcV18.includes('<DocxReportDialog'), '转换报告对话框不应再渲染在 EditorPage 内');
ok(appSrcV111.includes('<DocxReportDialog'), '转换报告对话框应在 App 层渲染（导入/导出共用）');

console.log(`verify-dom: ${passed} assertions PASS (Ribbon 七页签/样式库/页眉页脚/文本框/页面设置/目录/交叉引用 + 侧栏审阅/诊断 + v0.1.8 互斥预览/光标页/布局度量 CSS 变量 + v0.1.9 表格进阶 + v0.1.10 更新 + v0.1.11 docx)`);
