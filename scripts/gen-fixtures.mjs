#!/usr/bin/env node
/**
 * v0.1.8 夹具生成：把 scripts/fixture-samples.mjs 的矩阵样本序列化为
 * tests/fixtures/<name>.typ 与 <name>.expected.typ。
 * 修改样本后执行 `npm run fixtures:gen`，再跑 `npm run verify:all` 确认矩阵通过。
 */
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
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
  const dir = mkdtempSync(join(tmpdir(), 'typdoc-genfix-'));
  const file = join(dir, 'mod.cjs');
  writeFileSync(file, out);
  return require(file);
}

const model = loadTS('../src/editor/typstModel.ts');
const defaults = loadTS('../src/services/defaults.ts');
const installed = ['DengXian', 'SimSun', 'Noto Serif SC', 'Microsoft YaHei'];
const preamble = model.preambleFromSettings(defaults.DEFAULT_SETTINGS, '示例文档', installed);
const outDir = fileURLToPath(new URL('../tests/fixtures', import.meta.url));
mkdirSync(outDir, { recursive: true });
const samples = createIdempotencySamples();
for (const { name, doc } of samples) {
  const s1 = model.serializeModelToTypst(preamble, doc);
  const parsed = model.parseTypstToModel(s1);
  const s2 = model.serializeModelToTypst(parsed.preamble, parsed.doc);
  if (s1 !== s2) {
    console.error(`[fixtures:gen] 样本 ${name} 自身不幂等，已中止`);
    process.exit(1);
  }
  writeFileSync(join(outDir, `${name}.typ`), s1, 'utf8');
  writeFileSync(join(outDir, `${name}.expected.typ`), s1, 'utf8');
}
console.log(`[fixtures:gen] 已生成 ${samples.length} 组夹具（${outDir}）`);
