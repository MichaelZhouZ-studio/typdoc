/** 本地核心回归验证（无需浏览器）：修订差分、序列化与 preamble 设置联动。 */
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIdempotencySamples } from './fixture-samples.mjs';

const require = createRequire(import.meta.url);
function loadTS(rel) {
  const out = buildSync({
    entryPoints: [fileURLToPath(new URL(rel, import.meta.url))],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
  }).outputFiles[0].text;
  const dir = mkdtempSync(join(tmpdir(), 'typdoc-verify-'));
  const file = join(dir, 'mod.cjs');
  writeFileSync(file, out);
  return require(file);
}

const diffMod = loadTS('../src/editor/revisionDiff.ts');
const model = loadTS('../src/editor/typstModel.ts');
const findMod = loadTS('../src/editor/findHighlight.ts');
const textDiff = loadTS('../src/editor/textDiff.ts');
const plugins = loadTS('../src/plugins/manifests.ts');
const geoMod = loadTS('../src/editor/pageGeometry.ts');

// 1. 插入修订：在「你好」中间插入 X
const before = { text: '你好', positions: [1, 2] };
const afterInsert = { text: '你X好', positions: [1, 2, 3] };
const d1 = diffMod.computeRevisionDiff(before, afterInsert);
assert.equal(d1.deletedText, '');
assert.equal(d1.insertedText, 'X');
assert.equal(d1.insertFrom, 2);
assert.equal(d1.insertTo, 3);

// 2. 删除修订：删掉「你X好」中的 X
const d2 = diffMod.computeRevisionDiff(afterInsert, before);
assert.equal(d2.deletedText, 'X');
assert.equal(d2.insertedText, '');
assert.equal(d2.insertFrom, 2);

// 3. 无文本变化（仅格式修改）
assert.equal(diffMod.computeRevisionDiff(before, before), null);

// 4. 未决插入修订不进入正式 .typ；未决删除文本仍保留
const doc = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [
    { type: 'text', text: '正式文字' },
    { type: 'text', text: '待接受插入', marks: [{ type: 'typdocSuggestion', attrs: { kind: 'insert' } }] },
    { type: 'text', text: '待接受删除', marks: [{ type: 'typdocSuggestion', attrs: { kind: 'delete' } }] },
  ] }],
};
const typ = model.serializeModelToTypst(['#import "@preview/pointless-size:0.1.3": zh, zihao'], doc);
assert.ok(typ.includes('正式文字'));
assert.ok(!typ.includes('待接受插入'));
assert.ok(typ.includes('待接受删除'));

// 5. 设置变更重写 preamble 且保留导入与自定义行
const settings = {
  defaultFont: 'SimSun', defaultFontSizeArg: 4.5, paper: 'b5', marginX: 2, marginY: 2,
};
const original = model.preambleFromSettings({
  ...settings, defaultFont: 'DengXian', defaultFontSizeArg: 5, paper: 'a4', marginX: 2.5, marginY: 2.5,
}, '测试');
const updated = model.applySettingsToPreamble([...original, '#let x = 1'], settings, '测试');
const updatedText = updated.join('\n');
assert.ok(updatedText.includes('"SimSun"'));
assert.ok(updatedText.includes('zh(4.5)'));
assert.ok(updatedText.includes('paper: "iso-b5"'));
assert.ok(updatedText.includes('#let x = 1'));
assert.ok(updatedText.includes('#import "@preview/pointless-size:0.1.3"'));
assert.deepEqual(model.documentTypographyFromPreamble(updated, settings), {
  font: 'SimSun', sizeValue: 'zh:4.5', sizePt: 12, zhArg: 4.5,
});

// 6. 表格序列化 → 反解析往返（中文表头与单元格）
const tableDoc = {
  type: 'doc',
  content: [{
    type: 'table',
    content: [
      { type: 'tableRow', content: [
        { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '姓名' }] }] },
        { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '成绩' }] }] },
      ] },
      { type: 'tableRow', content: [
        { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '张三' }] }] },
        { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '95' }] }] },
      ] },
    ],
  }],
};
const tableTyp = model.serializeModelToTypst([], tableDoc);
assert.ok(tableTyp.includes('#table(') && tableTyp.includes('columns: 2'));
const tableParsed = model.parseTypstToModel(tableTyp);
assert.equal(tableParsed.doc.content[0].type, 'table');
assert.equal(tableParsed.doc.content[0].content.length, 2);
assert.equal(tableParsed.doc.content[0].content[0].content[0].content[0].content[0].text, '姓名');
assert.equal(tableParsed.doc.content[0].content[1].content[1].content[0].content[0].text, '95');

// 7. 外部含表头/fr 列的表格：v0.1.9 起可编辑还原（不再降级 verbatimBlock）
const externalTyp = '#table(columns: (1fr, 2fr), table.header([A], [B]), [1], [2])\n';
const externalParsed = model.parseTypstToModel(externalTyp);
assert.equal(externalParsed.doc.content[0].type, 'table', '外部 table.header 表应可编辑还原');
assert.equal(externalParsed.doc.content[0].content[0].content[0].type, 'tableHeader');
assert.equal(externalParsed.doc.content[0].content.length, 2, '表头 + 一行正文');
assert.equal(model.parseTypstToModel(externalTyp).unmodeledCount, 0);
// fr/% 列宽在模型中记为 auto（fr 比例丢失，如实降级；.typz 模型快照不受影响）
assert.equal(externalParsed.doc.content[0].content[0].content[0].attrs?.colwidth, undefined);

// 8. 查找匹配（区分大小写 + 中文）
const fakeDoc = { descendants(fn) {
  fn({ isText: true, text: '中文 Test test 中文' }, 1);
} };
assert.equal(findMod.findMatches(fakeDoc, { text: '中文', caseSensitive: false }).length, 2);
assert.equal(findMod.findMatches(fakeDoc, { text: 'test', caseSensitive: true }).length, 1);
assert.equal(findMod.findMatches(fakeDoc, { text: 'test', caseSensitive: false }).length, 2);

// 9. 快照行 diff 与插件入口空壳声明
const d = textDiff.lineDiff('a\nb\nc', 'a\nB\nc');
assert.ok(d.some((x) => x.kind === 'del' && x.text === 'b'));
assert.ok(d.some((x) => x.kind === 'add' && x.text === 'B'));
const host = plugins.createPluginHost();
assert.equal(host.contributions().length, 4);
assert.equal(host.contributions('ribbonButton').length, 2);

// 10. 图片往返：#image("assets/...") 反解析为 image 节点并水合 data URL，不出现源码块
const imageDoc = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: '封面图' }] },
    { type: 'image', attrs: { src: 'data:image/png;base64,iVBORw0KGgo=', relPath: 'assets/pic.png' } },
  ],
};
const imageTyp = model.serializeModelToTypst([], imageDoc);
assert.ok(imageTyp.includes('#image("assets/pic.png")'));
const imageParsed = model.parseTypstToModel(imageTyp);
assert.equal(imageParsed.unmodeledCount, 0);
assert.equal(imageParsed.doc.content[1].type, 'image');
assert.equal(imageParsed.doc.content[1].attrs.relPath, 'assets/pic.png');
const hydrated = await model.hydrateImageNodes(imageParsed.doc, async (rel) =>
  rel === 'assets/pic.png' ? 'data:image/png;base64,iVBORw0KGgo=' : null,
);
assert.equal(hydrated.content[1].attrs.src, 'data:image/png;base64,iVBORw0KGgo=');
assert.equal(hydrated.content[1].attrs.relPath, 'assets/pic.png');
assert.equal(model.serializeModelToTypst([], hydrated), imageTyp);

// 11. 3×3 表格保存→重开往返（可编辑结构完整、二次序列化一致）
const row = (r, kind) => ({
  type: 'tableRow',
  content: [0, 1, 2].map((c) => ({
    type: kind,
    content: [{ type: 'paragraph', content: [{ type: 'text', text: `r${r}c${c}` }] }],
  })),
});
const table3Doc = { type: 'doc', content: [{ type: 'table', content: [row(0, 'tableHeader'), row(1, 'tableCell'), row(2, 'tableCell')] }] };
const table3Typ = model.serializeModelToTypst(['#import "@preview/pointless-size:0.1.3": zh, zihao'], table3Doc);
const table3Parsed = model.parseTypstToModel(table3Typ);
assert.equal(table3Parsed.doc.content[0].type, 'table');
assert.equal(table3Parsed.doc.content[0].content.length, 3);
for (let r = 0; r < 3; r += 1) {
  assert.equal(table3Parsed.doc.content[0].content[r].content.length, 3);
  for (let c = 0; c < 3; c += 1) {
    assert.equal(
      table3Parsed.doc.content[0].content[r].content[c].content[0].content[0].text,
      `r${r}c${c}`,
    );
  }
}
assert.equal(model.serializeModelToTypst([], table3Parsed.doc), model.serializeModelToTypst([], table3Doc));

// 12. 单行简单表格可往返；v0.1.9 起合并单元格表可编辑还原；函数计算列宽仍降级 verbatimBlock
const singleLine = '#table(columns: 2, [A], [B])\n';
const singleParsed = model.parseTypstToModel(singleLine);
assert.equal(singleParsed.doc.content[0].type, 'table');
assert.equal(singleParsed.doc.content[0].content.length, 1);
const complexTyp = '#table(columns: (1fr, 2fr), table.header([A], [B]), table.cell(colspan: 2)[C])\n';
const complexParsed = model.parseTypstToModel(complexTyp);
assert.equal(complexParsed.doc.content[0].type, 'table', '外部合并单元格表应可编辑还原');
assert.equal(complexParsed.doc.content[0].content[1].content[0].attrs?.colspan, 2);
assert.equal(complexParsed.doc.content[0].content[1].content.length, 1);
const fnTableTyp = '#table(columns: calc(1 + 1), fill: (x) => luma(90), [A], [B])\n';
const fnTableParsed = model.parseTypstToModel(fnTableTyp);
assert.equal(fnTableParsed.doc.content[0].type, 'verbatimBlock', '函数计算列宽/填色的外部表仍降级 verbatimBlock');
assert.ok(fnTableParsed.doc.content[0].attrs.source.includes('fill:'), '降级时保留完整源码');

// 13. 字体规范化：不存在的首选/回退字体不得进入 Typst font 元组；默认设置必须为 DengXian
const fontsMod = loadTS('../src/services/fonts.ts');
const defaultsMod = loadTS('../src/services/defaults.ts');
const installedFonts = ['DengXian', 'SimSun', 'Noto Serif SC', 'Microsoft YaHei'];
assert.equal(defaultsMod.DEFAULT_SETTINGS.defaultFont, 'DengXian');
assert.equal(fontsMod.sanitizeDefaultFont('Noto Serif CJK SC', installedFonts), 'DengXian');
assert.equal(fontsMod.sanitizeDefaultFont('不存在的字体', installedFonts), 'DengXian');
assert.deepEqual(fontsMod.resolveFontChain('Noto Serif CJK SC', installedFonts), ['Noto Serif SC', 'DengXian', 'SimSun']);
const fontTyp = model.preambleFromSettings({ ...defaultsMod.DEFAULT_SETTINGS, defaultFont: 'Noto Serif CJK SC' }, '字体测试', installedFonts).join('\n');
assert.ok(fontTyp.includes('font: ("Noto Serif SC", "DengXian", "SimSun")'), '字体元组应按回退链只包含真实字体: ' + fontTyp);
assert.ok(!fontTyp.includes('Noto Serif CJK SC'), '不存在的字体不得传给 Typst');
const oldDocPreamble = [
  '#import "@preview/pointless-size:0.1.3": zh, zihao',
  '#set text(',
  '  font: ("Noto Serif CJK SC", "SimSun"),',
  '  size: zh(5),',
  ')',
];
const cleaned = model.sanitizePreambleFonts(oldDocPreamble, installedFonts);
assert.ok(cleaned.join('\n').includes('font: ("Noto Serif SC", "DengXian", "SimSun")'));
assert.ok(!cleaned.join('\n').includes('Noto Serif CJK SC'));
assert.equal(model.documentTypographyFromPreamble(cleaned, defaultsMod.DEFAULT_SETTINGS, installedFonts).font, 'Noto Serif SC');

// 14. 布局结构约束：编辑视图不得再渲染空 .main；三栏容器与关键样式必须存在且不可被挤没
const appSrc = readFileSync(fileURLToPath(new URL('../src/App.tsx', import.meta.url)), 'utf8');
assert.ok(!appSrc.includes('<main className="main">'), '编辑视图不得无条件渲染空 .main（v0.1.0 布局塌陷根因）');
assert.ok(appSrc.includes("view !== 'backstage' && view !== 'editor' &&"), 'main 只应在开始/选项/关于视图渲染');
assert.ok(appSrc.includes('editor-mount'), '编辑页应通过 editor-mount 占满剩余空间');
const editorSrc = readFileSync(fileURLToPath(new URL('../src/pages/EditorPage.tsx', import.meta.url)), 'utf8');
for (const token of ['editor-workspace', 'canvas-column', 'canvas-scroll', 'stage', '<NavigationPanel', '<SidePanel', 'PageRenderLayer', 'stageb-banner', 'paperGeometry']) {
  assert.ok(editorSrc.includes(token), `主工作区缺少结构：${token}`);
}
const wordCss = readFileSync(fileURLToPath(new URL('../src/styles/word-ui.css', import.meta.url)), 'utf8');
const globalCss = readFileSync(fileURLToPath(new URL('../src/styles/global.css', import.meta.url)), 'utf8');
assert.ok(!/\.app-body\s*>\s*\.main\s*[,{]/.test(wordCss), '禁止宽泛选择器 .app-body > .main 污染编辑页');
assert.ok(/\.w-tab\s*\{[^}]*white-space:\s*nowrap/s.test(wordCss), '.w-tab 必须 nowrap 防竖排');
assert.ok(/\.w-tab\s*\{[^}]*flex:\s*0 0 auto/s.test(wordCss), '.w-tab 必须禁止压缩');
assert.ok(/\.w-tab-row\s*\{[^}]*flex-wrap:\s*nowrap/s.test(wordCss), '.w-tab-row 必须水平不换行');
assert.ok(/\.editor-mount\s*\{[^}]*flex:\s*1 1 0[^}]*width:\s*0/s.test(wordCss), 'editor-mount 必须占满剩余宽度');
assert.ok(/\.canvas-column\s*\{[^}]*flex:\s*1 1 0[^}]*min-width:\s*0[^}]*min-height:\s*0/s.test(globalCss), '画布列需 flex:1 1 0 + min-width/min-height:0');
assert.ok(!globalCss.includes('.nav-panel {'), 'nav-panel 只应在 word-ui.css 定义一次');
const tauriConf = JSON.parse(readFileSync(fileURLToPath(new URL('../src-tauri/tauri.conf.json', import.meta.url)), 'utf8'));
assert.equal(tauriConf.app.windows[0].decorations, true, '保持原生标题栏 decorations:true');
assert.equal(tauriConf.version, '0.1.10');

// 15. P0 保存往返：多行 #set text( 的文档级 preamble 必须整块剥离为隐藏配置，正文完整还原
const newDocSource = [
  '#import "@preview/pointless-size:0.1.3": zh, zihao',
  '#set document(title: "往返测试")',
  '#set page(paper: "a4", margin: (x: 2.5cm, y: 2.5cm))',
  '#set text(',
  '  font: ("DengXian", "SimSun"),',
  '  lang: "zh",',
  '  region: "CN",',
  '  size: zh(5),',
  ')',
  '#set par(justify: true, first-line-indent: (amount: 2em, all: true))',
  '',
  '= 未命名 1',
  '',
  '在这里开始输入正文。',
  '',
].join('\n');
const newParsed = model.parseTypstToModel(newDocSource);
assert.ok(newParsed.preamble.some((l) => l.trim() === '#set text('), 'preamble 应包含 #set text( 起始行');
assert.ok(newParsed.preamble.some((l) => l.trim() === ')'), 'preamble 应包含 #set text 的闭合括号行');
assert.ok(newParsed.preamble.some((l) => l.includes('first-line-indent')), 'preamble 应包含 #set par 整行');
const newBodyTypes = newParsed.doc.content.map((n) => n.type);
assert.deepEqual(newBodyTypes, ['heading', 'paragraph'], '正文只应有标题与段落，不得出现源码段落/源码块: ' + JSON.stringify(newBodyTypes));
assert.ok(!JSON.stringify(newParsed.doc).includes('#set text('), '画布模型不得包含 #set text 源码');
assert.ok(!JSON.stringify(newParsed.doc).includes('font: ('), '画布模型不得包含 font 源码');
assert.equal(newParsed.unmodeledCount, 0);
const newRebuilt = model.serializeModelToTypst(newParsed.preamble, newParsed.doc);
assert.equal(model.validateTypstBalance(newRebuilt), null, '重新拼接后的源码括号必须配对');
assert.ok(!newRebuilt.includes('#set text(\n\n'), '不得重复拼接 preamble 或产生空 preamble 块');
assert.equal((newRebuilt.match(/#set text\(/g) ?? []).length, 1, 'preamble 只能拼接一次');
const reopened = model.parseTypstToModel(newRebuilt);
assert.deepEqual(reopened.preamble, newParsed.preamble, '二次打开 preamble 应完全一致');
assert.deepEqual(reopened.doc, newParsed.doc, '二次打开正文模型应完全一致');
assert.equal(model.validateTypstBalance(model.serializeModelToTypst(reopened.preamble, reopened.doc)), null);

// 16. P0 富文本 + 图片 + 3×3 表格保存→重开→再保存，两次往返一致且无 unclosed delimiter
const headerCell = (text) => ({ type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });
const bodyCell = (text) => ({ type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });
const richDoc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '项目标题' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: '普通中文，含特殊字符 a*b_c#d[e]@f\\g' },
        { type: 'text', text: '加粗', marks: [{ type: 'bold' }] },
        { type: 'text', text: '斜体', marks: [{ type: 'italic' }] },
        { type: 'text', text: '下划线', marks: [{ type: 'underline' }] },
        { type: 'text', text: '大字', marks: [{ type: 'textStyle', attrs: { fontFamily: 'DengXian', zhArg: 4, color: '#ff0000' } }] },
      ],
    },
    { type: 'paragraph', content: [{ type: 'text', text: '第二段中文正文。' }] },
    { type: 'image', attrs: { src: 'data:image/png;base64,iVBORw0KGgo=', relPath: 'assets/pic.png' } },
    {
      type: 'table',
      content: [
        { type: 'tableRow', content: [headerCell('列1'), headerCell('列2'), headerCell('列3')] },
        { type: 'tableRow', content: [bodyCell('甲'), bodyCell('乙'), bodyCell('丙')] },
        { type: 'tableRow', content: [bodyCell('1'), bodyCell('2'), bodyCell('3')] },
      ],
    },
  ],
};
const richPreamble = model.preambleFromSettings({ ...defaultsMod.DEFAULT_SETTINGS }, '往返测试', installedFonts);
const richTyp1 = model.serializeModelToTypst(richPreamble, richDoc);
assert.equal(model.validateTypstBalance(richTyp1), null, '富文本文档源码括号必须配对');
const richParsed1 = model.parseTypstToModel(richTyp1);
assert.equal(richParsed1.unmodeledCount, 0, '富文本文档不应有源码块: ' + JSON.stringify(richParsed1.doc.content.map((n) => n.type)));
assert.deepEqual(richParsed1.doc.content.map((n) => n.type), ['heading', 'paragraph', 'paragraph', 'image', 'table']);
assert.equal(richParsed1.doc.content[3].attrs.relPath, 'assets/pic.png');
assert.equal(richParsed1.doc.content[4].content.length, 3);
assert.equal(richParsed1.doc.content[4].content[2].content[2].content[0].content[0].text, '3');
const flatRich = JSON.stringify(richParsed1.doc);
assert.ok(flatRich.includes('普通中文，含特殊字符 a*b_c#d[e]@f\\\\g'), '特殊字符转义应还原');
assert.ok(flatRich.includes('加粗') && flatRich.includes('斜体') && flatRich.includes('下划线') && flatRich.includes('大字'));
assert.ok(flatRich.includes('"bold"') && flatRich.includes('"italic"') && flatRich.includes('"underline"'));
assert.ok(flatRich.includes('"zhArg":4') && flatRich.includes('"#ff0000"') && flatRich.includes('"DengXian"'), '内联字号/颜色/字体应还原为 mark');
assert.ok(!flatRich.includes('#text('), '画布模型不得残留 #text 源码');
const richTyp2 = model.serializeModelToTypst(richParsed1.preamble, model.parseTypstToModel(richTyp1).doc);
const richParsed2 = model.parseTypstToModel(richTyp2);
const richTyp3 = model.serializeModelToTypst(richParsed2.preamble, richParsed2.doc);
assert.equal(richTyp3, richTyp2, '二次保存/打开的 .typ 必须完全一致（无累积漂移）');
assert.equal(model.validateTypstBalance(richTyp2), null, '二次保存不得出现 unclosed delimiter');

// 17. 边界：空文档、仅标题、仅图片、仅表格都能往返且括号配对
const edgeDocs = [
  { type: 'doc', content: [{ type: 'paragraph' }] },
  { type: 'doc', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '只有标题' }] }] },
  { type: 'doc', content: [{ type: 'image', attrs: { relPath: 'assets/only.png', src: 'assets/only.png' } }] },
  { type: 'doc', content: [richDoc.content[4]] },
];
for (const edge of edgeDocs) {
  const typ = model.serializeModelToTypst(richPreamble, edge);
  assert.equal(model.validateTypstBalance(typ), null, '边界文档括号必须配对');
  const first = model.parseTypstToModel(typ);
  const secondTyp = model.serializeModelToTypst(first.preamble, first.doc);
  const second = model.parseTypstToModel(secondTyp);
  assert.deepEqual(second.doc, first.doc, '边界文档二次往返应一致');
}
const emptyOnly = model.serializeModelToTypst([], { type: 'doc', content: [] });
assert.equal(model.validateTypstBalance(emptyOnly), null);
const emptyParsed = model.parseTypstToModel('');
assert.equal(emptyParsed.doc.content[0].type, 'paragraph');

// 18. 括号配对校验能识别 unclosed delimiter / 多余括号，并能恢复 v0.1.1 残留的损坏 preamble
assert.ok(model.validateTypstBalance('#set text(\n  font: ("DengXian"),\n') !== null, '未闭合的 #set text( 必须报错');
assert.ok(model.validateTypstBalance('#set par(justify: true))') !== null, '多余右括号必须报错');
assert.equal(model.validateTypstBalance('#set text(\n  font: ("DengXian", "SimSun"),\n  size: zh(5),\n)'), null);
const legacyBroken = '#set text(\n\n  font: ("DengXian", "SimSun"),\n  size: zh(5),\n)\n#set par(justify: true)\n\n= 标题\n\n正文';
const legacyParsed = model.parseTypstToModel(legacyBroken);
assert.ok(legacyParsed.preamble.some((l) => l.includes('font: ("DengXian"')), '损坏 preamble 的续行应被收进隐藏配置');
assert.deepEqual(legacyParsed.doc.content.map((n) => n.type), ['heading', 'paragraph']);
assert.equal(model.validateTypstBalance(model.serializeModelToTypst(legacyParsed.preamble, legacyParsed.doc)), null, '恢复后源码应重新配对');

// 19. sidecar 锚点：未决插入/删除/批注的保存→重开定位（纯文本坐标）
const anchorMod = loadTS('../src/editor/sidecarMarks.ts');
const plainFlat = '第一段正文，修订测试。第二段继续。';
const insertAnchor = { before: '第一段正文，', after: '修订测试。' };
const insertPlan = anchorMod.planRestore(plainFlat, [], [
  { id: 'r-ins', kind: 'insert', text: '新增内容', status: 'pending', anchor: insertAnchor },
]);
assert.deepEqual(insertPlan, [{ id: 'r-ins', kind: 'insert', from: 6, to: 6, text: '新增内容' }], '未决插入应按前后文落到原间隙');
const deleteAnchor = { before: '第一段正文，', after: '测试。' };
const deletePlan = anchorMod.planRestore(plainFlat, [], [
  { id: 'r-del', kind: 'delete', text: '修订', status: 'pending', anchor: deleteAnchor },
]);
assert.deepEqual(deletePlan, [{ id: 'r-del', kind: 'delete', from: 6, to: 8 }], '未决删除应定位到原文字范围');
const commentPlan = anchorMod.planRestore(plainFlat, [
  { id: 'c1', quote: '第二段', anchor: { before: '测试。', after: '继续。' } },
], []);
assert.deepEqual(commentPlan, [{ id: 'c1', kind: 'comment', from: 11, to: 14 }], '批注应按锚点恢复高亮范围');
const fallbackPlan = anchorMod.planRestore('甲乙丙丁', [{ id: 'c2', quote: '丙丁' }], []);
assert.deepEqual(fallbackPlan, [{ id: 'c2', kind: 'comment', from: 2, to: 4 }], '没有锚点的旧批注退化为按 quote 查找');
const acceptedPlan = anchorMod.planRestore(plainFlat, [], [
  { id: 'r-ok', kind: 'insert', text: '已被接受的插入', status: 'accepted', anchor: insertAnchor },
]);
assert.equal(acceptedPlan.length, 0, '已处理的修订不再恢复标记');
// collectMarkRanges：模拟 ProseMirror 文本节点，连续同 id 合并为一段
const markDoc = {
  descendants(cb) {
    const nodes = [
      { isText: true, text: '甲乙', marks: [{ type: { name: 'typdocComment' }, attrs: { commentId: 'c1' } }] },
      { isText: true, text: '丙', marks: [] },
      { isText: true, text: '丁戊', marks: [{ type: { name: 'typdocComment' }, attrs: { commentId: 'c1' } }] },
    ];
    for (const n of nodes) cb(n, 0);
  },
};
const ranges = anchorMod.collectMarkRanges(markDoc, 'typdocComment');
assert.deepEqual(ranges.map((r) => [r.id, r.from, r.to]), [['c1', 0, 2], ['c1', 3, 5]]);
const anchored = anchorMod.anchorForRange('0123456789', 3, 5, 2);
assert.deepEqual(anchored, { before: '12', after: '56' });
assert.deepEqual(anchorMod.locateAnchor('0123456789', anchored, ''), { from: 3, to: 3 });
assert.deepEqual(anchorMod.locateAnchor('012X56789', anchored, 'X'), { from: 3, to: 4 });

// 20. v0.1.2 交互/样式约束：Ribbon 不重叠、审阅提示细条可关闭、审阅批注独立、快捷键存在、保存走校验
assert.ok(/\.w-icon-btn\s*\{[^}]*flex:\s*0 0 auto/s.test(wordCss), 'Ribbon 小按钮必须禁止压缩');
assert.ok(/\.w-icon-btn\.small\s*\{[^}]*[;{\s]width:\s*auto/s.test(wordCss), '带文字按钮必须自适应宽度，禁止固定 58px 造成文字重叠');
assert.ok(!/\.w-icon-btn\.small\s*\{[^}]*[;{\s]width:\s*58px/s.test(wordCss), '不得回退到固定 58px 宽度');
assert.ok(/\.w-edit-stack\s+\.w-icon-btn\.small\s*\{[^}]*height:\s*22px/s.test(wordCss), '堆叠按钮高度需装进 96px Ribbon');
assert.ok(/\.w-insert-row\s*\{[^}]*flex-wrap:\s*nowrap/s.test(wordCss), '功能按钮行不得换行压缩');
assert.ok(/\.side-panel\s*\{[^}]*width:\s*var\(--side-panel-width,\s*280px\)/s.test(globalCss), '右侧面板默认 280px 且支持拖拽宽度');
assert.ok(globalCss.includes('.side-panel-resizer'), '右侧面板需有拖拽调宽手柄');
assert.ok(/\.side-panel\s*\{[^}]*flex:\s*0 1 auto/s.test(globalCss), '窄窗允许收缩但不自动折叠');
assert.ok(/\.track-changes-bar\s*\{[^}]*height:\s*26px/s.test(globalCss), '审阅提示应为独立细条');
assert.ok(globalCss.includes('.verbatim-block-toggle'), '高级源码块默认折叠 NodeView 样式缺失');
const sidePanelSrc = readFileSync(fileURLToPath(new URL('../src/components/EditorSidePanels.tsx', import.meta.url)), 'utf8');
for (const token of ['side-panel-resizer', 'side-panel-tabs', 'side-tab', 'side-close', 'comment-draft', '全部接受', '全部拒绝', '插入修订', '删除修订']) {
  assert.ok(sidePanelSrc.includes(token), `侧栏缺少交互结构：${token}`);
}
const ribbonSrc = readFileSync(fileURLToPath(new URL('../src/components/Ribbon.tsx', import.meta.url)), 'utf8');
assert.ok(!ribbonSrc.includes('w-placeholder-hint'), 'Ribbon 内不得放大段状态提示（已移到独立细条）');
for (const token of ['Ctrl+Alt+M', 'Ctrl+Shift+E', '全部接受', '全部拒绝', '修订开关']) {
  assert.ok(ribbonSrc.includes(token), `Ribbon 缺少审阅/批注入口或快捷键提示：${token}`);
}
assert.ok(!editorSrc.includes("window.prompt('批注内容"), '批注必须用右侧内联卡片，不再用 window.prompt');
for (const token of ['buildSavableSource', 'validateTypstBalance', 'commentDraft', 'resolveAllSuggestions', 'key === \'e\' && e.shiftKey', "case '1':", 'onNewBlank', 'onOpen']) {
  assert.ok(editorSrc.includes(token), `编辑页缺少 v0.1.2 关键逻辑：${token}`);
}
assert.ok(editorSrc.indexOf('const buildSavableSource') < editorSrc.indexOf('const doSave'), 'doSave 必须调用保存前同步/校验');
const settingsRs = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/settings.rs', import.meta.url)), 'utf8');
for (const combo of ['Ctrl + N', 'Ctrl + O', 'Ctrl + S', 'Ctrl + P', 'Ctrl + B', 'Ctrl + I', 'Ctrl + U', 'Ctrl + F', 'Ctrl + H', 'Ctrl + 1 / 2 / 3', 'Ctrl + Alt + M', 'Ctrl + Shift + E']) {
  assert.ok(settingsRs.includes(combo), `帮助快捷键列表缺少：${combo}`);
}
const filesRs = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/files.rs', import.meta.url)), 'utf8');
assert.ok(filesRs.includes('ensure_saveable'), '保存前必须做编译校验');
assert.ok(filesRs.includes('write_text_atomic') && filesRs.includes('typz.tmp'), '保存必须原子替换，失败不覆盖原文件');
assert.ok(filesRs.includes('state.json'), 'sidecar 为空时需清理旧 state.json');
const extSrc = readFileSync(fileURLToPath(new URL('../src/editor/extensions.ts', import.meta.url)), 'utf8');
for (const token of ['collectSuggestionRuns', 'mergeOffset', 'verbatim-block-toggle', 'addNodeView']) {
  assert.ok(extSrc.includes(token), `扩展层缺少 v0.1.2 逻辑：${token}`);
}

// ===== 21. v0.1.3 序列化/反解析收敛（对照 docs/architecture-borrowing.md）=====

// 21.1 全量转义：行首/行内危险字符（= - + / -- // /* ` $ < > ~ @ # [ ] * _）不得变成块结构或注释
const dangerText = '= 开头 - 列表 + 加号 / 斜杠 1. 编号 -- // /* $x$ `c` <l> ~w @ref #h [x] *b* _i_ a\\b';
const dangerDoc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: dangerText }] }] };
const dangerSrc = model.serializeModelToTypst([], dangerDoc);
const dangerBody = dangerSrc.trim();
assert.ok(!/^=/.test(dangerBody), '行首 = 必须转义，不得变成标题');
assert.ok(dangerBody.includes('\\=') && dangerBody.includes('\\-') && dangerBody.includes('\\/'), '危险字符需全量转义');
assert.ok(!/(^|[^\\])\/\//.test(dangerBody), '正文不得出现未转义的 // 注释起始');
const dangerParsed = model.parseTypstToModel(dangerSrc);
assert.equal(dangerParsed.doc.content.length, 1, '危险字符段落不得被拆成标题/列表/源码块');
assert.equal(dangerParsed.doc.content[0].type, 'paragraph');
assert.equal(dangerParsed.doc.content[0].content.map((n) => n.text).join(''), dangerText, '全量转义后往返文本必须一致');
assert.equal(dangerParsed.unmodeledCount, 0, '正文危险字符不应产生 verbatimBlock');

// 21.2 行首 1. 必须转义为有序列表字面量
const numberedDoc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '1. 不是列表' }] }] };
const numberedSrc = model.serializeModelToTypst([], numberedDoc);
assert.ok(numberedSrc.includes('1\\. 不是列表'), '行首 1. 需转义');
const numberedParsed = model.parseTypstToModel(numberedSrc);
assert.equal(numberedParsed.doc.content[0].type, 'paragraph');
assert.equal(numberedParsed.doc.content[0].content.map((n) => n.text).join(''), '1. 不是列表');

// 21.3 函数形式内联标记（词中加粗不再用 *…*），旧版 *…* / _…_ 仍可解析
const boldDoc = { type: 'doc', content: [{ type: 'paragraph', content: [
  { type: 'text', text: '中' },
  { type: 'text', text: '文', marks: [{ type: 'bold' }] },
  { type: 'text', text: '字' },
  { type: 'text', text: '斜', marks: [{ type: 'italic' }] },
] }] };
const boldSrc = model.serializeModelToTypst([], boldDoc);
assert.ok(boldSrc.includes('#strong[文]'), '加粗序列化为 #strong[…]');
assert.ok(boldSrc.includes('#emph[斜]'), '斜体序列化为 #emph[…]');
const boldParsed = model.parseTypstToModel(boldSrc);
const boldRuns = boldParsed.doc.content[0].content;
assert.ok(boldRuns.some((n) => n.text === '文' && (n.marks ?? []).some((m) => m.type === 'bold')), '#strong 需解析回 bold mark');
assert.ok(boldRuns.some((n) => n.text === '斜' && (n.marks ?? []).some((m) => m.type === 'italic')), '#emph 需解析回 italic mark');
const legacyMarkup = model.parseTypstToModel('普通 *旧加粗* 与 _旧斜体_ 文本\n');
const legacyRuns = legacyMarkup.doc.content[0].content;
assert.ok(legacyRuns.some((n) => n.text === '旧加粗' && (n.marks ?? []).some((m) => m.type === 'bold')), '旧版 *…* 需兼容');
assert.ok(legacyRuns.some((n) => n.text === '旧斜体' && (n.marks ?? []).some((m) => m.type === 'italic')), '旧版 _…_ 需兼容');

// 21.4 字符串字面量转义：引号与换行不得破坏 preamble 行结构
const titleLines = model.preambleFromSettings({ ...defaultsMod.DEFAULT_SETTINGS }, '标题"引号"\n换行', installedFonts);
const titleLine = titleLines.find((l) => l.startsWith('#set document'));
assert.ok(titleLine && titleLine.includes('\\"引号\\"'), 'title 中的引号需转义');
assert.ok(titleLine && titleLine.includes('\\n换行'), 'title 中的换行需转义为 \\n');
assert.ok(!titleLines.some((l) => l.includes('\n')), 'preamble 每行不得包含未转义换行');

// 21.5 平衡扫描：多行 #set text / #set par、嵌套括号、字符串内括号、块注释里的括号
const complexSource = [
  '#import "@preview/pointless-size:0.1.3": zh, zihao',
  '#set document(title: "标题(含括号)与\\"引号\\"")',
  '#let f(x) = ((x + 1))',
  '#set text(',
  '  font: ("DengXian", "SimSun"),',
  '  /* ) 注释里的括号不参与计数 */',
  '  size: zh(5),',
  ')',
  '#set par(',
  '  justify: true,',
  '  first-line-indent: (amount: 2em, all: true),',
  ')',
  '',
  '正文第一段',
].join('\n');
const complexBlockParsed = model.parseTypstToModel(complexSource);
assert.equal(complexBlockParsed.preamble.length, 12, '多行指令块 + 嵌套括号 + 字符串/注释内括号必须整块收入 preamble');
assert.ok(complexBlockParsed.preamble.some((l) => l.includes('title: "标题(含括号)与\\"引号\\""')), '字符串内括号不得截断块');
assert.ok(complexBlockParsed.preamble.some((l) => l.includes('注释里的括号不参与计数')), '块注释行需随块保留');
assert.equal(complexBlockParsed.doc.content.length, 1);
assert.equal(complexBlockParsed.doc.content[0].type, 'paragraph');
assert.equal(complexBlockParsed.doc.content[0].content.map((n) => n.text).join(''), '正文第一段');
assert.equal(model.validateTypstBalance(model.serializeModelToTypst(complexBlockParsed.preamble, complexBlockParsed.doc)), null);

// 21.6 连续保存两次结果稳定（幂等），覆盖空文档/仅标题/图片/表格/批注与删除修订
const boundaryDocs = [
  { type: 'doc', content: [] },
  { type: 'doc', content: [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '仅标题' }] }] },
  { type: 'doc', content: [{ type: 'image', attrs: { relPath: 'assets/a.png', src: 'assets/a.png' } }] },
  { type: 'doc', content: [{ type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '表头' }] }] }] }] }] },
  { type: 'doc', content: [{ type: 'paragraph', content: [
    { type: 'text', text: '批注文字', marks: [{ type: 'typdocComment', attrs: { id: 'c1' } }] },
    { type: 'text', text: '删除修订', marks: [{ type: 'typdocSuggestion', attrs: { kind: 'delete' } }] },
    { type: 'text', text: '未决插入', marks: [{ type: 'typdocSuggestion', attrs: { kind: 'insert' } }] },
  ] }] },
];
for (const boundary of boundaryDocs) {
  const s1 = model.serializeModelToTypst(richPreamble, boundary);
  assert.equal(model.validateTypstBalance(s1), null, '边界文档首次保存需配对');
  const p1 = model.parseTypstToModel(s1);
  const s2 = model.serializeModelToTypst(p1.preamble, p1.doc);
  const p2 = model.parseTypstToModel(s2);
  const s3 = model.serializeModelToTypst(p2.preamble, p2.doc);
  assert.equal(model.validateTypstBalance(s2), null, '边界文档二次保存需配对');
  assert.equal(s2, s3, '连续保存两次结果必须稳定');
  assert.ok(!s1.includes('未决插入'), '未决插入修订不得写入正式 .typ');
  assert.ok(!s1.includes(' typdoc'), '批注/修订标记名不得泄漏进 .typ');
}

// 21.7 序列化绝不抛错：未知节点降级为文本，畸形节点不中断整篇保存
const unknownDoc = { type: 'doc', content: [
  { type: 'mysteryBlock', attrs: {}, content: [{ type: 'text', text: '未知块文本' }] },
  { type: 'paragraph', content: [{ type: 'mysteryInline', content: [{ type: 'text', text: '内联未知' }] }, { type: 'text', text: '正常' }] },
] };
let unknownOut = '';
assert.doesNotThrow(() => { unknownOut = model.serializeModelToTypst([], unknownDoc); }, '未知节点不得抛错');
assert.ok(unknownOut.includes('未知块文本'), '未知块降级需保留文本');
assert.ok(unknownOut.includes('正常'), '未知内联节点不得吞掉后续文本');
const throwingDoc = { type: 'doc', content: [
  { type: 'paragraph', get content() { throw new Error('boom'); } },
  { type: 'paragraph', content: [{ type: 'text', text: '异常之后的段落' }] },
] };
let throwingOut = '';
assert.doesNotThrow(() => { throwingOut = model.serializeModelToTypst([], throwingDoc); }, '单节点异常不得让保存崩溃');
assert.ok(throwingOut.includes('异常之后的段落'), '异常节点之后的内容必须照常序列化');

// 21.8 双路径恢复：state.json 的 model 精确恢复；无 model / 非法 model 回退 best-effort 解析
const stateModel = { type: 'doc', content: [{ type: 'paragraph', content: [
  { type: 'text', text: '来自 state.json 的正文' },
  { type: 'text', text: '加粗', marks: [{ type: 'bold' }] },
] }] };
const dualSource = model.serializeModelToTypst(
  ['#set text(', '  size: zh(5),', ')', '', 'main.typ 里的旧正文'],
  { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'main.typ 里的旧正文' }] }] },
);
const fromState = model.restoreModelFromSidecar(dualSource, { model: stateModel });
assert.equal(fromState.fromState, true, '带 model 的 .typz 应走状态精确恢复');
assert.equal(fromState.doc.content[0].content.map((n) => n.text).join(''), '来自 state.json 的正文加粗');
assert.deepEqual(fromState.preamble, ['#set text(', '  size: zh(5),', ')'], 'preamble 仍取 main.typ 源码');
fromState.doc.content[0].content[0].text = '被修改';
assert.equal(stateModel.content[0].content[0].text, '来自 state.json 的正文', '恢复的 model 必须深拷贝，不能改到入参');
const fromParse = model.restoreModelFromSidecar(dualSource, null);
assert.equal(fromParse.fromState, false, '外部 .typ 走 best-effort 解析');
assert.equal(fromParse.doc.content[0].content.map((n) => n.text).join(''), 'main.typ 里的旧正文');
const badModel = model.restoreModelFromSidecar(dualSource, { model: { type: 'doc' } });
assert.equal(badModel.fromState, false, '非法 model 必须回退解析');
assert.equal(model.isValidDocModel(stateModel), true);
assert.equal(model.isValidDocModel({ type: 'doc' }), false);
assert.equal(model.isValidDocModel({ type: 'doc', content: [{ nope: 1 }] }), false);
assert.equal(model.isValidDocModel(null), false);

// 21.9 v0.1.3 静态约束：借鉴清单存在、编辑器接入双路径与模型快照
const borrowing = readFileSync(fileURLToPath(new URL('../docs/architecture-borrowing.md', import.meta.url)), 'utf8');
for (const token of ['escapeMarkup', 'readBalancedFrom', 'splitTopLevel', 'scanTopLevel', 'STATE_MARKER', '暂不重构']) {
  assert.ok(borrowing.includes(token), `架构对照文档缺少：${token}`);
}
const modelSrc = readFileSync(fileURLToPath(new URL('../src/editor/typstModel.ts', import.meta.url)), 'utf8');
for (const token of ['export function escapeTypstText', '#strong[', '#emph[', 'export function restoreModelFromSidecar', 'export function isValidDocModel']) {
  assert.ok(modelSrc.includes(token), `typstModel 缺少 v0.1.3 收敛逻辑：${token}`);
}
assert.ok(editorSrc.includes('restoreModelFromSidecar('), 'EditorPage 需接入双路径恢复');
assert.ok(editorSrc.includes('...(model ? { model } : {})'), '保存 sidecar 需附带 model 快照');
const typesSrc = readFileSync(fileURLToPath(new URL('../src/services/types.ts', import.meta.url)), 'utf8');
assert.ok(/model\?: unknown/.test(typesSrc), 'SidecarData 需声明 model 快照字段');

// 21.10 构建磁盘纪律：prebuild 守卫、清理过期哈希目录与空间阈值检查存在
const pkg = JSON.parse(readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8'));
assert.equal(pkg.version, '0.1.10', 'package.json 版本应为 0.1.10');
assert.equal(pkg.scripts.prebuild, 'node scripts/build-guard.mjs', 'npm run build 前必须运行磁盘守卫');
const guardSrc = readFileSync(fileURLToPath(new URL('../scripts/build-guard.mjs', import.meta.url)), 'utf8');
for (const token of ['release', 'build', 'typdoc', 'TYPDOC_MIN_FREE_MB', 'statfsSync', 'rmSync', 'process.exit(1)']) {
  assert.ok(guardSrc.includes(token), `build-guard 缺少磁盘纪律逻辑：${token}`);
}
assert.ok(!/mklink|\/J|Junction/i.test(guardSrc), '不得用 node_modules 目录联接绕过空间检查');

// ===== 22. v0.1.4 修复回归（草稿/双击直达/审阅右栏/按钮审计/清理）=====

// 22.1 审阅状态单一来源：mergeSuggestions 由文档标记实时派生修订列表
const reviewSync = loadTS('../src/editor/reviewSync.ts');
const baseSuggestions = [{ id: 'rev_old', kind: 'insert', text: '旧', status: 'pending', createdAt: '2026-01-01T00:00:00Z', author: 'Zhou Michael' }];
const seen1 = new Set();
// 文档中没有任何修订标记：未在文档出现过的未决项（刚恢复尚未挂标记）保留，不误删
const keepUnseen = reviewSync.mergeSuggestions(baseSuggestions, [], '正文', seen1);
assert.equal(keepUnseen.length, 1, '尚未在文档中出现的未决修订不应被误删');
// 文档第一次出现新修订标记：新增 pending 条目并记录 seen
const runsA = [{ id: 'rev_new', kind: 'insert', author: 'Zhou Michael', createdAt: '2026-12-31T00:00:00Z', from: 2, to: 5 }];
const afterAdd = reviewSync.mergeSuggestions(baseSuggestions, runsA, '正文新增内容', seen1);
assert.ok(afterAdd.some((x) => x.id === 'rev_new' && x.status === 'pending' && x.text === '新增内'), '打字产生修订后右栏必须立即出现该修订条目');
assert.equal(afterAdd.find((x) => x.id === 'rev_old').status, 'pending', '未在文档出现的旧未决项仍保留');
assert.ok(seen1.has('rev_new'));
// 连续输入合并：同一 id 文本随文档增长更新
const runsB = [{ id: 'rev_new', kind: 'insert', author: 'Zhou Michael', createdAt: '2026-12-31T00:00:00Z', from: 2, to: 7 }];
const afterMore = reviewSync.mergeSuggestions(afterAdd, runsB, '正文新增内容继续', seen1);
assert.equal(afterMore.filter((x) => x.id === 'rev_new').length, 1, '连续输入不得产生重复修订条目');
assert.equal(afterMore.find((x) => x.id === 'rev_new').text, '新增内容继', '连续输入的修订文本需实时更新');
// 接受/拒绝/撤销后标记消失：曾出现过的 pending 项被移除
const afterResolve = reviewSync.mergeSuggestions(afterMore, [], '正文', seen1);
assert.ok(!afterResolve.some((x) => x.id === 'rev_new' && x.status === 'pending'), '标记消失后未决项应被移除');
// 已处理的历史项保留
const hist = [{ id: 'h1', kind: 'insert', text: 'x', status: 'accepted', createdAt: '2026-01-01T00:00:00Z' }];
assert.equal(reviewSync.mergeSuggestions(hist, [], '正文', new Set()).length, 1, '已接受/拒绝的历史项保留');

// 22.2 锚点重复文本漂移：至少补重复文本场景测试（已知限制记入技术债）
const dupFlat = '重复片段甲重复片段乙重复片段丙';
const dupAnchor = anchorMod.anchorForRange(dupFlat, 4, 8, 4);
assert.equal(anchorMod.locateAnchor(dupFlat, dupAnchor, '乙').from, 9, '带唯一中段文本时应定位到唯一匹配');
const dupAnchor2 = anchorMod.anchorForRange(dupFlat, 4, 8, 2);
const dupLoc = anchorMod.locateAnchor(dupFlat, dupAnchor2, '甲');
assert.ok(dupLoc && dupLoc.from >= 0, '重复文本锚点应给出确定位置（可能为首个匹配，属已知漂移限制）');
assert.equal(anchorMod.locateAnchor('完全不同', { before: '重复片段', after: '重复片段' }, '甲'), null, '上下文完全找不到时返回 null 由调用方兜底');

// 22.3 静态约束：v0.1.4 关键修复都在位
const editorSrc2 = readFileSync(fileURLToPath(new URL('../src/pages/EditorPage.tsx', import.meta.url)), 'utf8');
assert.ok(editorSrc2.includes('mergeSuggestions(prev, runs, flatText, seen)'), 'EditorPage 必须从文档标记实时同步修订列表');
assert.ok(editorSrc2.includes("transaction.getMeta('typdocRevision')") === false, '不得再依赖 onTransaction 读不到的追加事务 meta');
// 快捷键 effect 必须在 deleteComment 之外（v0.1.2 awk 搬运曾把它塞进 deleteComment 函数体导致快捷键只在删批注时才注册）
const delStart = editorSrc2.indexOf('const deleteComment = useCallback(');
const delClose = editorSrc2.indexOf('\n  );\n', delStart);
const delBlock = editorSrc2.slice(delStart, delClose);
assert.ok(delBlock.includes("onNotify('已删除批注并清除正文高亮')"), 'deleteComment 函数体应完整');
assert.ok(!delBlock.includes('useEffect('), '快捷键 effect 不得嵌在 deleteComment 体内');
assert.ok(!delBlock.includes('window.addEventListener'), '快捷键监听不得嵌在 deleteComment 体内');
const keydownIdx = editorSrc2.indexOf("window.addEventListener('keydown', onKey)");
assert.ok(keydownIdx > delClose, '快捷键 effect 必须位于 deleteComment 定义结束之后');
assert.ok(editorSrc2.includes("window.addEventListener('keydown', onKey)"), '快捷键监听必须存在');
assert.ok(editorSrc2.includes('onLocateSuggestion={locateSuggestionItem}'), '审阅面板需支持点击条目定位正文');
assert.ok(/if \(mode === 'review'\) setSideTab/.test(editorSrc2), '进入审阅模式应自动切到审阅页签');

const sidePanelSrc2 = readFileSync(fileURLToPath(new URL('../src/components/EditorSidePanels.tsx', import.meta.url)), 'utf8');
assert.ok(sidePanelSrc2.includes('onLocateSuggestion'), 'SidePanel 需支持修订定位');
assert.ok(sidePanelSrc2.includes('点击定位到修订位置'), '修订卡片需可点击定位');

// 草稿：忽略标记/管理命令/启动文件直达
const draftsRs2 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/drafts.rs', import.meta.url)), 'utf8');
for (const token of ['dismissed', 'list_all_drafts', 'dismiss_draft', 'dismiss_all_drafts', 'delete_all_drafts', 'ignored', 'is_draft_ignored']) {
  assert.ok(draftsRs2.includes(token), `drafts.rs 缺少草稿治理逻辑：${token}`);
}
const libRs2 = readFileSync(fileURLToPath(new URL('../src-tauri/src/lib.rs', import.meta.url)), 'utf8');
for (const token of ['startup_file_from_args', 'take_startup_file', '.setup(', 'dismiss_all_drafts', 'delete_all_drafts']) {
  assert.ok(libRs2.includes(token), `lib.rs 缺少启动文件/草稿命令注册：${token}`);
}
assert.ok(tauriConf.bundle.fileAssociations?.[0]?.ext?.includes('typz'), 'tauri.conf.json 需注册 .typz 文件关联');
assert.ok(tauriConf.bundle.fileAssociations?.[0]?.ext?.includes('typ'), 'tauri.conf.json 需注册 .typ 文件关联');

const appSrc2 = readFileSync(fileURLToPath(new URL('../src/App.tsx', import.meta.url)), 'utf8');
for (const token of ['takeStartupFile', "view !== 'editor'", 'DraftsDialog', 'dismissAllDrafts', 'deleteAllDrafts', 'openDraftsManager']) {
  assert.ok(appSrc2.includes(token), `App.tsx 缺少 v0.1.4 逻辑：${token}`);
}
const settingsSrc2 = readFileSync(fileURLToPath(new URL('../src/pages/SettingsPage.tsx', import.meta.url)), 'utf8');
assert.ok(settingsSrc2.includes('onManageDrafts') && settingsSrc2.includes('草稿管理'), '选项页需提供草稿管理入口');

// 按钮审计：假按钮必须禁用并带 tooltip
const ribbonSrc2 = readFileSync(fileURLToPath(new URL('../src/components/Ribbon.tsx', import.meta.url)), 'utf8');
for (const token of ['下标（尚未实现）', '上标（尚未实现）', '文本效果（尚未实现）', '字符边框（尚未实现）', '多级列表（尚未实现）', '排序（尚未实现）', '编辑标记（尚未实现）', '尚未实现：共享与协作']) {
  assert.ok(ribbonSrc2.includes(token), `Ribbon 未实现按钮需禁用并标注：${token}`);
}
assert.ok(!ribbonSrc2.includes("onNotify('下标将在后续版本支持"), '不得保留点击只弹提示的假按钮');
const startSrc2 = readFileSync(fileURLToPath(new URL('../src/pages/StartPage.tsx', import.meta.url)), 'utf8');
assert.ok(/disabled title="尚未实现：模板库/.test(startSrc2), '开始页模板入口需禁用并提示尚未实现');
const backstageSrc2 = readFileSync(fileURLToPath(new URL('../src/pages/BackstagePage.tsx', import.meta.url)), 'utf8');
assert.ok(backstageSrc2.includes("item.key === 'newFromTemplate'") && backstageSrc2.includes("item.key === 'export'"), '文件页未实现入口需禁用');

// 死代码与死样式清理
assert.equal(existsSync(fileURLToPath(new URL('../src/components/Sidebar.tsx', import.meta.url))), false, 'Sidebar.tsx 应已删除');
const globalCss2 = readFileSync(fileURLToPath(new URL('../src/styles/global.css', import.meta.url)), 'utf8');
for (const dead of ['.sidebar {', '.brand {', '.nav-item {', '.sidebar-footer {']) {
  assert.ok(!globalCss2.includes(dead), `global.css 仍含死样式：${dead}`);
}
// 文档落地
for (const docPath of ['../docs/architecture-plan.md', '../docs/ui-borrowing.md', '../docs/button-audit.md']) {
  const docText = readFileSync(fileURLToPath(new URL(docPath, import.meta.url)), 'utf8');
  assert.ok(docText.length > 300, `${docPath} 内容不足`);
}

// ===== 23. v0.1.5：阶段 B 真实渲染/液态玻璃/功能点亮/单实例 =====

// 23.1 阶段 B 页面几何（pt→px、校准与回退、分页帧、透明度）
const geo = loadTS('../src/editor/pageGeometry.ts');
assert.equal(Math.round(geo.ptToPx(72)), 96, '72pt 应等于 96px');
const layoutInfo = geo.parsePageLayout(['#set page(paper: "a4", margin: (x: 2.5cm, y: 2cm))']);
assert.equal(layoutInfo.paper, 'a4');
assert.equal(layoutInfo.marginXCm, 2.5);
assert.equal(layoutInfo.marginYCm, 2);
const calibrated = geo.resolvePaperGeometry([{ widthPt: 595.28, heightPt: 841.89 }], layoutInfo, 2);
assert.equal(calibrated.calibrated, true, '有真实页面几何时应标记已校准');
assert.equal(calibrated.widthPx, 794);
assert.equal(calibrated.heightPx, 1123);
assert.equal(calibrated.marginYPx, Math.round(geo.cmToPx(2)));
assert.equal(calibrated.pageCount, 2);
const fallbackGeo = geo.resolvePaperGeometry([], layoutInfo, 1);
assert.equal(fallbackGeo.calibrated, false, '无真实编译结果时回退 A4 并标记未校准');
assert.equal(fallbackGeo.widthPx, 794);
const frames = geo.buildPageFrames([{ index: 0, svg: '<svg/>', widthPt: 595.28, heightPt: 841.89 }], 50);
assert.equal(frames.length, 1);
assert.equal(frames[0].widthPx, 397, '50% 缩放宽度应为 397px');
assert.equal(frames[0].svg, '<svg/>');
assert.equal(typeof geo.clampRenderOpacity, 'undefined', 'v0.1.7 已移除底图透明度函数（底图叠影架构性删除）');
assert.equal(geo.parsePageLayout(['#set page(paper: "a4", flipped: true, margin: (x: 2cm, y: 2cm))']).flipped, true);
assert.equal(geo.parsePageLayout(['#set page(paper: "a4", columns: 2, margin: (x: 2cm, y: 2cm))']).columns, 2);

// 23.2 新功能节点序列化 / 反解析往返
const featPreamble = model.preambleFromSettings(defaultsMod.DEFAULT_SETTINGS, '功能点亮', installedFonts);
const featDoc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '第一章' }] },
    { type: 'paragraph', content: [
      { type: 'text', text: '行内公式：' },
      { type: 'typstMath', attrs: { formula: 'x^2 + y^2 = r^2' } },
      { type: 'text', text: '，脚注' },
      { type: 'typstFootnote', attrs: { text: '脚注内容 *重点*' } },
      { type: 'text', text: '，引用 ' },
      { type: 'typstRef', attrs: { target: 'h-1', label: '第一章' } },
    ] },
    { type: 'tocBlock' },
    { type: 'image', attrs: { relPath: 'assets/a.png', src: 'assets/a.png', width: '60%', caption: '图 1 架构 *说明*' } },
    { type: 'pageBreak' },
    { type: 'bibliographyBlock', attrs: { entries: ['作者甲. 文献一. 2024.', '作者乙. 文献二. 2025.'] } },
  ],
};
const featSource = model.serializeModelToTypst(featPreamble, featDoc);
assert.ok(featSource.includes('#footnote[脚注内容 \\*重点\\*]'), '脚注应序列化为 #footnote[...] 并转义危险字符');
assert.ok(featSource.includes('$x^2 + y^2 = r^2$'), '行内公式应序列化为 $...$');
assert.ok(featSource.includes('= 第一章 <h-1>'), '含交叉引用时标题应带稳定标签 <h-1>');
assert.ok(featSource.includes('@h-1'), '交叉引用应序列化为 @h-1');
assert.ok(featSource.includes('#outline()'), '目录应序列化为 #outline()');
assert.ok(featSource.includes('#figure(image("assets/a.png", width: 60%), caption: [图 1 架构 \\*说明\\*])'), '图片宽度与题注应序列化为 #figure');
assert.ok(featSource.includes('#pagebreak()'), '分页符应序列化为 #pagebreak()');
assert.ok(featSource.includes('= 参考文献'), '参考文献块应输出标题');
assert.equal(model.validateTypstBalance(featSource), null, '功能节点生成的源码括号必须闭合');

const featParsed = model.parseTypstToModel(featSource);
const featFlat = JSON.stringify(featParsed.doc);
assert.ok(featFlat.includes('"typstMath"') && featFlat.includes('x^2 + y^2 = r^2'), '公式应可反解析');
assert.ok(featFlat.includes('"typstFootnote"') && featFlat.includes('脚注内容 *重点*'), '脚注应可反解析并还原转义');
assert.ok(featFlat.includes('"typstRef"') && featFlat.includes('"target":"h-1"'), '交叉引用应可反解析');
assert.ok(featFlat.includes('"tocBlock"'), '目录应可反解析');
assert.ok(featFlat.includes('"width":"60%"') && featFlat.includes('"caption":"图 1 架构 *说明*"'), '图片宽度与题注应可反解析');
assert.ok(featFlat.includes('"pageBreak"'), '分页符应可反解析');
assert.ok(featFlat.includes('"bibliographyBlock"') && featFlat.includes('作者乙. 文献二. 2025.'), '参考文献应可反解析');
const featResaved = model.serializeModelToTypst(featParsed.preamble, featParsed.doc);
assert.equal(model.validateTypstBalance(featResaved), null, '功能节点二次保存仍须闭合');
const plainPreamble = ['#set page(paper: "a4", margin: (x: 2.5cm, y: 2.5cm))'];
const plainDoc = { type: 'doc', content: [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '纯标题' }] }] };
assert.ok(model.serializeModelToTypst(plainPreamble, plainDoc).includes('= 纯标题\n'), '无交叉引用时标题不追加标签');

// 23.3 设计预设与布局映射
const designed = model.applyDesignToPreamble(featPreamble, 'emerald');
assert.ok(designed.some((l) => l.includes('#show heading: set text(fill: rgb("#0f5f52"))')), '设计预设应写入标题颜色');
assert.equal(model.designFromPreamble(designed), 'emerald');
const redesigned = model.applyDesignToPreamble(designed, 'crimson');
assert.equal(redesigned.filter((l) => l.startsWith('#show heading:')).length, 1, '重复应用设计预设不得叠加');
const laidOut = model.applyLayoutToPreamble(redesigned, { paper: 'b5', flipped: true, columns: 2, marginX: 1.8, marginY: 2.2, firstLineIndentEm: 0, parSpacingEm: 0.8 });
const joinedLayout = laidOut.join('\n');
assert.ok(joinedLayout.includes('#set page(paper: "iso-b5", flipped: true, columns: 2, margin: (x: 1.8cm, y: 2.2cm))'), '布局页签应正确映射 #set page');
assert.ok(joinedLayout.includes('#set par(justify: true, first-line-indent: (amount: 0em, all: true), spacing: 0.8em)'), '布局页签应正确映射 #set par');
assert.equal(laidOut.filter((l) => l.startsWith('#set page(')).length, 1);
assert.equal(laidOut.filter((l) => l.startsWith('#set par(')).length, 1);

// 23.4 静态约束：阶段 B / 液态玻璃 / 单实例 / 功能点亮
const tokensSrc = readFileSync(fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url)), 'utf8');
assert.ok(tokensSrc.includes("[data-theme='glass-light']") && tokensSrc.includes("[data-theme='glass-dark']"), '液态玻璃浅/深 token 必须存在');
assert.ok(tokensSrc.includes('--glass-blur') && tokensSrc.includes('backdrop-filter: blur(var(--glass-blur))'), '液态玻璃需 backdrop-filter 模糊');
assert.ok(tokensSrc.includes('--glass-surface') && tokensSrc.includes('--glass-shadow'), '液态玻璃需表面/阴影 token');
const themesSrc = readFileSync(fileURLToPath(new URL('../src/theme/themes.ts', import.meta.url)), 'utf8');
assert.ok(themesSrc.includes("'glass-light'") && themesSrc.includes("'glass-dark'") && themesSrc.includes('液态玻璃·浅色'), '主题选项需包含液态玻璃浅/深');
const editorSrc3 = readFileSync(fileURLToPath(new URL('../src/pages/EditorPage.tsx', import.meta.url)), 'utf8');
for (const token of ['compilePages', 'PageRenderLayer', 'stageb-banner', 'paperGeometry', 'applyDesignToPreamble', 'applyLayoutToPreamble', 'typstMath', 'typstFootnote', 'typstRef', 'tocBlock', 'pageBreak', 'bibliographyBlock', 'saveImageData', 'onPasteImage', 'CrossReferenceDialog', 'HelpDialog']) {
  assert.ok(editorSrc3.includes(token), `EditorPage 缺少 v0.1.5 接入：${token}`);
}
assert.ok(editorSrc3.includes('.compilePages('), 'EditorPage 必须调用 compilePages');
assert.ok(editorSrc3.includes('保留上次成功'), '真实渲染失败需保留上次结果');
const ribbonSrc3 = readFileSync(fileURLToPath(new URL('../src/components/Ribbon.tsx', import.meta.url)), 'utf8');
for (const token of ['分页预览', '关闭', '文档主题', '页面设置', '页边距', '分栏', '参考文献', '交叉引用', 'OfficePLUS', 'AxMath', 'PDF 工具箱', '快速上手', '反馈问题']) {
  assert.ok(ribbonSrc3.includes(token), `Ribbon 缺少 v0.1.5 内容：${token}`);
}
assert.ok(!ribbonSrc3.includes('底图叠影') && !ribbonSrc3.includes('底图透明度') && !ribbonSrc3.includes('renderOpacity'), 'v0.1.7 视图页签不得再含底图叠影 / 透明度滑块');
const kernelSrc = readFileSync(fileURLToPath(new URL('../src/editor/EditorKernel.ts', import.meta.url)), 'utf8');
assert.ok(kernelSrc.includes('handlePaste') && kernelSrc.includes('onPasteImage'), '编辑器需支持粘贴图片');
const engineRs = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/typst_engine.rs', import.meta.url)), 'utf8');
for (const token of ['pub fn compile_pages', 'MAX_RENDER_PAGES', 'PageRender', 'typst_svg::svg(page)', 'compile_pages_returns_real_page_geometry']) {
  assert.ok(engineRs.includes(token), `Rust 逐页渲染缺少：${token}`);
}
const libRs3 = readFileSync(fileURLToPath(new URL('../src-tauri/src/lib.rs', import.meta.url)), 'utf8');
assert.ok(libRs3.includes('tauri_plugin_single_instance::init') && libRs3.includes('typdoc-open-file-request'), 'Rust 需接入单实例并转发打开事件');
assert.ok(libRs3.includes('commands::typst_engine::compile_pages') && libRs3.includes('commands::files::save_image_data'), '新增命令需注册');
const filesRsV15 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/files.rs', import.meta.url)), 'utf8');
assert.ok(filesRsV15.includes('pub fn save_image_data'), '粘贴图片需持久化到 assets/');
const cargoToml = readFileSync(fileURLToPath(new URL('../src-tauri/Cargo.toml', import.meta.url)), 'utf8');
assert.ok(cargoToml.includes('tauri-plugin-single-instance'), 'Cargo.toml 需声明单实例插件');
const appSrc3 = readFileSync(fileURLToPath(new URL('../src/App.tsx', import.meta.url)), 'utf8');
assert.ok(appSrc3.includes("listen<string | null>('typdoc-open-file-request'") && appSrc3.includes('无法打开文件'), '前端需监听单实例转发事件并处理坏文件');
const sideSrc3 = readFileSync(fileURLToPath(new URL('../src/components/EditorSidePanels.tsx', import.meta.url)), 'utf8');
assert.ok(sideSrc3.includes('nav-page-thumb-svg') && sideSrc3.includes('pageSvgs'), '导航面板需显示真实渲染页面缩略图');
assert.ok(sideSrc3.includes('编译结果'), '预览页签改名为编译结果并保留');
for (const docPath of ['../docs/word-feature-coverage.md', '../docs/stage-b-prototype.md']) {
  const docText = readFileSync(fileURLToPath(new URL(docPath, import.meta.url)), 'utf8');
  assert.ok(docText.length > 1000, `${docPath} 内容不足`);
}
const featMapSrc = readFileSync(fileURLToPath(new URL('../docs/word-feature-coverage.md', import.meta.url)), 'utf8');
for (const tab of ['插入（Insert）', '设计（Design）', '布局（Layout）', '引用（References）', '审阅（Review）', '视图（View）', '帮助（Help）']) {
  assert.ok(featMapSrc.includes(tab), `覆盖表缺页签：${tab}`);
}

// 24. 主题双跟随系统（v0.1.6）：皮肤 × 模式映射、旧设置迁移、DOM 预应用
const theme = loadTS('../src/theme/themes.ts');
const roundTrips = [
  [{ skin: 'builtin', scheme: 'light' }, 'light'],
  [{ skin: 'builtin', scheme: 'dark' }, 'dark'],
  [{ skin: 'builtin', scheme: 'system' }, 'system'],
  [{ skin: 'glass', scheme: 'light' }, 'glass-light'],
  [{ skin: 'glass', scheme: 'dark' }, 'glass-dark'],
  [{ skin: 'glass', scheme: 'system' }, 'glass-system'],
  [{ skin: 'classic-blue', scheme: 'light' }, 'classic-blue'],
];
for (const [choice, token] of roundTrips) {
  assert.equal(theme.toThemeToken(choice), token, `toThemeToken 应映射为 ${token}`);
  const parsed = theme.parseThemeToken(token);
  assert.equal(parsed.skin, choice.skin, `${token} 皮肤解析错误`);
  if (choice.skin !== 'classic-blue') assert.equal(parsed.scheme, choice.scheme, `${token} 模式解析错误`);
  assert.equal(theme.normalizeThemeToken(token), token, `${token} 归一化应保持不变`);
}
// 旧设置迁移：v0.1.5 的 6 个值 + 更老的 auto 全部不丢选择
assert.deepEqual(theme.parseThemeToken('light'), { skin: 'builtin', scheme: 'light' });
assert.deepEqual(theme.parseThemeToken('dark'), { skin: 'builtin', scheme: 'dark' });
assert.deepEqual(theme.parseThemeToken('auto'), { skin: 'builtin', scheme: 'system' });
assert.equal(theme.normalizeThemeToken('auto'), 'system', '旧 auto 迁移为 system');
assert.deepEqual(theme.parseThemeToken('classic-blue'), { skin: 'classic-blue', scheme: 'light' });
assert.deepEqual(theme.parseThemeToken('glass-light'), { skin: 'glass', scheme: 'light' });
assert.deepEqual(theme.parseThemeToken('glass-dark'), { skin: 'glass', scheme: 'dark' });
assert.equal(theme.normalizeThemeToken('unknown-token'), 'light', '未知值回退内置浅色');
// 双跟随系统解析
assert.equal(theme.resolveTheme('system', true), 'dark');
assert.equal(theme.resolveTheme('system', false), 'light');
assert.equal(theme.resolveTheme('glass-system', true), 'glass-dark', '液态玻璃跟随系统深色');
assert.equal(theme.resolveTheme('glass-system', false), 'glass-light', '液态玻璃跟随系统浅色');
// 非跟随项不随系统变化；经典蓝为手动预设
assert.equal(theme.resolveTheme('light', true), 'light');
assert.equal(theme.resolveTheme('glass-light', true), 'glass-light');
assert.equal(theme.resolveTheme('glass-dark', false), 'glass-dark');
assert.equal(theme.resolveTheme('classic-blue', true), 'classic-blue', '经典蓝不参与跟随系统');
assert.equal(theme.resolveTheme('classic-blue', false), 'classic-blue');
assert.equal(theme.followsSystem('system'), true);
assert.equal(theme.followsSystem('auto'), true);
assert.equal(theme.followsSystem('glass-system'), true);
assert.equal(theme.followsSystem('light'), false);
assert.equal(theme.followsSystem('glass-dark'), false);
assert.equal(theme.followsSystem('classic-blue'), false);
// 文案明确表达两套跟随系统
assert.ok(theme.themeSummary('system', false).includes('内置 · 跟随系统'), '应明确显示 内置·跟随系统');
assert.ok(theme.themeSummary('glass-system', true).includes('液态玻璃 · 跟随系统'), '应明确显示 液态玻璃·跟随系统');
assert.ok(theme.themeSummary('classic-blue', true).includes('手动预设'), '经典蓝需标注手动预设');
// applyThemeToDom 写入 data-theme / data-theme-mode
globalThis.document = { documentElement: { dataset: {} } };
assert.equal(theme.applyThemeToDom('glass-system', true), 'glass-dark');
assert.equal(globalThis.document.documentElement.dataset.theme, 'glass-dark');
assert.equal(globalThis.document.documentElement.dataset.themeMode, 'glass-system');
assert.equal(theme.applyThemeToDom('system', true), 'dark');
assert.equal(globalThis.document.documentElement.dataset.theme, 'dark');
assert.equal(globalThis.document.documentElement.dataset.themeMode, 'system');
delete globalThis.document;
// 首帧预应用脚本需覆盖双跟随与经典蓝
const indexHtml = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
assert.ok(indexHtml.includes("token === 'glass-system'") && indexHtml.includes("token === 'system'"), '首帧脚本需处理两套跟随系统');
assert.ok(indexHtml.includes("'classic-blue'") && indexHtml.includes('dataset.themeMode'), '首帧脚本需处理经典蓝并写入 themeMode');
const settingsPage6 = readFileSync(fileURLToPath(new URL('../src/pages/SettingsPage.tsx', import.meta.url)), 'utf8');
assert.ok(settingsPage6.includes('跟随系统（内置）') && settingsPage6.includes('跟随系统（液态玻璃）'), '选项页需明确两套跟随系统文案');
assert.ok(settingsPage6.includes('不参与跟随系统'), '选项页需说明经典蓝不参与跟随系统');

// 25. v0.1.6：页眉页脚 / 页面设置 / 文本框 / 目录样式 / 样式定义 / 图表引用
const basePre = model.preambleFromSettings({ defaultFont: 'DengXian', defaultFontSizeArg: 5, paper: 'a4', marginX: 2.5, marginY: 2.5 }, '测试');
// 25.1 页眉页脚
const hfThree = { ...model.defaultHeaderFooter(), preset: 'three-col', headerLeft: '左', headerCenter: '中', headerRight: '右' };
const preHf = model.applyHeaderFooterToPreamble(basePre, hfThree);
const hfLine = preHf.find((l) => l.startsWith('#set page(header:'));
assert.ok(hfLine && hfLine.includes('grid(columns: (1fr, 1fr, 1fr)') && hfLine.includes('align(left)[左]'), '三栏页眉应生成 Typst grid');
assert.ok(hfLine.includes('header-ascent: 1.25cm') && hfLine.includes('footer-descent: 1.25cm'), '页眉页脚距边界应写入 header-ascent/footer-descent');
assert.equal(preHf.filter((l) => l.startsWith('#set page(header:')).length, 1, '重复应用不得叠加页眉页脚行');
const hfBack = model.parseHeaderFooterFromPreamble(preHf);
assert.equal(hfBack.preset, 'three-col');
assert.equal(hfBack.headerLeft, '左');
assert.equal(hfBack.headerRight, '右');
const hfBorder = model.applyHeaderFooterToPreamble(basePre, { ...model.defaultHeaderFooter(), preset: 'border', headerText: '标题' });
assert.ok(hfBorder.some((l) => l.startsWith('#set page(header:') && l.includes('stroke: (bottom: 0.5pt + luma(150))')), '边线型页眉应生成底部描边 block');
const hfPageNo = model.buildHeaderFooterTypst({ ...model.defaultHeaderFooter(), preset: 'page-number', showPageNumber: true });
assert.ok(hfPageNo.includes('context [第 #counter(page).display() 页 / 共 #counter(page).final().first() 页]'), '页码应使用 context 计数器 + 总页数');
const hfFirst = model.buildHeaderFooterTypst({ ...model.defaultHeaderFooter(), preset: 'border', headerText: 'H', firstPageDifferent: true, headerFirst: '首页' });
assert.ok(hfFirst.includes('context { if counter(page).get().first() == 1 [首页] else '), '首页不同应生成 context 条件');
const hfOdd = model.buildHeaderFooterTypst({ ...model.defaultHeaderFooter(), preset: 'border', headerText: '奇', oddEvenDifferent: true, headerEven: '偶' });
assert.ok(hfOdd.includes('calc.odd(counter(page).get().first())') && hfOdd.includes('[偶]'), '奇偶页不同应生成 calc.odd 条件');
const hfBoth = model.buildHeaderFooterTypst({ ...model.defaultHeaderFooter(), preset: 'three-col', headerCenter: '中', firstPageDifferent: true, headerFirst: '首页', oddEvenDifferent: true, headerEven: '偶' });
assert.ok(hfBoth.includes('let n = counter(page).get().first(); if n == 1 [首页] else if calc.odd(n)'), '首页+奇偶同时启用应生成组合条件');
const preHfBlank = model.applyHeaderFooterToPreamble(preHf, model.defaultHeaderFooter());
assert.ok(!preHfBlank.some((l) => l.startsWith('#set page(header:')), '空白预设应移除页眉页脚托管行');
assert.equal(model.parseHeaderFooterFromPreamble(preHfBlank).preset, 'blank');
assert.ok(!preHfBlank.join('\n').includes('#outline(title:'), '清理阶段无干扰');

// 25.2 页面设置
const psBase = model.defaultPageSetup();
const psApplied = model.applyPageSetupToPreamble(preHf, {
  ...psBase, paper: 'b5', orientation: 'landscape', marginTopCm: 2, marginBottomCm: 2.5, marginLeftCm: 3, marginRightCm: 2,
  gutterCm: 1, gutterPosition: 'left', columns: 2, gridType: 'lines-and-chars', verticalAlign: 'center',
});
const psLine = psApplied.find((l) => l.startsWith('#set page(') && !l.includes('header:'));
assert.ok(psLine === '#set page(paper: "iso-b5", flipped: true, columns: 2, margin: (top: 2cm, bottom: 2.5cm, left: 4cm, right: 2cm))', `页面设置行错误：${psLine}`);
const psBack = model.parsePageSetupFromPreamble(psApplied);
assert.equal(psBack.paper, 'b5');
assert.equal(psBack.orientation, 'landscape');
assert.equal(psBack.marginLeftCm, 3, '标记应保留不含装订线的原始左边距');
assert.equal(psBack.columns, 2);
assert.equal(psBack.gridType, 'lines-and-chars');
assert.equal(psBack.verticalAlign, 'center', 'Typst 无对应的偏好项应随标记往返');
const psCustom = model.buildPageSetupTypst({ ...psBase, paper: 'custom', customWidthCm: 18, customHeightCm: 26 });
assert.ok(psCustom.includes('width: 18cm, height: 26cm'), '自定义纸张应写入 width/height');
// 页面设置后再用快速布局（只改纸张）不得丢页眉页脚行与四边页边距
const psThenLayout = model.applyLayoutToPreamble(psApplied, { paper: 'a4' });
assert.ok(psThenLayout.some((l) => l.startsWith('#set page(header:')), '快速布局不得删除页眉页脚行');
assert.ok(psThenLayout.some((l) => l.includes('margin: (top: 2cm, bottom: 2.5cm, left: 4cm, right: 2cm)')), '快速布局未指定边距时应保留四边独立页边距');
const psThenLayout2 = model.applyLayoutToPreamble(psApplied, { marginX: 1.5, marginY: 1.5 });
assert.ok(psThenLayout2.some((l) => l.includes('margin: (x: 1.5cm, y: 1.5cm)')), '显式指定 X/Y 边距时按 x/y 写入');
assert.deepEqual(model.pageSetupToSettingsPatch({ ...psBase, paper: 'iso-b5', marginLeftCm: 2, marginRightCm: 4, marginTopCm: 1, marginBottomCm: 2 }), { paper: 'b5', marginX: 3, marginY: 1.5 });
assert.equal(model.normalizePaperId('iso-b5'), 'b5');
assert.equal(model.normalizePaperId('us-letter'), 'letter');
assert.equal(model.normalizePaperId('b5'), 'b5');
// 页面几何：详细边距解析平均 + 忽略页眉行
const geoPs = geoMod.parsePageLayout(psThenLayout);
assert.ok(Math.abs(geoPs.marginXCm - 3) < 1e-9 && Math.abs(geoPs.marginYCm - 2.25) < 1e-9, `画布几何应按四边平均值校准：${geoPs.marginXCm}/${geoPs.marginYCm}`);

// 25.3 样式定义 marker
const stylesMod = loadTS('../src/editor/styles.ts');
const customStyle = { ...stylesMod.BUILTIN_STYLES[0], id: 'custom-demo', label: '我的重点', builtin: false, bold: true, color: '#c0392b', kind: 'character' };
const preStyles = model.applyStyleDefsToPreamble(basePre, stylesMod.serializeCustomStyles([customStyle]));
assert.ok(preStyles.some((l) => l.startsWith('#let typdoc-styles = ')), '自定义样式应写入 #let typdoc-styles');
const parsedCustom = stylesMod.parseCustomStyles(preStyles);
assert.equal(parsedCustom.length, 1);
assert.equal(parsedCustom[0].label, '我的重点');
assert.equal(parsedCustom[0].color, '#c0392b');
assert.equal(model.applyStyleDefsToPreamble(preStyles, []).some((l) => l.startsWith('#let typdoc-styles')), false, '无自定义样式时移除标记');
assert.equal(stylesMod.BUILTIN_STYLES.filter((s) => s.group === 'main').length, 6, '主行样式应为 6 个');
const menuGroups = new Set(stylesMod.BUILTIN_STYLES.map((s) => s.label));
for (const label of ['不明显强调', '强调', '明显强调', '要点', '引用', '明显引用', '不明显参考', '明显参考', '书籍标题', '列表段落']) {
  assert.ok(menuGroups.has(label), `样式库展开菜单缺少：${label}`);
}

// 25.4 文本框往返
const tbH = model.serializeTextBox({ type: 'textBox', attrs: { text: '横排 文本', vertical: false } });
assert.equal(tbH, '#block(width: 100%, inset: 8pt, stroke: 0.5pt + luma(150), radius: 2pt)[横排 文本]');
const tbV = model.serializeTextBox({ type: 'textBox', attrs: { text: '竖排', vertical: true } });
assert.ok(tbV.includes('height: 5em') && tbV.includes('#rotate(90deg, reflow: true)[竖排]'), '竖排文本框应设置高度并旋转内容');
const tbDoc = { type: 'doc', content: [{ type: 'textBox', attrs: { text: '竖排', vertical: true } }, { type: 'paragraph', content: [{ type: 'text', text: '正文' }] }] };
const tbSrc = model.serializeModelToTypst(basePre, tbDoc);
const tbParsed = model.parseTypstToModel(tbSrc);
const tbNode = tbParsed.doc.content.find((n) => n.type === 'textBox');
assert.ok(tbNode && tbNode.attrs.text === '竖排' && tbNode.attrs.vertical === true, '文本框应可反解析往返');
assert.ok(tbSrc.includes('#block(width: 100%, height: 5em'), '文本框源码应写入正文');

// 25.5 目录样式往返
const tocDoc = { type: 'doc', content: [{ type: 'tocBlock', attrs: { title: '目录', depth: 3, indent: 'auto' } }] };
const tocSrc = model.serializeModelToTypst(basePre, tocDoc);
assert.ok(tocSrc.includes('#outline(title: [目录], depth: 3, indent: auto)'), `目录样式序列化错误：${tocSrc}`);
const tocParsed = model.parseTypstToModel(tocSrc).doc.content.find((n) => n.type === 'tocBlock');
assert.equal(tocParsed.attrs.title, '目录');
assert.equal(tocParsed.attrs.depth, 3);
assert.equal(tocParsed.attrs.indent, 'auto');
const tocDoc2 = { type: 'doc', content: [{ type: 'tocBlock', attrs: { hideTitle: true, depth: 2, indent: '1em' } }] };
const tocSrc2 = model.serializeModelToTypst(basePre, tocDoc2);
assert.ok(tocSrc2.includes('#outline(title: none, depth: 2, indent: 1em)'), '自动目录2 序列化错误');
assert.equal(model.parseTypstToModel(tocSrc2).doc.content.find((n) => n.type === 'tocBlock').attrs.hideTitle, true);
assert.ok(model.serializeModelToTypst(basePre, { type: 'doc', content: [{ type: 'tocBlock' }] }).includes('#outline()'), '无属性目录保持 #outline()');

// 25.6 图表题注引用（fig-N 标签）与引用前缀
const figDoc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '章' }] },
    { type: 'image', attrs: { relPath: 'assets/a.png', caption: '示意图' } },
    { type: 'paragraph', content: [{ type: 'text', text: '见' }, { type: 'typstRef', attrs: { target: 'fig-1', label: '图 1' } }] },
  ],
};
const figSrc = model.serializeModelToTypst(basePre, figDoc);
assert.ok(figSrc.includes('#figure(image("assets/a.png"), caption: [示意图]) <fig-1>'), `图表引用应给题注图追加 <fig-1> 标签：${figSrc}`);
assert.ok(figSrc.includes('\n= 章\n'), '仅图表引用时标题不应追加 h-N 标签');
const figParsed = model.parseTypstToModel(figSrc.replace('#figure(image("assets/a.png")', '#figure(image("assets/a.png")'));
const figImg = figParsed.doc.content.find((n) => n.type === 'image');
assert.ok(figImg && figImg.attrs.caption === '示意图' && figImg.attrs.refId === 'fig-1', '带标签题注图应反解析 caption + refId');
const preRefDoc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'typstRef', attrs: { target: 'h-1', label: '章', prefix: '见下' } }] }] };
const preRefSrc = model.serializeModelToTypst(basePre, preRefDoc);
assert.ok(preRefSrc.includes('见下@h-1'), '引用前缀应序列化在 @target 之前');

// 25.7 静态约束：v0.1.6 接入点
for (const token of ['onApplyStyle', 'onOpenPageSetup', 'applyHeaderFooterPreset', 'insertTextBox', 'insertTocStyle', 'PageSetupDialog', 'HeaderFooterDialog', 'CreateStyleDialog', 'TocDialog', 'onEditTextBox']) {
  assert.ok(editorSrc3.includes(token), `EditorPage 缺少 v0.1.6 接入：${token}`);
}
for (const token of ['样式库展开菜单', '创建样式(S)', '清除格式(C)', '应用样式(A)', '页眉和页脚', '文本框', '自动目录 1', '自动目录 2', '自定义目录', '删除目录', '页面设置…', '奥斯汀', '花丝', '怀旧']) {
  assert.ok(ribbonSrc3.includes(token), `Ribbon 缺少 v0.1.6 内容：${token}`);
}
const wfDialogsSrc = readFileSync(fileURLToPath(new URL('../src/components/WordFeatureDialogs.tsx', import.meta.url)), 'utf8');
for (const token of ['页边距', '纸张', '布局', '文档网格', '装订线', '设为默认值', '流式排版', '不假装强制生效', '仅保存偏好']) {
  assert.ok(wfDialogsSrc.includes(token), `页面设置/对话框缺少：${token}`);
}
const wfCss = readFileSync(fileURLToPath(new URL('../src/styles/word-ui.css', import.meta.url)), 'utf8');
assert.ok(wfCss.includes('.page-setup-dialog') && wfCss.includes('.w-ribbon-menu') && wfCss.includes('.typst-textbox'), 'v0.1.6 组件样式缺失');
const crossDialogSrc = readFileSync(fileURLToPath(new URL('../src/components/InsertDialogs.tsx', import.meta.url)), 'utf8');
for (const token of ['引用类型', '引用内容', '插入为超链接', '见上方/见下方', '编号分隔符', '引用哪一个编号项']) {
  assert.ok(crossDialogSrc.includes(token), `交叉引用对话框缺少：${token}`);
}

// 26. v0.1.6 阶段 B 收尾与稳定性
// 26.1 单次编译复用 + 光标页映射
assert.equal(editorSrc3.includes('bridge\n        .compilePreview(currentSource()'), false, 'EditorPage 不再双编译（compilePreview 调用已移除）');
assert.ok(editorSrc3.includes('单次编译') && editorSrc3.includes('compilePages(source, doc.assetsDir)'), 'EditorPage 应单次调用 compilePages');
assert.ok(editorSrc3.includes('caretPageFromOffset') && editorSrc3.includes('光标约在第'), 'EditorPage 应显示光标所在页估算');
assert.equal(geoMod.caretPageFromOffset(0, 1000, 3), 1);
assert.equal(geoMod.caretPageFromOffset(999, 1000, 3), 1);
assert.equal(geoMod.caretPageFromOffset(1000, 1000, 3), 2);
assert.equal(geoMod.caretPageFromOffset(5000, 1000, 3), 3, '超出总页数应夹到最后一页');
assert.equal(geoMod.caretPageFromOffset(-5, 1000, 3), 1);
assert.equal(geoMod.caretPageFromOffset(100, 0, 3), 1, '非法页高应安全回退第 1 页');
// 26.2 低风险技术债：纸张归一化 / 单实例早到兜底 / state.json 冲突提示
const libRsV16 = readFileSync(fileURLToPath(new URL('../src-tauri/src/lib.rs', import.meta.url)), 'utf8');
assert.ok(libRsV16.includes('take_pending_open') && libRsV16.includes('pending_open'), 'Rust 需提供单实例早到兜底命令');
assert.ok(libRsV16.includes('app.state::<AppState>().pending_open') || libRsV16.includes('state.pending_open.lock()'), '单实例回调应写入 pending_open');
const filesRsV16 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/files.rs', import.meta.url)), 'utf8');
assert.ok(filesRsV16.includes('typz_main_newer_than_state') && filesRsV16.includes('mainTypNewer'), 'Rust 打开 .typz 时应检测 main.typ 与 state.json 冲突');
const settingsRsV16 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/settings.rs', import.meta.url)), 'utf8');
assert.ok(settingsRsV16.includes('normalize_settings_paper'), 'Rust 读取设置时应归一化纸张名');
const appSrcV16 = readFileSync(fileURLToPath(new URL('../src/App.tsx', import.meta.url)), 'utf8');
assert.ok(appSrcV16.includes('takePendingOpen') && appSrcV16.includes('iso-b5'), '前端应轮询早到打开请求并归一化旧纸张名');
assert.ok(editorSrc3.includes('mainTypNewer'), 'EditorPage 应对 main.typ 冲突给出提示');
const typesSrcV16 = readFileSync(fileURLToPath(new URL('../src/services/types.ts', import.meta.url)), 'utf8');
assert.ok(typesSrcV16.includes('takePendingOpen'), 'TypDocBridge 需声明 takePendingOpen');
const tauriSrcV16 = readFileSync(fileURLToPath(new URL('../src/services/tauriAdapter.ts', import.meta.url)), 'utf8');
assert.ok(tauriSrcV16.includes("invoke<string | null>('take_pending_open')"), 'tauriAdapter 需绑定 take_pending_open');
const mockSrcV16 = readFileSync(fileURLToPath(new URL('../src/services/mockAdapter.ts', import.meta.url)), 'utf8');
assert.ok(mockSrcV16.includes('takePendingOpen'), 'mockAdapter 需实现 takePendingOpen');


// ===== 27. v0.1.7 P0-1：彻底删除底图叠影（编辑态永远单层 HTML；分页预览为互斥只读视图） =====
const ribbonSrcV17 = readFileSync(fileURLToPath(new URL('../src/components/Ribbon.tsx', import.meta.url)), 'utf8');
const pageLayerSrcV17 = readFileSync(fileURLToPath(new URL('../src/components/PageRenderLayer.tsx', import.meta.url)), 'utf8');
const pageGeoSrcV17 = readFileSync(fileURLToPath(new URL('../src/editor/pageGeometry.ts', import.meta.url)), 'utf8');
const editorSrcV17 = readFileSync(fileURLToPath(new URL('../src/pages/EditorPage.tsx', import.meta.url)), 'utf8');
const globalCssV17 = readFileSync(fileURLToPath(new URL('../src/styles/global.css', import.meta.url)), 'utf8');
const wordCssV17 = readFileSync(fileURLToPath(new URL('../src/styles/word-ui.css', import.meta.url)), 'utf8');

assert.ok(!ribbonSrcV17.includes('底图叠影') && !ribbonSrcV17.includes('底图透明度') && !ribbonSrcV17.includes('renderOpacity'), 'Ribbon 不得再含底图叠影与透明度控件');
assert.ok(!ribbonSrcV17.includes('分页视图') && !ribbonSrcV17.includes('关闭底图'), 'Ribbon 旧三项文案应已替换为 分页预览 / 关闭');
assert.ok(ribbonSrcV17.includes('label="分页预览"') && ribbonSrcV17.includes('label="关闭"'), '视图页签只保留 分页预览 / 关闭 两项');
assert.ok(!ribbonSrcV17.includes('type="range"'), 'Ribbon 不得再含透明度滑块');
assert.ok(!pageLayerSrcV17.includes('underlay') && !pageLayerSrcV17.toLowerCase().includes('opacity'), 'PageRenderLayer 不得再含叠影模式或透明度');
assert.ok(!pageGeoSrcV17.includes('clampRenderOpacity') && !pageGeoSrcV17.includes("'underlay'"), 'pageGeometry 不得再含 underlay / clampRenderOpacity');
assert.ok(!editorSrcV17.includes('stage-underlay') && !editorSrcV17.includes('renderOpacity') && !editorSrcV17.includes('底图叠影'), 'EditorPage 不得再含底图叠影相关 state / 类名 / 文案');
assert.ok(!editorSrcV17.includes('叠影'), 'EditorPage 不得再出现叠影文案');
assert.ok(editorSrcV17.includes("useState<RenderStageMode>('off')"), '编辑态默认关闭真实排版层（单层 HTML）');
assert.equal((editorSrcV17.match(/<PageRenderLayer/g) ?? []).length, 1, 'PageRenderLayer 只应保留一个入口');
assert.ok(editorSrcV17.includes('pagesMode && renderPages.length > 0 && (\n                <PageRenderLayer pages={renderPages} />'), '分页预览层仅在 pages 互斥视图渲染，编辑态不渲染');
assert.ok(editorSrcV17.includes('真实排版校准 · {renderPages.length} 页 · {renderElapsedMs}ms'), '顶部细条文案应为 真实排版校准 · N 页 · Xms');
assert.ok(editorSrcV17.includes('返回编辑'), '分页预览必须有明确的返回编辑入口');
assert.ok(editorSrcV17.includes('setEditable(mode !== \'view\' && renderMode !== \'pages\')'), '分页预览期间编辑层不可编辑');
assert.ok(editorSrcV17.includes('className={`paper${pagesMode && renderPages.length > 0 ? \' is-hidden\' : \'\'}`}'), '分页预览与编辑层互斥（编辑纸隐藏）');
assert.ok(!globalCssV17.includes('stage-underlay'), '底图叠影 CSS 类应已删除');
assert.ok(!wordCssV17.includes('w-opacity-slider'), '透明度滑块 CSS 应已删除');
assert.ok(globalCssV17.includes('.page-render-layer') && globalCssV17.includes('.page-render-frame') && globalCssV17.includes('.paper.is-hidden'), '分页预览样式保留');
// 必须保留的 v0.1.6 成果
assert.ok(editorSrcV17.includes('compilePages(source, doc.assetsDir)'), '单次 compilePages 复用必须保留');
assert.ok(editorSrcV17.includes('pageSvgs={renderPages.map((p) => p.svg)}'), '导航页面缩略图真实 SVG 必须保留');
assert.ok(editorSrcV17.includes('<SidePanel'), '右侧编译结果面板必须保留');
assert.ok(editorSrcV17.includes('caretPageFromOffset') && editorSrcV17.includes('第 {caretPage}/{pageCount} 页'), '光标页估算与状态栏页码必须保留');
assert.ok(editorSrcV17.includes('保留上次成功') || editorSrcV17.includes('失败时保留上次成功'), '编译失败保留上次成功渲染的逻辑必须保留');
// 不允许任何形式的真实渲染叠加层
assert.ok(!/opacity\s*[:=]\s*(0?\.\d+|0)\b/.test(editorSrcV17), 'EditorPage 不得出现低透明度覆盖层');
assert.ok(!editorSrcV17.includes('<PageRenderLayer') || editorSrcV17.indexOf('pagesMode && renderPages.length > 0 && (\n                <PageRenderLayer') > 0, 'PageRenderLayer 仅在分页预览分支');

// ===== 28. v0.1.7 P0-2：重复标题 / 重复正文（单一真源，标题节点恒为 1） =====
const topHeadings = (d) => (d.content ?? []).filter((n) => n.type === 'heading');
const headingText = (h) => (h.content ?? []).map((c) => c.text ?? '').join('');
const headingLines = (src) => src.split('\n').filter((l) => /^=\s+/.test(l));
const blankSettings = { ...defaultsMod.DEFAULT_SETTINGS };
const blankSource = defaultsMod.buildDefaultTypstSource('未命名 7', blankSettings);
const blankParsed = model.parseTypstToModel(blankSource);
assert.equal(topHeadings(blankParsed.doc).length, 1, '新建空白文档顶层标题节点数量恒为 1');
assert.equal(headingText(topHeadings(blankParsed.doc)[0]), '未命名 7', '新建空白文档标题文字应为 未命名 7');

// 新建 → 输入内容 → 保存（序列化 + model 快照）→ 重开
const typedDoc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '未命名 7' }] },
    { type: 'paragraph', content: [{ type: 'text', text: '第一段正文。' }] },
    { type: 'paragraph', content: [{ type: 'text', text: '第二段正文。' }] },
    { type: 'paragraph', content: [{ type: 'text', text: '第三段正文。' }] },
  ],
};
const typedSource = model.serializeModelToTypst(blankParsed.preamble, typedDoc);
assert.equal(headingLines(typedSource).length, 1, '序列化 main.typ 的标题行数量恒为 1');
const savedSidecar = { version: 1, comments: [], suggestions: [], editorState: { mode: 'edit' }, model: typedDoc };
const reopenedV17 = model.restoreModelFromSidecar(typedSource, savedSidecar);
assert.equal(reopenedV17.fromState, true, '有 model 快照时以 model 为准');
assert.equal(topHeadings(reopenedV17.doc).length, 1, '保存 → 重开后顶层标题节点数量恒为 1');
assert.equal(typedSource.split('第一段正文。').length - 1, 1, '保存 → 重开正文段落不得重复');
assert.equal((model.serializeModelToTypst(reopenedV17.preamble, reopenedV17.doc).match(/^= 未命名 7$/gm) ?? []).length, 1, '重开再保存标题行仍为 1');

// 草稿恢复：主路径（state.json model）与兜底路径（仅 main.typ 解析）
const draftSidecar = { version: 1, comments: [], suggestions: [], editorState: { mode: 'edit' }, model: typedDoc };
const draftRestored = model.restoreModelFromSidecar(typedSource, draftSidecar);
assert.equal(topHeadings(draftRestored.doc).length, 1, '草稿恢复（model 快照）顶层标题节点数量恒为 1');
assert.equal(draftRestored.doc.content.filter((n) => n.type === 'paragraph').length, 3, '草稿恢复后段落数量应为 3（不得追加副本）');
const draftFallback = model.restoreModelFromSidecar(typedSource, null);
assert.equal(draftFallback.fromState, false, '无 model 时走 main.typ 兜底解析');
assert.equal(topHeadings(draftFallback.doc).length, 1, '草稿恢复（main.typ 兜底）顶层标题节点数量恒为 1');
assert.equal(draftFallback.doc.content.filter((n) => n.type === 'paragraph').length, 3, '草稿兜底恢复段落数量应为 3');

// v0.1.5 及更早的 .typz（无 model 快照，仅 main.typ）
const legacySource = [
  '#import "@preview/pointless-size:0.1.3": zh, zihao',
  '#set document(title: "旧文档")',
  '#set page(paper: "a4", margin: (x: 2.5cm, y: 2.5cm))',
  '',
  '= 旧文档',
  '',
  '旧版正文。',
  '',
].join('\n');
const legacyRestored = model.restoreModelFromSidecar(legacySource, { version: 1 });
assert.equal(legacyRestored.fromState, false);
assert.equal(topHeadings(legacyRestored.doc).length, 1, '旧 .typz 顶层标题节点数量恒为 1');
assert.equal((model.serializeModelToTypst(legacyRestored.preamble, legacyRestored.doc).match(/^= 旧文档$/gm) ?? []).length, 1, '旧 .typz 重存标题行恒为 1');

// 单一真源优先级：main.typ 与 model 同时含标题时，正文/标题只以 model 为准且只渲染一份
const conflictModel = { type: 'doc', content: [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '模型标题' }] }] };
const conflictRestored = model.restoreModelFromSidecar(legacySource, { model: conflictModel });
assert.equal(topHeadings(conflictRestored.doc).length, 1, 'model 与 main.typ 同时有标题时只渲染 model 一份');
assert.equal(headingText(topHeadings(conflictRestored.doc)[0]), '模型标题', '有 model 快照时正文标题以 model 为准（main.typ 只提供 preamble）');
assert.equal(model.serializeModelToTypst(conflictRestored.preamble, conflictRestored.doc).includes('= 旧文档'), false, 'main.typ 的正文标题不得再被渲染一次');

// ===== 29. v0.1.7 P0-3：清除测试内容残留（新建空白文档严格只有标题 + 正文占位） =====
const blankSerialized = model.serializeModelToTypst(blankParsed.preamble, blankParsed.doc);
for (const kw of ['Z1', 'Z2', 'W1', 'W2', '验收', '测试表格']) {
  assert.ok(!blankSerialized.includes(kw), `新建文档序列化不得包含残留关键词：${kw}`);
  assert.ok(!blankSource.includes(kw), `默认模板不得包含残留关键词：${kw}`);
}
assert.deepEqual(blankParsed.doc.content.map((n) => n.type), ['heading', 'paragraph'], '新建空白文档顶层只允许标题与正文占位两个节点');
assert.equal(blankParsed.doc.content.some((n) => n.type === 'table'), false, '新建空白文档不得含表格节点');
assert.equal((blankSource.match(/在这里开始输入正文。/g) ?? []).length, 1, '新建文档只有一处正文占位');
assert.ok(blankSource.includes('= 未命名 7') && blankSource.includes('在这里开始输入正文。'), '新建文档只含标题与正文占位');
const defaultsSrcV17 = readFileSync(fileURLToPath(new URL('../src/services/defaults.ts', import.meta.url)), 'utf8');
const settingsRsV17 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/settings.rs', import.meta.url)), 'utf8');
const draftsRsV17 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/drafts.rs', import.meta.url)), 'utf8');
// v0.1.8：只扫描 Rust `default_typst_source` 函数体（不再用 `#[cfg(test)]` 之前整段收窄，避免掩盖或误伤测试代码）
const fnStart = settingsRsV17.indexOf('pub(crate) fn default_typst_source');
const fnEnd = settingsRsV17.indexOf('\npub(crate) fn record_recent', fnStart);
const settingsTemplateV17 = fnStart >= 0 && fnEnd > fnStart ? settingsRsV17.slice(fnStart, fnEnd) : '';
assert.ok(settingsTemplateV17.length > 200 && settingsTemplateV17.includes('在这里开始输入正文。'), 'Rust 默认模板函数体应可精确提取');
for (const kw of ['Z1', 'Z2', 'W1', 'W2', '验收', '测试表格']) {
  assert.ok(!defaultsSrcV17.includes(kw), `前端默认模板源码不得包含测试残留：${kw}`);
  assert.ok(!settingsTemplateV17.includes(kw), `Rust 默认模板源码不得包含测试残留：${kw}`);
}
assert.ok(draftsRsV17.includes('draft_ignore_marker') && draftsRsV17.includes('dismiss_all_drafts') && draftsRsV17.includes('is_draft_ignored'), '草稿稍后处理忽略标记逻辑（v0.1.4）必须保留');
assert.ok(draftsRsV17.includes("join(\"dismissed\")") || draftsRsV17.includes("join(\"dismissed\")"), '忽略标记文件名保持 dismissed');
assert.ok(draftsRsV17.includes('out.sort_by(|a, b| b.modified_at.cmp(&a.modified_at))'), '草稿列表按最近修改时间排序（只优先提示最近草稿）');

// ===== 30. v0.1.8 P0-1：往返保真幂等性矩阵（model → serialize → parse → serialize） =====
const matrixPreamble = model.preambleFromSettings(defaultsMod.DEFAULT_SETTINGS, '示例文档', installedFonts);
const FIXTURE_DIR = fileURLToPath(new URL('../tests/fixtures', import.meta.url));
const matrixSamples = createIdempotencySamples();
const normNl = (text) => text.replace(/\r\n/g, '\n');
const countOf = (text, needle) => text.split(needle).length - 1;
assert.ok(matrixSamples.length >= 13, `幂等矩阵样本数应 >= 13，实际 ${matrixSamples.length}`);
let fixtureCheckedV18 = 0;
for (const { name, doc: sampleDoc } of matrixSamples) {
  const s1 = model.serializeModelToTypst(matrixPreamble, sampleDoc);
  const p1 = model.parseTypstToModel(s1);
  const s2 = model.serializeModelToTypst(p1.preamble, p1.doc);
  assert.equal(normNl(s2), normNl(s1), `幂等性失败[${name}]：第二次序列化输出与第一次不一致`);
  const p2 = model.parseTypstToModel(s2);
  assert.deepEqual(
    (p1.doc.content ?? []).map((n) => n.type),
    (p2.doc.content ?? []).map((n) => n.type),
    `二次往返后顶层节点数量/顺序变化[${name}]`,
  );
  assert.deepEqual(p1.doc, p2.doc, `二次往返后模型（含 marks）不一致[${name}]`);
  // .typz 保存 → 重开（state.json.model）→ 再保存：main.typ 与 model 快照均不漂移
  const restored = model.restoreModelFromSidecar(s1, {
    version: 1,
    comments: [],
    suggestions: [],
    editorState: { mode: 'edit' },
    model: sampleDoc,
  });
  assert.equal(restored.fromState, true, `[${name}] 有 model 快照时应以 model 为准`);
  assert.deepEqual(restored.doc, sampleDoc, `save→reopen 后 model 快照漂移[${name}]`);
  const s3 = model.serializeModelToTypst(restored.preamble, restored.doc);
  assert.equal(normNl(s3), normNl(s1), `save→reopen→save 后 main.typ 漂移[${name}]`);
  // 无 model 快照（外部 .typ / 旧 .typz）：兜底解析再保存仍稳定
  const fallback1 = model.restoreModelFromSidecar(s1, null);
  const s4 = model.serializeModelToTypst(fallback1.preamble, fallback1.doc);
  assert.equal(normNl(s4), normNl(s1), `无 model 兜底重开再保存漂移[${name}]`);
  // preamble 不重复注入
  assert.equal(countOf(s3, '#import "@preview/pointless-size:0.1.3"'), 1, `[${name}] #import 重复注入`);
  assert.equal(countOf(s3, '#set document('), 1, `[${name}] #set document 重复注入`);
  assert.equal(countOf(s3, '#set page(') - countOf(s3, '#set page(header:'), 1, `[${name}] #set page 重复注入`);
  assert.equal(countOf(s3, '#set par('), 1, `[${name}] #set par 重复注入`);
  // tests/fixtures 夹具与期望输出一致性
  const fixturePath = join(FIXTURE_DIR, `${name}.typ`);
  const expectedPath = join(FIXTURE_DIR, `${name}.expected.typ`);
  assert.ok(existsSync(fixturePath) && existsSync(expectedPath), `缺少夹具文件：${name}.typ / .expected.typ`);
  const fixtureText = readFileSync(fixturePath, 'utf8');
  const expectedText = readFileSync(expectedPath, 'utf8');
  assert.equal(normNl(fixtureText), normNl(s1), `夹具 .typ 与当前序列化输出不一致：${name}`);
  assert.equal(normNl(expectedText), normNl(s1), `夹具 .expected.typ 与期望输出不一致：${name}`);
  const fixtureParsed = model.parseTypstToModel(fixtureText);
  assert.equal(
    normNl(model.serializeModelToTypst(fixtureParsed.preamble, fixtureParsed.doc)),
    normNl(expectedText),
    `夹具自身往返不幂等：${name}`,
  );
  fixtureCheckedV18 += 1;
}
assert.equal(fixtureCheckedV18, matrixSamples.length, '所有矩阵样本都应校验对应夹具');

// 30.1 嵌套列表 3 层往返后结构不折叠
const nestedSample = matrixSamples.find((s) => s.name === '05-nested-lists');
const nestedSerialized = model.serializeModelToTypst(matrixPreamble, nestedSample.doc);
assert.ok(
  nestedSerialized.includes('- 第一层甲') &&
    nestedSerialized.includes('  - 第二层乙') &&
    nestedSerialized.includes('    + 第三层丙'),
  '嵌套列表应按 2 空格缩进保留 3 个层级',
);
const nestedParsedDoc = model.parseTypstToModel(nestedSerialized).doc;
const nestedTopList = nestedParsedDoc.content[0];
const nestedLevel2 = nestedTopList.content[0].content.find((n) => n.type === 'bulletList');
const nestedLevel3 = nestedLevel2?.content[0]?.content?.find((n) => n.type === 'orderedList');
assert.ok(nestedLevel2 && nestedLevel3, '往返后 2/3 层嵌套列表结构应保留');
assert.equal(nestedLevel2.content.length, 2, '第二层应有两个列表项（乙、己）');

// 30.2 硬换行往返稳定（序列化为行尾反斜杠，不再丢反斜杠 / 变成普通空格）
const specialSample = matrixSamples.find((s) => s.name === '10-special-chars');
const specialSerialized = model.serializeModelToTypst(matrixPreamble, specialSample.doc);
assert.ok(specialSerialized.includes('第一行\\\n第二行'), '硬换行应序列化为行尾反斜杠 + 换行');
assert.ok(
  model.parseTypstToModel(specialSerialized).doc.content.some(
    (p) => (p.content ?? []).some((c) => c.type === 'hardBreak'),
  ),
  '硬换行应可反解析回 hardBreak 节点',
);
assert.ok(specialSerialized.includes('\\# \\$ \\[ \\] \\= \\@ \\< \\> \\\\'), '特殊字符应逐字符转义且往返不丢');

// 30.3 textStyle 多属性（字体+字号+颜色）规范化往返：不产生嵌套拆分漂移
const marksSample = matrixSamples.find((s) => s.name === '11-marks');
const marksSerialized = model.serializeModelToTypst(matrixPreamble, marksSample.doc);
assert.ok(
  marksSerialized.includes('#text(font: "SimSun")[#text(size: 14pt)[#text(fill: rgb("#c0392b"))[彩色大字]]]'),
  'textStyle 多属性应按 font→size→color 规范嵌套输出',
);
assert.ok(!marksSerialized.includes('zh:'), 'textStyle.fontSize 不得输出非法 zh: 写法');

// ===== 31. v0.1.8 P0-3：测量驱动布局（度量提取 / CSS 变量注入 / 回退 / 无渲染层） =====
const metricsPreamble = ['#set page(paper: "a4", margin: (top: 2.5cm, bottom: 2.5cm, left: 2.5cm, right: 2.5cm))'];
const metricsInput = {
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
const metricsV18 = geoMod.extractLayoutMetrics(metricsInput, metricsPreamble, 1);
assert.ok(metricsV18, '应能从基线度量提取布局指标');
assert.equal(metricsV18.lineHeightPt, 14.05, '正文行距应为相邻基线差中位数 14.05pt');
assert.equal(metricsV18.paraAfterPt, 5.73, '段后距应为 19.78-14.05=5.73pt');
assert.equal(metricsV18.paraBeforePt, 0, 'Typst 段落间距为单值 spacing，段前记为 0');
assert.equal(metricsV18.capacity, 49, 'A4 可用高度 700.15pt / 14.05pt 应可容纳 49 行');
assert.equal(metricsV18.bodySizePt, 10.5, '正文字号应取出现次数最多的 10.5pt');
assert.deepEqual(metricsV18.fontSizesPt, [10.5, 14.7], '应提取到正文与标题两种字号');
assert.ok(metricsV18.sizeLineHeights.some((s) => s.sizePt === 14.7 && s.lineHeightPt > 14.05), '标题字号行高应按字号比例推导');
assert.equal(metricsV18.baselinesPt.length, 6, '基线序列应完整');
assert.deepEqual(metricsV18.lineGapsPt, [15.1, 14.05, 14.05, 19.78, 14.05], '相邻基线差序列应与输入一致');
assert.ok(Math.abs(metricsV18.marginTopPt - 70.87) < 0.01 && Math.abs(metricsV18.marginRightPt - 70.87) < 0.01, '四边页边距应换算为 pt');
const metricsVars = geoMod.buildLayoutCssVars(metricsV18);
for (const key of ['--td-line-height', '--td-para-before', '--td-para-after', '--td-page-width', '--td-page-height', '--td-margin-top', '--td-margin-right', '--td-margin-bottom', '--td-margin-left', '--td-page-capacity', '--td-baseline-grid']) {
  assert.ok(typeof metricsVars[key] === 'string' && metricsVars[key].length > 0, `缺少布局 CSS 变量：${key}`);
}
assert.equal(metricsVars['--td-line-height'], '18.73px', '14.05pt 应按 96/72 换算为 18.73px');
assert.equal(metricsVars['--td-page-width'], '793.71px', '595.28pt 应换算为 793.71px');
assert.equal(metricsVars['--td-page-capacity'], '49', '页容量变量应为 49');
assert.deepEqual(geoMod.buildLayoutCssVars(null), {}, '无度量时返回空对象，CSS 回退旧常量');
assert.equal(geoMod.extractLayoutMetrics(null, metricsPreamble), null, '无度量返回 null');
assert.equal(geoMod.extractLayoutMetrics({ widthPt: 595.28, heightPt: 841.89, baselines: [{ baselinePt: 96.08, sizePt: 10.5 }] }, metricsPreamble), null, '单行无相邻基线时返回 null 回退');
// 四边独立页边距解析
const fourSide = geoMod.parsePageMarginsPt(['#set page(paper: "a4", margin: (top: 2cm, bottom: 3cm, left: 1.5cm, right: 2.5cm))']);
assert.ok(Math.abs(fourSide.topPt - 56.69) < 0.02 && Math.abs(fourSide.bottomPt - 85.04) < 0.02, '四边页边距 top/bottom 解析');
assert.ok(Math.abs(fourSide.leftPt - 42.52) < 0.02 && Math.abs(fourSide.rightPt - 70.87) < 0.02, '四边页边距 left/right 解析');
// 静态约束：EditorPage 注入变量、CSS 消费变量并带旧常量回退、无任何渲染层/CSS 魔法
const editorSrcV18 = readFileSync(fileURLToPath(new URL('../src/pages/EditorPage.tsx', import.meta.url)), 'utf8');
const globalCssV18 = readFileSync(fileURLToPath(new URL('../src/styles/global.css', import.meta.url)), 'utf8');
const geoV18 = readFileSync(fileURLToPath(new URL('../src/editor/pageGeometry.ts', import.meta.url)), 'utf8');
const engineV18 = readFileSync(fileURLToPath(new URL('../src-tauri/src/commands/typst_engine.rs', import.meta.url)), 'utf8');
assert.ok(editorSrcV18.includes('extractLayoutMetrics(res.metrics') && editorSrcV18.includes('buildLayoutCssVars(layoutMetrics)'), 'EditorPage 必须从 compile_pages 度量计算 CSS 变量');
assert.ok(editorSrcV18.includes('...(layoutCssVars as Record<string, string>)'), 'CSS 变量应写入编辑态根节点 .paper');
assert.ok(editorSrcV18.includes('setLayoutMetrics(null)'), '编译失败/度量缺失应回退旧常量');
assert.ok(globalCssV18.includes('line-height: var(--td-line-height, 1.75)'), '正文行高应消费 --td-line-height 且回退 1.75');
assert.ok(globalCssV18.includes('margin: var(--td-para-before, 0) 0 var(--td-para-after, 0.5em)'), '段落间距应消费变量且回退 0.5em');
assert.ok(!/\.paper[^}]*background-image/s.test(globalCssV18) || !globalCssV18.includes('td-baseline-grid'), '不得用基线网格图/渲染层替代数值校准');
const geoV18Code = geoV18.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!geoV18Code.includes('canvas') && !geoV18Code.includes('createElement') && !geoV18Code.includes('<svg'), '布局度量不得引入 canvas/SVG 渲染层');
assert.ok(engineV18.includes('pub struct BaselineMetric') && engineV18.includes('pub struct PageMetrics') && engineV18.includes('fn extract_page_metrics'), 'Rust 侧应输出每页基线/字号度量');
assert.ok(engineV18.includes('document.pages.first().map(|page| extract_page_metrics(&page.frame))'), '度量必须复用同一次编译的页面，不重编译');
assert.equal((engineV18.match(/let result = compile_document\(/g) ?? []).length >= 2, true, 'compile_pages 仍走既有 compile_document 链路');

// ===== 32. v0.1.8 P1：文档台账与命名约束 =====
const readDoc = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const wordRef = readDoc('../docs/word-reference.md');
for (const domain of ['字体/字号/颜色/高亮', '段落对齐/缩进/列表', '多级标题/样式库', '页面设置（边距/纸张/方向）', '批注/审阅/修订', '查找替换/导航', '打印/页眉页脚/脚注', '表格', '公式', '模板']) {
  assert.ok(wordRef.includes(domain), `word-reference 缺少能力域：${domain}`);
}
for (const src of ['MS-Word-Help', 'Word-JS-API', 'MS-Shortcuts', 'Normal.dotm', 'ISO 29500', 'python-docx']) {
  assert.ok(wordRef.includes(src), `word-reference 缺少参考来源：${src}`);
}
const verifyGuide = readDoc('../docs/verify-guide.md');
for (const token of ['npm run verify:all', 'tests/fixtures', 'measure-layout.mjs', 'extractLayoutMetrics', 'buildLayoutCssVars', '3.36']) {
  assert.ok(verifyGuide.includes(token), `verify-guide 缺少内容：${token}`);
}
const roadmapV18 = readDoc('../docs/roadmap.md');
for (const token of ['W1 止血', 'W2 地基', '.typstyle', '版本历史', '应用内更新', '数学理科强化', '演示互通', '插件机制', '安装器美化']) {
  assert.ok(roadmapV18.includes(token), `roadmap 缺少台账项：${token}`);
}
const techDebtV18 = readDoc('../docs/tech-debt.md');
for (const id of ['| 41 |', '| 42 |', '| 43 |', '| 44 |', '| 45 |', '| 36 |', '| 40 |']) {
  assert.ok(techDebtV18.includes(id), `tech-debt 缺少条目：${id}`);
}
const readmeV18 = readDoc('../README.md');
assert.ok(readmeV18.includes('当前版本：v0.1.10'), 'README 开头当前版本应为 v0.1.10');
assert.ok(readmeV18.includes('分页预览') && readmeV18.includes('3.36px'), 'README 已知限制需说明校准偏移与分页预览');
assert.ok(readmeV18.includes('C13') && readmeV18.includes('表格属性'), 'README 应含 v0.1.9 表格进阶验收清单');
const stylesSrcV18 = readDoc('../src/editor/styles.ts');
for (const [rel, text] of [['docs/roadmap.md', roadmapV18], ['docs/tech-debt.md', techDebtV18], ['docs/word-reference.md', wordRef], ['src/editor/styles.ts', stylesSrcV18]]) {
  assert.ok(!text.includes('.tystyle'), `禁止旧样式包命名 .tystyle：${rel}`);
  assert.ok(text.includes('.typstyle'), `应使用统一命名 .typstyle：${rel}`);
}

// ===== 33. v0.1.9 表格进阶：纯模型变换（合并/拆分/删格/拆表/分布）与字段往返 =====
const tablesMod = loadTS('../src/editor/tableModel.ts');
const mkCellP = (x) => ({ type: 'paragraph', content: [{ type: 'text', text: x }] });
const mkTH = (x, attrs) => ({ type: 'tableHeader', attrs: attrs ?? {}, content: [mkCellP(x)] });
const mkTC = (x, attrs) => ({ type: 'tableCell', attrs: attrs ?? {}, content: [mkCellP(x)] });
const mkTR = (...cells) => ({ type: 'tableRow', content: cells });
const mkTable = (rows, attrs) => ({ type: 'table', attrs: attrs ?? {}, content: rows });
const baseTable33 = mkTable([
  mkTR(mkTH('A'), mkTH('B'), mkTH('C')),
  mkTR(mkTC('1'), mkTC('2'), mkTC('3')),
  mkTR(mkTC('4'), mkTC('5'), mkTC('6')),
]);
// 33.1 合并相邻单元格（无对话框）：跨 2 行 2 列 → colspan+rowspan，文字拼成多段
const merged33 = tablesMod.mergeTableRegion(baseTable33, 0, 0, 1, 1);
assert.equal(merged33.ok, true, '合并应成功');
assert.equal(merged33.mergedText, 'A\nB\n1\n2', '合并文字按 Word 语义拼段');
const mergedGrid33 = tablesMod.tableGrid(merged33.node);
assert.equal(mergedGrid33.grid[0][0].colSpan, 2 && mergedGrid33.grid[0][0].rowSpan, 2, '合并格跨 2×2');
assert.equal(tablesMod.tableGrid(merged33.node).colCount, 3, '合并不改变列数');
// 33.2 拆分回原状：拆分合并格 2×2，段落按阅读顺序分散到新格
const splitBack33 = tablesMod.splitTableCell(merged33.node, 0, 0, 1, 1, 2, 2, false);
assert.equal(splitBack33.ok, true, '拆分合并格应成功');
const splitTexts33 = tablesMod
  .tableGrid(splitBack33.node)
  .grid.flat()
  .filter(Boolean)
  .map((x) => x.cell.content[0]?.content?.[0]?.text ?? '');
assert.deepEqual(splitTexts33, ['A', 'B', 'C', '1', '2', '3', '4', '5', '6'], '拆分回原状逐格还原');
// 33.3 拆分扩展：1×1 拆 3 列 → 网格扩列、其余行补空格
const split3Col33 = tablesMod.splitTableCell(baseTable33, 1, 1, 1, 1, 3, 1, false);
assert.equal(split3Col33.ok, true, '1×1 拆 3 列应成功');
assert.equal(tablesMod.tableGrid(split3Col33.node).colCount, 5, '拆分扩展后列数 5');
// 33.4 「拆分前合并」路径：先合并选区再拆
const splitMerged33 = tablesMod.splitTableCell(baseTable33, 0, 0, 0, 1, 1, 1, true);
assert.equal(splitMerged33.ok, true, '拆分前合并路径应成功');
assert.equal(tablesMod.tableGrid(splitMerged33.node).grid[0][0].colSpan, 2, '合并后跨 2 列的格拆 1×1 仍跨 2 列（Word 拆分计数语义）');
// 33.5 删除单元格（右移左移语义）：行尾补空格
const delLeft33 = tablesMod.deleteTableCells(baseTable33, 1, 1, 1, 1, 'left');
assert.equal(delLeft33.ok, true, '删除单元格（左侧单元格右移）应成功');
const delRow33 = tablesMod.deleteTableCells(baseTable33, 1, 1, 1, 1, 'row');
assert.equal(tablesMod.tableGrid(delRow33.node).rows.length, 2, '删除整行');
const delCol33 = tablesMod.deleteTableCells(baseTable33, 1, 1, 1, 1, 'column');
assert.equal(tablesMod.tableGrid(delCol33.node).colCount, 2, '删除整列');
// 33.6 拆分表格 / 分布行 / 分布列
const splitTable33 = tablesMod.splitTableAtRow(baseTable33, 2);
assert.equal(splitTable33.second != null, true, '拆分表格应产生两张表');
assert.equal(tablesMod.tableGrid(splitTable33.first).rows.length, 2, '前表 2 行');
assert.equal(tablesMod.tableGrid(splitTable33.second).rows.length, 1, '后表 1 行');
const distCols33 = tablesMod.distributeTableColumns(baseTable33, 900);
assert.equal(distCols33.ok, true, '分布列应成功');
assert.deepEqual(
  tablesMod.tableGrid(distCols33.node).grid[0].map((x) => x.cell.attrs?.colwidth?.[0]),
  [300, 300, 300],
  '分布列均分列宽',
);
const distRows33 = tablesMod.distributeTableRows(baseTable33, 90);
assert.equal(distRows33.ok, true, '分布行应成功');
assert.deepEqual(
  distRows33.node.content.map((r) => r.attrs?.rowHeightPt),
  [30, 30, 30],
  '分布行均分行高',
);
// 33.7 字段往返：完整形式序列化 → 反解析 → 模型逐值一致（含 colwidth/行高/垂直对齐/headerRepeat）
const richTable33 = mkTable(
  [
    mkTR(mkTH('列一'), mkTH('列二'), mkTH('列三')),
    mkTR(mkTC('甲', { colspan: 2, colwidth: [96, 120] }), mkTC('乙', { verticalAlign: 'middle' })),
    mkTR(mkTC('丁'), mkTC('戊'), mkTC('己', { rowspan: 2 })),
    mkTR(mkTC('辛'), mkTC('壬')),
  ],
  { tableWidth: { value: 60, unit: '%' }, tableAlign: 'center' },
);
richTable33.content[0].attrs = { headerRepeat: false };
const richS33 = model.serializeModelToTypst([], { type: 'doc', content: [richTable33] });
assert.ok(richS33.includes('table.header(') && richS33.includes('repeat: false'), '完整形式应含 table.header(repeat: false)');
assert.ok(richS33.includes('#align(center, table('), '表格对齐 → #align 包装');
const richParsed33 = model.parseTypstToModel(richS33);
const richRound33 = model.serializeModelToTypst([], richParsed33.doc);
assert.equal(richRound33, richS33, '完整形式往返幂等');
const parsedAttrs33 = tablesMod.collectTableFields(richParsed33.doc.content[0]);
assert.equal(parsedAttrs33.rows[0].headerRepeat, false, 'headerRepeat: false 反解析还原');
assert.equal(parsedAttrs33.rows[1].rowHeightPt, null, '未设行高不应误回填');
assert.deepEqual(parsedAttrs33.colWidths, [96, 120, null], '列宽按列还原');
assert.equal(parsedAttrs33.cells[1][1].verticalAlign, 'middle', '垂直对齐还原');
assert.equal(parsedAttrs33.tableAlign, 'center', '表格对齐还原');
assert.equal(parsedAttrs33.tableWidth?.value, 60, '表格宽度还原');
// 33.8 替代文字/跨页断行/文字环绕/文字方向不进 .typ（sidecar 偏好），模型保留
const sidecarTable33 = mkTable([
  mkTR(mkTH('A', { altTitle: '标题', altDescription: '说明', textDirection: 'ttb' })),
  mkTR({ type: 'tableCell', attrs: {}, content: [mkCellP('1')] }),
]);
sidecarTable33.content[0].attrs = { ...sidecarTable33.content[0].attrs, allowBreakAcrossPages: false };
const sidecarTable33b = mkTable(sidecarTable33.content, {
  ...sidecarTable33.attrs,
  textWrap: 'wrap',
});
const sidecarS33 = model.serializeModelToTypst([], { type: 'doc', content: [sidecarTable33b] });
assert.ok(!sidecarS33.includes('altTitle') && !sidecarS33.includes('textWrap'), '无 Typst 对应项不得写入 .typ');
assert.ok(sidecarS33.includes('#table('), '仍为可编译 Typst');
const sidecarParsed33 = model.parseTypstToModel(sidecarS33);
assert.equal(
  model.serializeModelToTypst([], sidecarParsed33.doc),
  sidecarS33,
  'sidecar 偏好字段往返幂等（.typ 侧）',
);
assert.equal(tablesMod.collectTableFields(sidecarTable33b).cells[0][0].altTitle, '标题', '模型侧保留替代文字');
// 33.9 嵌套表格往返（单元格内表格 2 层）
const nestedTable33 = mkTable([
  mkTR(mkTH('外'), mkTH('值')),
  mkTR(mkTC('格'), { type: 'tableCell', attrs: {}, content: [mkCellP('内文'), mkTable([mkTR(mkTC('甲'), mkTC('乙'))])] }),
]);
const nestedS33 = model.serializeModelToTypst([], { type: 'doc', content: [nestedTable33] });
const nestedParsed33 = model.parseTypstToModel(nestedS33);
assert.equal(model.serializeModelToTypst([], nestedParsed33.doc), nestedS33, '嵌套表格往返幂等');
assert.equal(
  nestedParsed33.doc.content[0].content[1].content[1].content.find((b) => b.type === 'table') != null,
  true,
  '嵌套表在单元格内还原',
);

console.log('verify-core: 33/33 PASS (含 v0.1.9 表格进阶 = 32/32 全保留 + 幂等矩阵/夹具/布局度量/文档台账)');

// ==================== §34 v0.1.10 应用内更新：多源回退编排（离线 mock，不依赖网络） ====================
const upd = loadTS('../src/services/updaterSources.ts');

/** mock api：按脚本化的行为返回（record 调用轨迹供断言）。 */
function makeMockApi({ failCheckFor = new Set(), failInstallFor = new Set(), version = '0.1.10' } = {}) {
  const record = { check: [], install: [] };
  const api = {
    record,
    checkSource: async (endpoint, mirrorPrefix) => {
      record.check.push({ endpoint, mirrorPrefix });
      const source = upd.UPDATE_SOURCES.find((s) => s.endpoint === endpoint);
      if (failCheckFor.has(source?.id)) {
        return { updateAvailable: false, version: null, notes: null, sourceUsed: endpoint, error: '模拟网络失败' };
      }
      return { updateAvailable: version !== 'same', version: version === 'same' ? null : version, notes: '说明', sourceUsed: endpoint, error: null };
    },
    install: async () => {
      record.install.push('x');
      // 每次安装前必有一次对同源的 check（installUpdateFlow 的约定），
      // 因此按最近一次 check 的源判定本次安装是否失败。
      const lastCheck = record.check[record.check.length - 1];
      const source = upd.UPDATE_SOURCES.find((s) => s.endpoint === lastCheck?.endpoint);
      if (failInstallFor.has(source?.id)) {
        throw new Error('下载或验签失败: 模拟验签不通过');
      }
    },
    openManualPage: async () => {},
  };
  return api;
}

// 34.1 源序列：ghfast.top → ghproxy.net → GitHub 直连
assert.deepEqual(
  upd.UPDATE_SOURCES.map((s) => s.id),
  ['ghfast', 'ghproxy', 'github'],
  '更新源顺序符合规格',
);
assert.ok(upd.UPDATE_SOURCES[2].mirrorPrefix === null, 'GitHub 直连源无镜像前缀');
assert.ok(upd.UPDATE_SOURCES[0].endpoint.includes('ghfast.top') && upd.UPDATE_SOURCES[0].endpoint.includes('updates/latest.json'), '镜像 endpoint 覆盖清单 JSON');
assert.equal(upd.RELEASES_MANUAL_URL, 'https://github.com/MichaelZhouZ-studio/typdoc/releases/latest', '手动下载入口指向 Releases');

// 34.2 多源顺序尝试、任一成功即止（首源成功后不再调其他源）
{
  const api = makeMockApi();
  const outcome = await upd.checkUpdate(api);
  assert.equal(outcome.status, 'available', '首源成功 → available');
  if (outcome.status === 'available') {
    assert.equal(outcome.version, '0.1.10');
    assert.equal(outcome.sourceId, 'ghfast', '首源即 ghfast');
  }
  assert.equal(api.record.check.length, 1, '任一成功即止，不再尝试后续源');
}

// 34.3 检查失败自动切下一个源
{
  const api = makeMockApi({ failCheckFor: new Set(['ghfast']) });
  const outcome = await upd.checkUpdate(api);
  assert.equal(outcome.status, 'available', '首源失败 → 第二源成功');
  if (outcome.status === 'available') assert.equal(outcome.sourceId, 'ghproxy');
  assert.equal(api.record.check.length, 2, '失败后切换到下一源');
}

// 34.4 全部源失败：明确错误列表 + 手动下载入口，不假装成功
{
  const api = makeMockApi({ failCheckFor: new Set(['ghfast', 'ghproxy', 'github']) });
  const outcome = await upd.checkUpdate(api);
  assert.equal(outcome.status, 'failed');
  assert.equal(api.record.check.length, 3, '三个源全部尝试');
  if (outcome.status === 'failed') {
    assert.equal(outcome.errors.length, 3, '每源错误都记录（不误报为成功）');
    assert.ok(outcome.errors.every((e) => e.includes('模拟网络失败')), '错误包含具体原因');
    assert.equal(outcome.manualUrl, upd.RELEASES_MANUAL_URL, '全败给手动下载入口');
  }
}

// 34.5 已是最新：任一源确认即返回 up-to-date
{
  const api = makeMockApi({ version: 'same' });
  const outcome = await upd.checkUpdate(api);
  assert.equal(outcome.status, 'up-to-date');
  assert.equal(api.record.check.length, 1, '无需再试后续源');
}

// 34.6 手动锁定源：只走该源（检查与安装都不碰其他源）
{
  const api = makeMockApi({ failCheckFor: new Set(['ghproxy']) });
  const outcome = await upd.checkUpdate(api, { lockedSource: 'ghproxy' });
  assert.equal(outcome.status, 'failed', '锁定的源失败 → 直接失败，不回退其他源');
  assert.equal(api.record.check.length, 1, '锁定后不尝试其他源');
  assert.ok(api.record.check[0].endpoint.includes('ghproxy.net'), '锁定的源是 ghproxy');
}

// 34.7 下载/验签失败自动切下一源（每次安装前先重新检查）
{
  const api = makeMockApi({ failInstallFor: new Set(['ghfast']) });
  const outcome = await upd.installUpdateFlow(api, 'ghfast');
  assert.equal(outcome.status, 'installing', '首源安装失败 → 第二源成功');
  if (outcome.status === 'installing') assert.equal(outcome.sourceId, 'ghproxy');
  assert.equal(api.record.install.length, 2, '两次安装尝试（有界重试）');
  assert.equal(api.record.check.length, 2, '每次安装前先重新检查该源');
}

// 34.8 安装全部失败：错误列表 + 手动入口
{
  const api = makeMockApi({ failInstallFor: new Set(['ghfast', 'ghproxy', 'github']) });
  const outcome = await upd.installUpdateFlow(api, 'ghfast');
  assert.equal(outcome.status, 'install-failed');
  if (outcome.status === 'install-failed') {
    assert.equal(outcome.errors.length, 3, '三个源的失败都被记录');
    assert.ok(outcome.errors.every((e) => e.includes('下载/验签失败') || e.includes('模拟')), '错误含验签/下载失败原因');
    assert.equal(outcome.manualUrl, upd.RELEASES_MANUAL_URL);
  }
}

// 34.9 锁定源的安装流：只尝试该源一次
{
  const api = makeMockApi({ failInstallFor: new Set(['github']) });
  const outcome = await upd.installUpdateFlow(api, 'github', { lockedSource: 'github' });
  assert.equal(outcome.status, 'install-failed');
  assert.equal(api.record.check.length, 1, '锁源安装不尝试其他源');
}

console.log('verify-core: 34/34 PASS (v0.1.9 33/33 全保留 + v0.1.10 更新编排离线断言)');

// ==================== §35 v0.1.11 W4：docx 互操作 ====================
const docxRustSrc = readDoc('../src-tauri/src/commands/docx.rs');
const libRustSrc35 = readDoc('../src-tauri/src/lib.rs');

// 35.1 导入模型形态兼容既有序列化链（P1-4.3：导入模型须进 serialize/parse 链）
const importedModel35 = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '年度总结报告' }] },
    { type: 'paragraph', attrs: { textAlign: 'center' }, content: [
      { type: 'text', text: '加粗', marks: [{ type: 'bold' }] },
      { type: 'text', text: '斜体', marks: [{ type: 'italic' }] },
      { type: 'text', text: '普通中文内容，标点（括号）测试。' },
    ] },
    { type: 'bulletList', content: [
      { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '第一项' }] },
        { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '嵌套项' }] }] }] }] },
    ] },
    { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '有序甲' }] }] }] },
    { type: 'table', content: [
      { type: 'tableRow', attrs: {}, content: [
        { type: 'tableHeader', attrs: { colwidth: [200, 200] }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '列一' }] }] },
        { type: 'tableHeader', attrs: { colwidth: [200, 200] }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '列二' }] }] },
      ] },
      { type: 'tableRow', attrs: {}, content: [
        { type: 'tableCell', attrs: { colspan: 2, colwidth: [200, 200], verticalAlign: 'middle' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '跨列合并格' }] }] },
        { type: 'tableCell', attrs: {}, content: [{ type: 'paragraph', content: [] }] },
      ] },
    ] },
    { type: 'image', attrs: { relPath: 'assets/media/image1.png', caption: '图 1 示例' } },
    { type: 'paragraph', content: [{ type: 'typstFootnote', attrs: { text: '这是脚注内容' } }, { type: 'text', text: '带脚注正文' }] },
    { type: 'pageBreak' },
  ],
};
const s1_35 = model.serializeModelToTypst([], importedModel35);
const parsed35 = model.parseTypstToModel(s1_35);
const s2_35 = model.serializeModelToTypst(parsed35.preamble, parsed35.doc);
assert.equal(s2_35, s1_35, '导入形态模型过序列化/反解析幂等链');
assert.ok(s1_35.includes('= 年度总结报告'), '标题序列化');
assert.ok(s1_35.includes('#strong[加粗]') && s1_35.includes('#emph[斜体]'), 'marks 序列化');
assert.ok(s1_35.includes('table.header') || s1_35.includes('#table('), '表格序列化');
assert.ok(s1_35.includes('image("assets/media/image1.png"') && s1_35.includes('caption: [图 1 示例]'), '图片与题注序列化');
assert.ok(s1_35.includes('#footnote[这是脚注内容]'), '脚注序列化');

// 35.2 Rust 侧安全限制与命令注册
assert.ok(docxRustSrc.includes('MAX_ENTRIES: usize = 4096'), 'zip 条目数上限');
assert.ok(docxRustSrc.includes('MAX_TOTAL_UNCOMPRESSED'), 'zip 解压总量上限');
assert.ok(docxRustSrc.includes('enclosed_name()'), '路径穿越防护（enclosed_name）');
assert.ok(docxRustSrc.includes('疑似 zip 炸弹'), 'zip 炸弹明确拒绝');
assert.ok(docxRustSrc.includes('不是有效的 .docx：缺少 word/document.xml'), '损坏文件明确错误');
for (const cmd of ['docx_import', 'docx_export', 'pick_docx_document']) {
  assert.ok(libRustSrc35.includes(`commands::docx::${cmd}`), `lib.rs 注册 ${cmd}`);
}
// 35.3 Rust 离线测试覆盖三类样例（导入/导出/往返/安全）
for (const t of ['import_sample1_headings_and_marks', 'import_sample2_lists_tables_images', 'import_sample3_degrades_and_footnotes', 'import_rejects_bomb_traversal_and_corrupt', 'export_minimal_package_and_chinese_roundtrip', 'export_image_with_assets_dir']) {
  assert.ok(docxRustSrc.includes(`fn ${t}()`), `Rust 测试存在：${t}`);
}
// 35.4 降级纪律：不静默丢
assert.ok(docxRustSrc.includes('embedded-object') && docxRustSrc.includes('已降级为占位文本'), '嵌入对象降级占位+报告');
assert.ok(docxRustSrc.includes('ConversionReport'), '转换报告结构');
assert.ok(docxRustSrc.includes('"model->docx"') && docxRustSrc.includes('"docx->model"'), '双向报告方向');

console.log('verify-core: 35/35 PASS (v0.1.10 34/34 全保留 + v0.1.11 docx 互操作断言)');

