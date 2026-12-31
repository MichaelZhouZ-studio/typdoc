#!/usr/bin/env node
/**
 * v0.1.8 布局校准实测脚本（可重复执行）：
 * 1) 生成 3 份样本 main.typ（纯文本 / 多级标题+列表 / 表格）
 * 2) 通过 Rust 测试钩子（TYPDOC_METRICS_SAMPLE）取得 Typst 第 1 页真实基线（pt）
 * 3) 用仓库现有 CSS + 测量驱动布局变量构造同等 HTML，在本机 Edge headless 中量取 CSS 基线（px→pt）
 * 4) 逐行比对偏差，输出表格；不做任何“魔法系数”修正，超阈值如实标注 FAIL
 *
 * 用法：npm run build 后执行 node scripts/measure-layout.mjs
 */
import { spawnSync } from 'node:child_process';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const tmp = join(tmpdir(), `typdoc-calib-${process.pid}`);
mkdirSync(tmp, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const preamble = [
  '#import "@preview/pointless-size:0.1.3": zh, zihao',
  '#set document(title: "校准样本")',
  '#set page(paper: "a4", margin: (x: 2.5cm, y: 2.5cm))',
  '#set text(',
  '  font: ("DengXian", "SimSun", "Noto Serif SC"),',
  '  lang: "zh",',
  '  region: "CN",',
  '  size: zh(5),',
  ')',
  '#set par(justify: true, first-line-indent: (amount: 2em, all: true))',
];

const paraA = '中文排版校准需要让编辑态的行距与分页尽量贴近导出结果。本文本用于测量驱动布局的逐行基线比对，不包含任何数学或复杂样式，只检验纯文本段落在两种排版引擎中的行位置是否一致。';
const paraB = '第二段包含中英混排 mixed text 与标点（括号）、引号「示例」和书名号《核验》，用于观察段后距是否与 Typst 的段落间距一致。';
const paraC = '第三段继续测试多行折行，长度足够覆盖四行以上，以便比较相邻基线的差值与首行缩进带来的折行差异。页面容量与页边距同时参与变量注入。';

const noPunctA = '中文排版校准需要让编辑态的行距与分页尽量贴近导出结果本文本用于测量驱动布局的逐行基线比对不包含任何数学或复杂样式只检验纯文本段落在两种排版引擎中的行位置是否一致';
const noPunctB = '第二段包含中英混排混合文本与标点和书名号核验用于观察段后距是否与排版引擎的段落间距一致并覆盖多行折行';
const noPunctC = '第三段继续测试多行折行长度足够覆盖四行以上以便比较相邻基线的差值与首行缩进带来的折行差异页面容量与页边距同时参与变量注入';

const samples = [
  {
    id: 'plain',
    title: '纯文本长段落',
    typ: `${preamble.join('\n')}\n\n${paraA}\n\n${paraB}\n\n${paraC}\n`,
    html: `<p>${esc(paraA)}</p><p>${esc(paraB)}</p><p>${esc(paraC)}</p>`,
  },
  {
    id: 'plain-nopunct',
    title: '纯文本（无标点，检验行距/段距）',
    typ: `${preamble.join('\n')}\n\n${noPunctA}\n\n${noPunctB}\n\n${noPunctC}\n`,
    html: `<p>${esc(noPunctA)}</p><p>${esc(noPunctB)}</p><p>${esc(noPunctC)}</p>`,
  },
  {
    id: 'headings-lists',
    title: '多级标题+列表',
    typ: `${preamble.join('\n')}\n\n= 一级标题\n\n${paraB}\n\n== 二级标题\n\n- 列表项甲\n- 列表项乙\n  - 嵌套项丙\n\n${paraA}\n`,
    html: `<h1>一级标题</h1><p>${esc(paraB)}</p><h2>二级标题</h2><ul><li><p>列表项甲</p></li><li><p>列表项乙</p><ul><li><p>嵌套项丙</p></li></ul></li></ul><p>${esc(paraA)}</p>`,
  },
  {
    id: 'table',
    title: '表格',
    typ: `${preamble.join('\n')}\n\n#table(\n  columns: 3,\n  [列一], [列二], [列三],\n  [甲], [乙], [丙],\n  [丁], [戊], [己],\n)\n\n${paraB}\n`,
    html: `<table><tbody><tr><th><p>列一</p></th><th><p>列二</p></th><th><p>列三</p></th></tr><tr><td><p>甲</p></td><td><p>乙</p></td><td><p>丙</p></td></tr><tr><td><p>丁</p></td><td><p>戊</p></td><td><p>己</p></td></tr></tbody></table><p>${esc(paraB)}</p>`,
  },
];

// 读取构建后的 CSS 与布局度量纯函数（esbuild 打包加载，仅测试使用仓库已有依赖）
const cssFiles = readdirSync(join(root, 'dist/assets')).filter((f) => f.endsWith('.css'));
const cssText = readFileSync(join(root, 'dist/assets', cssFiles[0]), 'utf8');
const require = createRequire(import.meta.url);
const bundle = buildSync({
  entryPoints: [join(root, 'src/editor/pageGeometry.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
}).outputFiles[0].text;
const modPath = join(tmp, 'geo.cjs');
writeFileSync(modPath, bundle);
const geo = require(modPath);

function typstMetrics(typPath) {
  const res = spawnSync(
    'cargo test --release v018_metrics_and_nested_list_hard_break_compile -- --nocapture',
    {
      cwd: join(root, 'src-tauri'),
      shell: true,
      encoding: 'utf8',
      env: { ...process.env, TYPDOC_METRICS_SAMPLE: typPath },
    },
  );
  const out = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
  const line = out.split('\n').reverse().find((l) => l.startsWith('METRICS_JSON '));
  if (!line) throw new Error(`Rust 未输出度量为：\n${out.slice(-1200)}`);
  return JSON.parse(line.slice('METRICS_JSON '.length));
}

function browserMeasure(htmlPath) {
  const url = `file:///${htmlPath.replace(/\\/g, '/')}`;
  const res = spawnSync(
    edge,
    ['--headless=new', '--disable-gpu', '--no-sandbox', '--window-size=1400,1600', '--allow-file-access-from-files', '--virtual-time-budget=4000', '--dump-dom', url],
    { encoding: 'utf8', timeout: 60000 },
  );
  const dom = res.stdout ?? '';
  const m = /<pre id="result">([\s\S]*?)<\/pre>/.exec(dom);
  if (!m) throw new Error(`Edge 未返回测量结果：${(res.stderr ?? '').slice(-500)}`);
  return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
}

const htmlScript = `<script>
(function(){
  try { document.body.offsetHeight; } catch (e) {}
  const paper = document.getElementById('paper');
  const paperTop = paper.getBoundingClientRect().top + parseFloat(getComputedStyle(paper).borderTopWidth || '0');
  const blocks = [...document.querySelectorAll('#editor p, #editor h1, #editor h2, #editor h3')];
  const ctx = document.createElement('canvas').getContext('2d');
  const lines = [];
  for (const el of blocks) {
    const cs = getComputedStyle(el);
    ctx.font = cs.font || (cs.fontSize + ' ' + cs.fontFamily);
    const tm = ctx.measureText('中Hg');
    const asc = tm.fontBoundingBoxAscent || tm.actualBoundingBoxAscent || 0;
    const desc = tm.fontBoundingBoxDescent || tm.actualBoundingBoxDescent || 0;
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    const rows = [];
    for (const r of rects) {
      const hit = rows.find((row) => Math.abs(row.top - r.top) <= 2);
      if (hit) { hit.left = Math.min(hit.left, r.left); hit.right = Math.max(hit.right, r.right); }
      else rows.push({ top: r.top, bottom: r.bottom, height: r.height, left: r.left, right: r.right });
    }
    rows.sort((a, b) => a.top - b.top);
    for (const row of rows) {
      const baseline = row.top + (row.height - (asc + desc)) / 2 + asc - paperTop;
      lines.push({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').slice(0, 12), baselinePx: Math.round(baseline * 100) / 100, leftPx: Math.round(row.left * 100) / 100 });
    }
  }
  document.getElementById('result').textContent = JSON.stringify({ lines });
})();
</script>`;

let allOk = true;
for (const s of samples) {
  const typPath = join(tmp, `${s.id}.typ`);
  writeFileSync(typPath, s.typ, 'utf8');
  const pageMetrics = typstMetrics(typPath);
  const layout = geo.extractLayoutMetrics(pageMetrics, preamble, 1);
  if (!layout) { console.log(`[${s.id}] 无法提取度量`); allOk = false; continue; }
  const vars = geo.buildLayoutCssVars(layout);
  const varStyle = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
  const paperStyle = [
    varStyle,
    `width:var(--td-page-width,793.7px)`,
    `padding:var(--td-margin-top,94.49px) var(--td-margin-right,94.49px) var(--td-margin-bottom,94.49px) var(--td-margin-left,94.49px)`,
    `min-height:var(--td-page-height,1122.5px)`,
    `border:0`, `box-sizing:border-box`, `margin:0`, `box-shadow:none`, `background:#fff`,
  ].join(';');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${cssText}\nbody{margin:0;background:#fff;overflow:hidden}.paper{max-width:none!important}</style></head><body><div class="paper" id="paper" style="${paperStyle}"><div class="ProseMirror" id="editor" style="font-family:DengXian,SimSun,Noto Serif SC,serif;font-size:10.5pt;">${s.html}</div></div><pre id="result"></pre>${htmlScript}</body></html>`;
  const htmlPath = join(tmp, `${s.id}.html`);
  writeFileSync(htmlPath, html, 'utf8');
  const measured = browserMeasure(htmlPath);
  const typstLines = pageMetrics.baselines.map((b) => b.baselinePt);
  // 只比较正文区域内的 Typst 基线（与 extractLayoutMetrics 相同过滤：页边距内）
  const marginTopPt = layout.marginTopPt;
  const cssLines = measured.lines.map((l) => ({ ...l, baselinePt: Math.round((l.baselinePx * 72 / 96) * 100) / 100 }));
  const cssInBody = cssLines.filter((l) => l.baselinePt >= marginTopPt - 2 && l.baselinePt <= layout.heightPt - layout.marginBottomPt + 6);
  // v0.1.9 表格口径统一：同一基线上的多个单元格文本（每格独立 <p>）合并为一行，
  // 与 Typst 侧同基线合并规则一致，行数/行位置才可比。
  const cssMerged = [];
  for (const l of cssInBody) {
    const last = cssMerged[cssMerged.length - 1];
    if (last && Math.abs(last.baselinePt - l.baselinePt) <= 1) continue;
    cssMerged.push(l);
  }
  const n = Math.min(typstLines.length, cssMerged.length);
  const rows = [];
  let maxAbs = 0;
  for (let i = 0; i < n; i += 1) {
    const diffPt = cssMerged[i].baselinePt - typstLines[i];
    maxAbs = Math.max(maxAbs, Math.abs(diffPt));
    rows.push({ i: i + 1, tag: cssMerged[i].tag, text: cssMerged[i].text, typst: typstLines[i], css: cssMerged[i].baselinePt, diffPt, diffPx: Math.round(diffPt * 96 / 72 * 100) / 100 });
  }
  const ok = typstLines.length === cssMerged.length && maxAbs * 96 / 72 < 1;
  if (!ok) allOk = false;
  console.log(`\n== [${s.id}] ${s.title} ==`);
  console.log(`Typst 基线 ${typstLines.length} 条 / CSS 正文区基线 ${cssMerged.length} 条；行距 ${layout.lineHeightPt}pt(${vars['--td-line-height']})，段后 ${layout.paraAfterPt}pt，页容量 ${layout.capacity}`);
  for (const r of rows) {
    console.log(`  #${String(r.i).padStart(2)} ${r.tag.padEnd(3)} ${JSON.stringify(r.text)} Typst=${r.typst.toFixed(2)}pt CSS=${r.css.toFixed(2)}pt Δ=${r.diffPt.toFixed(2)}pt(${r.diffPx.toFixed(2)}px)`);
  }
  if (typstLines.length !== cssMerged.length) console.log(`  !! 行数不一致：Typst ${typstLines.length} vs CSS ${cssMerged.length}（折行/分页位置不同）`);
  console.log(`  => 最大偏差 ${ (maxAbs * 96 / 72).toFixed(2) }px ${ok ? 'PASS(<1px)' : 'FAIL(>=1px 或行数不一致)'}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(`\n校准结论：${allOk ? '全部样本 <1px 且行数一致' : '存在未达标样本（见上，按技术债如实记录）'}`);
