/** 本地核心回归验证（无需浏览器）：修订差分、序列化与 preamble 设置联动。 */
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
assert.ok(updatedText.includes('paper: "b5"'));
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

// 7. 外部复杂表格按 verbatimBlock 原样保留
const externalTyp = '#table(columns: (1fr, 2fr), table.header([A], [B]), [1], [2])\n';
const externalParsed = model.parseTypstToModel(externalTyp);
assert.equal(externalParsed.doc.content[0].type, 'verbatimBlock');
assert.ok(externalParsed.doc.content[0].attrs.source.includes('table.header'));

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

// 12. 单行简单表格可往返；复杂合并/列宽表格降级为 verbatimBlock 不丢源码
const singleLine = '#table(columns: 2, [A], [B])\n';
const singleParsed = model.parseTypstToModel(singleLine);
assert.equal(singleParsed.doc.content[0].type, 'table');
assert.equal(singleParsed.doc.content[0].content.length, 1);
const complexTyp = '#table(columns: (1fr, 2fr), table.header([A], [B]), table.cell(colspan: 2)[C])\n';
const complexParsed = model.parseTypstToModel(complexTyp);
assert.equal(complexParsed.doc.content[0].type, 'verbatimBlock');
assert.equal(complexParsed.doc.content[0].attrs.source, complexTyp.trim());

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
for (const token of ['editor-workspace', 'canvas-column', 'canvas-scroll', 'className="paper"', '<NavigationPanel', '<SidePanel']) {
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
assert.ok(/\.side-panel\s*\{[^}]*flex:\s*0 0 300px/s.test(globalCss), '右侧面板固定列宽且可折叠');
assert.ok(!globalCss.includes('.nav-panel {'), 'nav-panel 只应在 word-ui.css 定义一次');
const tauriConf = JSON.parse(readFileSync(fileURLToPath(new URL('../src-tauri/tauri.conf.json', import.meta.url)), 'utf8'));
assert.equal(tauriConf.app.windows[0].decorations, true, 'v0.1.1 回退原生标题栏保证窗口可用');
assert.equal(tauriConf.version, '0.1.1');

console.log('verify-core: 14/14 PASS');
