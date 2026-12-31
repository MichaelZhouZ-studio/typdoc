#!/usr/bin/env node
/**
 * 组件级（DOM 结构）检查（v0.1.4）：用 react-dom/server 真实渲染 Ribbon / SidePanel，
 * 断言三栏组件关键结构、Ribbon 分组顺序、未实现按钮禁用态、审阅右栏实时渲染修订与批注卡片。
 * 不依赖浏览器或 Tauri 运行时。
 */
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

const entry = `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ribbon } from './src/components/Ribbon.tsx';
import { SidePanel } from './src/components/EditorSidePanels.tsx';
export { React, renderToStaticMarkup, Ribbon, SidePanel };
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
const { renderToStaticMarkup, Ribbon, SidePanel, React } = createRequire(import.meta.url)(file);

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
ok(disabledWith(home, 'title="尚未实现：无间隔样式"'), '未实现的样式预设应禁用');

// 4. 插入 / 视图 / 审阅选项卡分组
const insert = renderRibbon({ tab: 'insert' });
for (const g of ['表格', '插图', '链接']) ok(insert.includes(`<span>${g}</span>`), `插入选项卡缺少分组：${g}`);
const view = renderRibbon({ tab: 'view' });
for (const g of ['导航面板', '标尺', '实时预览', '全屏']) ok(view.includes(`aria-label="${g}"`), `视图选项卡缺少：${g}`);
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

console.log(`verify-dom: ${passed} assertions PASS (Ribbon 分组/禁用态 + 侧栏审阅/批注/诊断组件级渲染)`);
