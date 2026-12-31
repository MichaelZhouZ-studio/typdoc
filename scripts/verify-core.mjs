/** 本地核心回归验证（无需浏览器）：修订差分、序列化与 preamble 设置联动。 */
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync } from 'node:fs';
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

console.log('verify-core: 5/5 PASS');
