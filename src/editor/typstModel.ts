import { ZIHAO_OPTIONS } from '../services/defaults';
import { CANONICAL_FALLBACK_CHAIN, resolveFontChain, resolveFontFamily } from '../services/fonts';
import type { Settings } from '../services/types';
import { cellColwidth, tableGrid } from './tableModel';

/** TipTap JSON 的轻量类型定义，避免依赖 ProseMirror 的内部类型。 */
export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

/**
 * Typst markup 模式全量转义：除内联标记字符外，还转义行首会开启块结构的 `=`/`-`/`+`/`/`
 * 以及行内会触发简写与注释的 `--`/`//`/`/*` 等字符；行首 `1.` 单独转义防有序列表。
 */
export function escapeTypstText(text: string): string {
  return text
    .replace(/([\\#$*_`<>@~[\]=\-+\/])/g, '\\$1')
    .replace(/^(\s*\d+)\.(?=\s|$)/, '$1\\.');
}

/** Typst 字符串字面量：转义反斜杠、引号及换行/制表符，保证任意内容不破坏字面量。 */
function escapeTypstString(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r\n?/g, '\n')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t');
}

/** 应用设置里的纸张名（a4/a5/b5/letter/legal 或其 Typst 名）→ Typst 合法 paper 名。 */
export function toTypstPaper(paper: string): string {
  const key = String(paper ?? '').trim().toLowerCase();
  if (key === 'b5' || key === 'iso-b5') return 'iso-b5';
  if (key === 'letter' || key === 'us-letter') return 'us-letter';
  if (key === 'legal' || key === 'us-legal') return 'us-legal';
  if (key === 'a5') return 'a5';
  if (key === 'a4') return 'a4';
  return paper;
}

/** 与 Rust default_typst_source 保持一致，文档级设置不进入正文画布。 */
export function preambleFromSettings(
  settings: Settings,
  title: string,
  installed?: string[],
): string[] {
  const fonts = installed && installed.length > 0
    ? resolveFontChain(settings.defaultFont, installed)
    : Array.from(new Set([settings.defaultFont, ...CANONICAL_FALLBACK_CHAIN]));
  const arg = settings.defaultFontSizeArg;
  const argStr = Number.isInteger(arg) ? arg.toFixed(0) : arg.toFixed(1);
  const textLines = fonts.length > 0
    ? [
        '#set text(',
        `  font: (${fonts.map((f) => `"${escapeTypstString(f)}"`).join(', ')}),`,
        '  lang: "zh",',
        '  region: "CN",',
        `  size: zh(${argStr}),`,
        ')',
      ]
    : [
        '#set text(',
        '  lang: "zh",',
        '  region: "CN",',
        `  size: zh(${argStr}),`,
        ')',
      ];
  return [
    '#import "@preview/pointless-size:0.1.3": zh, zihao',
    `#set document(title: "${escapeTypstString(title)}")`,
    `#set page(paper: "${toTypstPaper(settings.paper)}", margin: (x: ${settings.marginX}cm, y: ${settings.marginY}cm))`,
    ...textLines,
    '#set par(justify: true, first-line-indent: (amount: 2em, all: true))',
  ];
}

/**
 * 清理已有 preamble 中不存在的字体名（老文档/旧设置可能写了本机没有的字体），
 * 保证传给 Typst 的 font 元组中每一项都真实存在。
 */
export function sanitizePreambleFonts(preamble: string[], installed: string[]): string[] {
  if (!installed || installed.length === 0) return preamble;
  const joined = preamble.join('\n');
  const fontMatch = /font:\s*\(\s*"([^"]+)"/.exec(joined) ?? /font:\s*"([^"]+)"/.exec(joined);
  if (!fontMatch) return preamble;
  const preferred = fontMatch[1];
  const chain = resolveFontChain(preferred, installed);
  if (chain.length === 0) {
    // 没有任何可用字体：删去 font 行，让 Typst 使用内置默认字体而不是产生 unknown font family 警告
    return preamble.filter((line) => !/^\s*font:\s*/.test(line));
  }
  const tuple = chain.map((f) => `"${escapeTypstString(f)}"`).join(', ');
  return preamble.map((line) =>
    /^\s*font:\s*/.test(line) ? `  font: (${tuple}),` : line,
  );
}

/** 文档级字体/字号/纸张配置（从 preamble 读取，作为无显式 mark 时的默认值）。 */
export interface DocumentTypography {
  font: string;
  sizeValue: string;
  sizePt: number;
  zhArg: number | null;
}

/**
 * 将新的默认设置应用到已有文档的 preamble：
 * 替换 `#set text(...)` 与 `#set page(...)`，保留 `#import` / `#set document` / 自定义 `#let`/`#show`。
 */
export function applySettingsToPreamble(
  preamble: string[],
  settings: Settings,
  title: string,
  installed?: string[],
): string[] {
  const base = preambleFromSettings(settings, title, installed);
  const startText = base.findIndex((l) => l.trim() === '#set text(');
  const endText = base.findIndex((l) => l.trim() === ')');
  const newTextBlock = base.slice(startText, endText + 1);
  const newPageLine = base.find((l) => l.startsWith('#set page('))!;
  const out: string[] = [];
  let i = 0;
  while (i < preamble.length) {
    const line = preamble[i];
    if (line.trim() === '#set text(') {
      i += 1;
      while (i < preamble.length && preamble[i].trim() !== ')') i += 1;
      if (i < preamble.length) i += 1;
      out.push(...newTextBlock);
      continue;
    }
    if (/^\s*#set text\(/.test(line)) {
      out.push(...newTextBlock);
      i += 1;
      continue;
    }
    if (/^\s*#set page\(/.test(line)) {
      out.push(newPageLine);
      i += 1;
      continue;
    }
    out.push(line);
    i += 1;
  }
  if (!out.some((l) => l.trim() === '#set text(')) out.push(...newTextBlock);
  if (!out.some((l) => l.startsWith('#set page('))) out.push(newPageLine);
  return out;
}

/** 从 preamble 解析文档默认字体与字号，供画布和选区状态作为兜底值。 */
export function documentTypographyFromPreamble(
  preamble: string[],
  settings: Settings,
  installed?: string[],
): DocumentTypography {
  const joined = preamble.join('\n');
  const fontMatch = /font:\s*\(\s*"([^"]+)"/.exec(joined)
    ?? /font:\s*"([^"]+)"/.exec(joined);
  const zhMatch = /size:\s*zh\(([\d.]+)\)/.exec(joined);
  const ptMatch = /size:\s*([\d.]+)pt/.exec(joined);
  const rawFont = fontMatch?.[1] ?? settings.defaultFont;
  const font = installed && installed.length > 0
    ? (resolveFontFamily(rawFont, installed) ?? resolveFontFamily(settings.defaultFont, installed) ?? rawFont)
    : rawFont;
  const zhArg = zhMatch ? Number(zhMatch[1]) : null;
  const pt = zhArg != null
    ? (ZIHAO_OPTIONS.find((o) => o.arg === zhArg)?.pt ?? 10.5)
    : (ptMatch ? Number(ptMatch[1]) : (ZIHAO_OPTIONS.find((o) => o.arg === settings.defaultFontSizeArg)?.pt ?? 10.5));
  const sizeValue = zhArg != null
    ? `zh:${zhArg}`
    : (ptMatch ? `pt:${pt}` : `zh:${settings.defaultFontSizeArg}`);
  return { font, sizeValue, sizePt: pt, zhArg };
}

const MARK_ORDER: Record<string, number> = {
  color: 0, highlight: 1, underline: 2, strike: 3, fontSize: 4, fontFamily: 5,
  bold: 6, italic: 7, link: 8, textStyle: 9,
};

/** 规整 textStyle.fontSize 字符串为合法 Typst length（`14pt` / `zh(4.5)`）；非法值返回 null。 */
function normalizeTextStyleFontSize(raw: string): string | null {
  const value = raw.trim();
  const zh = /^zh\s*:?\s*\(?\s*([\d.]+)\s*\)?$/.exec(value);
  if (zh) return `zh(${zh[1]})`;
  const pt = /^([\d.]+)\s*pt$/.exec(value);
  if (pt) return `${pt[1]}pt`;
  if (/^[\d.]+$/.test(value)) return `${value}pt`;
  return null;
}

export function serializeInline(node: DocNode): string {
  if (node.type === 'text') {
    // 未决插入修订不写入正式 .typ；未决删除的文本仍按原文保留，接受删除后才移除。
    if ((node.marks ?? []).some((m) => m.type === 'typdocSuggestion' && m.attrs?.kind === 'insert')) {
      return '';
    }
    let out = escapeTypstText(node.text ?? '');
    // 固定 mark 包裹顺序，保证「保存→重开→再保存」两次序列化结果一致。
    const marks = [...(node.marks ?? [])].sort(
      (a, b) => (MARK_ORDER[a.type] ?? 20) - (MARK_ORDER[b.type] ?? 20),
    );
    for (const mark of marks) {
      const attrs = mark.attrs ?? {};
      switch (mark.type) {
        case 'bold':
          // 函数形式在词中部分加粗时也合法（*…* 在词中会被 Typst 当字面量，导致标记未闭合）
          out = `#strong[${out}]`;
          break;
        case 'italic':
          out = `#emph[${out}]`;
          break;
        case 'strike':
          out = `#strike[${out}]`;
          break;
        case 'underline':
          out = `#underline[${out}]`;
          break;
        case 'highlight':
          out = `#highlight[${out}]`;
          break;
        case 'color':
          if (typeof attrs.color === 'string') {
            out = `#text(fill: rgb("${escapeTypstString(attrs.color)}"))[${out}]`;
          }
          break;
        case 'fontSize':
          if (typeof attrs.pt === 'number') {
            out = `#text(size: ${attrs.pt}pt)[${out}]`;
          } else if (typeof attrs.zhArg === 'number') {
            out = `#text(size: zh(${attrs.zhArg}))[${out}]`;
          }
          break;
        case 'fontFamily':
          if (typeof attrs.font === 'string') {
            out = `#text(font: "${escapeTypstString(attrs.font)}")[${out}]`;
          }
          break;
        case 'textStyle': {
          // @tiptap/extension-text-style 与 @tiptap/extension-color 的统一属性载体。
          // 规范化输出与 parseInline 解析出的单属性 mark 链一致（外→内：font → size → color），
          // 保证第二次序列化不会因组合/拆分差异漂移（v0.1.8 幂等性矩阵修复）。
          const color = typeof attrs.color === 'string' ? attrs.color : null;
          const font = typeof attrs.fontFamily === 'string' ? attrs.fontFamily : null;
          const fontSize = typeof attrs.fontSize === 'string' ? attrs.fontSize.trim() : null;
          const zhArg = typeof attrs.zhArg === 'number' ? attrs.zhArg : null;
          let inner = out;
          if (color) inner = `#text(fill: rgb("${escapeTypstString(color)}"))[${inner}]`;
          if (zhArg != null) {
            inner = `#text(size: zh(${zhArg}))[${inner}]`;
          } else if (fontSize) {
            const norm = normalizeTextStyleFontSize(fontSize);
            if (norm) inner = `#text(size: ${norm})[${inner}]`;
          }
          if (font) inner = `#text(font: "${escapeTypstString(font)}")[${inner}]`;
          out = inner;
          break;
        }
        case 'link':
          if (typeof attrs.href === 'string') {
            out = `#link("${escapeTypstString(attrs.href)}")[${out}]`;
          }
          break;
        // comment / suggestion 仅存 sidecar，绝不污染正式 .typ 正文
        default:
          break;
      }
    }
    return out;
  }
  if (node.type === 'hardBreak') return '\\\n';
  if (node.type === 'typstMath') {
    const formula = String(node.attrs?.formula ?? '').replace(/\$/g, '').replace(/\r?\n/g, ' ').trim();
    return formula ? `$${formula}$` : '';
  }
  if (node.type === 'typstFootnote') {
    const text = String(node.attrs?.text ?? '').replace(/\r?\n/g, ' ').trim();
    return text ? `#footnote[${escapeTypstText(text)}]` : '';
  }
  if (node.type === 'typstRef') {
    const target = String(node.attrs?.target ?? '').trim();
    if (!/^[A-Za-z0-9_-]+$/.test(target)) return '';
    const prefix = typeof node.attrs?.prefix === 'string' ? node.attrs.prefix : '';
    return `${prefix ? escapeTypstText(prefix) : ''}@${target}`;
  }
  if (node.type === 'image') {
    const rel = String(node.attrs?.relPath ?? node.attrs?.src ?? '');
    if (!rel) return '';
    const rawWidth = typeof node.attrs?.width === 'string' ? node.attrs.width.trim() : '';
    const width = /^\d+(?:\.\d+)?%$/.test(rawWidth) ? `, width: ${rawWidth}` : '';
    return `#image("${escapeTypstString(rel)}"${width})`;
  }
  if (node.type === 'textStyle' || node.type === 'verbatimInline') {
    return node.text ?? '';
  }
  return (node.content ?? []).map(serializeInline).join('');
}

/**
 * 嵌套列表序列化（v0.1.8）：按层级缩进 2 空格，保留有序/无序混排层级。
 * 列表项内可含多个段落与嵌套列表；其它块级子节点按缩进降级输出。
 */
function serializeListItems(node: DocNode, depth: number): string {
  const ordered = node.type === 'orderedList';
  const indent = '  '.repeat(Math.max(0, depth));
  const marker = ordered ? '+' : '-';
  const lines: string[] = [];
  for (const li of node.content ?? []) {
    const parts: string[] = [];
    for (const child of li.content ?? []) {
      if (child.type === 'bulletList' || child.type === 'orderedList') {
        const nested = serializeListItems(child, depth + 1);
        if (nested) parts.push(nested);
      } else if (child.type === 'paragraph') {
        parts.push(`${indent}${marker} ${serializeInline({ type: 'paragraph', content: child.content })}`);
      } else {
        const block = serializeBlock(child);
        if (block) {
          parts.push(block.split('\n').map((l) => `${indent}  ${l}`).join('\n'));
        }
      }
    }
    if (parts.length > 0) lines.push(parts.join('\n'));
  }
  return lines.join('\n');
}

/* ============================================================================
 * v0.1.9 表格进阶序列化：完整形式（字段真源 → Typst）
 * - 表头行 → table.header(...)（repeat: false 对应「不在各页顶端重复」）
 * - 合并/列宽/垂直对齐 → table.cell(colspan:, rowspan:, width:, align:)
 * - 表格宽度 → table(width:)；对齐方式 → #align(center/right, table(...))；
 *   左缩进 → #pad(left: Npt, table(...))
 * - 无 Typst 原生对应的字段（替代文字、跨页断行、文字环绕、文字方向）不写入
 *   .typ 源码，仅随 .typz state.json 模型快照持久化（v0.1.6 页面设置纪律）。
 * ========================================================================== */

/** 表格是否需要完整形式（任一进阶字段非默认，或含表头行/合并格/单元格多块内容）。 */
function tableNeedsFullForm(node: DocNode): boolean {
  const ta = node.attrs ?? {};
  if (ta.tableWidth != null || ta.indentLeftPt != null) return true;
  if (ta.tableAlign === 'center' || ta.tableAlign === 'right') return true;
  if (ta.textWrap === 'wrap') return true;
  for (const row of node.content ?? []) {
    const ra = row.attrs ?? {};
    if (ra.rowHeightPt != null || ra.rowHeightRule != null || ra.allowBreakAcrossPages != null) return true;
    if (ra.headerRepeat === false) return true;
    const cells = row.content ?? [];
    if (cells.some((c) => c?.type === 'tableHeader')) return true;
    for (const cell of cells) {
      const ca = cell.attrs ?? {};
      if ((Number(ca.colspan) || 1) > 1 || (Number(ca.rowspan) || 1) > 1) return true;
      if (ca.verticalAlign != null || ca.altTitle != null || ca.altDescription != null || ca.textDirection != null) return true;
      if (cellColwidth(cell) != null) return true;
      const blocks = cell.content ?? [];
      if (blocks.length > 1 || blocks.some((b) => b?.type !== 'paragraph')) return true;
    }
  }
  return false;
}

/** v0.1.8 紧凑形式：无表头、无任何进阶字段的简单表。 */
function serializeSimpleTable(node: DocNode): string {
  const rows = node.content ?? [];
  const cols = Math.max(0, ...rows.map((r) => (r.content ?? []).length));
  if (cols === 0) return '';
  const cells = rows.flatMap((row) =>
    Array.from({ length: cols }, (_, idx) => {
      const cell = (row.content ?? [])[idx];
      const text = (cell?.content ?? [])
        .map((p) => serializeInline({ type: 'paragraph', content: p.content }))
        .filter(Boolean)
        .join(' ');
      return `  [${text}],`;
    }),
  );
  return `#table(\n  columns: ${cols},\n${cells.join('\n')}\n)`;
}

/** 单元格进阶参数 → table.cell(...) 调用文本（无参数时返回空串，用普通 [...] 单元格）。 */
function tableCellArg(cell: DocNode, colWidthVals: (number | null)[] | null, col: number): string {
  const args: string[] = [];
  const colspan = Math.max(1, Math.floor(Number(cell.attrs?.colspan ?? 1)) || 1);
  const rowspan = Math.max(1, Math.floor(Number(cell.attrs?.rowspan ?? 1)) || 1);
  if (colspan > 1) args.push(`colspan: ${colspan}`);
  if (rowspan > 1) args.push(`rowspan: ${rowspan}`);
  const cw = cellColwidth(cell);
  if (cw && cw.length > 0) {
    // 列宽数组已完整覆盖该格各列时省略格宽（反解析按列回填，模型逐值一致）；
    // 部分覆盖时输出合计宽度，反解析得到等价合计（部分覆盖差值记录于技术债）。
    const covered =
      colWidthVals != null &&
      colWidthVals.slice(col, col + cw.length).length === cw.length &&
      colWidthVals.slice(col, col + cw.length).every((v) => v != null);
    if (!covered) args.push(`width: ${Math.round(cw.reduce((s, v) => s + v, 0))}px`);
  }
  const va = cell.attrs?.verticalAlign;
  if (va === 'top') args.push('align: top');
  else if (va === 'middle') args.push('align: horizon');
  else if (va === 'bottom') args.push('align: bottom');
  return args.length > 0 ? `table.cell(${args.join(', ')})` : '';
}

/** 单元格内容 → 标记文本：块级子节点逐个序列化，多段以空行分隔（嵌套表格自然展开）。 */
function serializeCellBlocks(cell: DocNode): string {
  return (cell.content ?? [])
    .map((b) => {
      try {
        return serializeBlock(b);
      } catch {
        try {
          const text = rawText(b);
          return text ? escapeTypstText(text) : '';
        } catch {
          return '';
        }
      }
    })
    .filter((s) => s.trim().length > 0)
    .join('\n\n');
}

/** 完整形式序列化（列宽/行高/表头/合并/对齐/缩进全部覆盖）。 */
function serializeTypstTable(node: DocNode): string {
  const g = tableGrid(node);
  if (g.colCount === 0 || g.rows.length === 0) return '';
  const lines: string[] = [];
  // 列宽：逐列收集任意行的显式宽度（首见优先），缺省列 auto
  const colWidthVals: (number | null)[] = Array.from({ length: g.colCount }, () => null);
  const seenOrigin = new Set<unknown>();
  for (const row of g.grid) {
    for (const ref of row) {
      if (!ref || seenOrigin.has(ref.cell)) continue;
      seenOrigin.add(ref.cell);
      const cw = cellColwidth(ref.cell);
      if (cw) {
        for (let i = 0; i < ref.colSpan; i += 1) {
          const c = ref.col + i;
          if (c < g.colCount && colWidthVals[c] == null && cw[i] != null) colWidthVals[c] = cw[i];
        }
      }
    }
  }
  const explicitCols = colWidthVals.some((v) => v != null);
  if (explicitCols) {
    lines.push(`  columns: (${colWidthVals.map((v) => (v != null ? `${v}px` : 'auto')).join(', ')}),`);
  } else {
    lines.push(`  columns: ${g.colCount},`);
  }
  const tw = node.attrs?.tableWidth as { value: number; unit: string } | undefined;
  if (tw && Number.isFinite(Number(tw.value)) && Number(tw.value) > 0) {
    lines.push(`  width: ${Number(tw.value)}${String(tw.unit)},`);
  }
  // 行高：任一行显式 → rows 数组（与网格行一一对应，含表头行）
  const heights = g.rows.map((row) => {
    const h = row.attrs?.rowHeightPt;
    return h != null && Number.isFinite(Number(h)) && Number(h) > 0 ? `${Number(h)}pt` : null;
  });
  if (heights.some((h) => h != null)) {
    lines.push(`  rows: (${heights.map((h) => h ?? 'auto').join(', ')}),`);
  }
  // 子项：表头行 → table.header(...)；正文逐格（列位置取自网格，供列宽覆盖判断）
  for (let r = 0; r < g.grid.length; r += 1) {
    const refs: { cell: DocNode; col: number }[] = [];
    const seenRow = new Set<unknown>();
    for (const ref of g.grid[r]) {
      if (!ref || ref.row !== r || seenRow.has(ref.cell)) continue;
      seenRow.add(ref.cell);
      refs.push({ cell: ref.cell, col: ref.col });
    }
    if (refs.length === 0) continue;
    const rowAttrs = g.rows[r]?.attrs ?? {};
    if (refs.some((ref) => ref.cell.type === 'tableHeader')) {
      const rep = rowAttrs.headerRepeat === false ? ', repeat: false' : '';
      const inner = refs.map((ref) => `[${serializeCellBlocks(ref.cell)}]`).join(', ');
      lines.push(`  table.header(${inner}${rep}),`);
    } else {
      for (const ref of refs) {
        const cellArg = tableCellArg(ref.cell, explicitCols ? colWidthVals : null, ref.col);
        const content = serializeCellBlocks(ref.cell);
        lines.push(cellArg ? `  ${cellArg}[${content}],` : `  [${content}],`);
      }
    }
  }
  let expr = `table(\n${lines.join('\n')}\n)`;
  const align = node.attrs?.tableAlign;
  if (align === 'center') expr = `align(center, ${expr})`;
  else if (align === 'right') expr = `align(right, ${expr})`;
  const indent = Number(node.attrs?.indentLeftPt);
  if (Number.isFinite(indent) && indent > 0) expr = `pad(left: ${indent}pt, ${expr})`;
  return `#${expr}`;
}

function serializeBlock(node: DocNode, headingLabel?: string, figureLabel?: string): string {
  switch (node.type) {
    case 'paragraph':
      return serializeInline({ type: 'paragraph', content: node.content });
    case 'heading': {
      const level = Number(node.attrs?.level ?? 1);
      const text = serializeInline({ type: 'heading', content: node.content });
      return `${'='.repeat(Math.max(1, Math.min(3, level)))} ${text}${headingLabel ? ` <${headingLabel}>` : ''}`;
    }
    case 'blockquote':
      return `#quote[${(node.content ?? []).map((n) => serializeBlock(n)).join('\n\n')}]`;
    case 'bulletList':
    case 'orderedList':
      return serializeListItems(node, 0);
    case 'codeBlock':
      return '```\n' + (node.content ?? []).map((c) => c.text ?? '').join('') + '\n```';
    case 'image': {
      const imageExpr = serializeInline(node);
      if (!imageExpr) return '';
      const caption = typeof node.attrs?.caption === 'string' ? node.attrs.caption.replace(/\r?\n/g, ' ').trim() : '';
      // Typst 代码模式里嵌套调用不能带 `#`：figure(image(...), caption: [...]) 而不是 figure(#image(...))
      if (!caption) return imageExpr;
      const label = figureLabel ? ` <${figureLabel}>` : '';
      return `#figure(${imageExpr.replace(/^#/, '')}, caption: [${escapeTypstText(caption)}])${label}`;
    }
    case 'tocBlock': {
      const title = typeof node.attrs?.title === 'string' ? node.attrs.title.trim() : '';
      const hideTitle = Boolean(node.attrs?.hideTitle);
      const depth = Math.max(0, Math.floor(Number(node.attrs?.depth ?? 0)));
      const indent = typeof node.attrs?.indent === 'string' ? node.attrs.indent.trim() : '';
      if (!title && !hideTitle && !depth && !indent) return '#outline()';
      const args: string[] = [];
      if (title) args.push(`title: [${escapeTypstText(title)}]`);
      else if (hideTitle) args.push('title: none');
      if (depth > 0) args.push(`depth: ${Math.min(6, depth)}`);
      if (indent) args.push(`indent: ${indent}`);
      return `#outline(${args.join(', ')})`;
    }
    case 'textBox':
      return serializeTextBox(node);
    case 'pageBreak':
      return '#pagebreak()';
    case 'bibliographyBlock': {
      const entries = Array.isArray(node.attrs?.entries) ? (node.attrs.entries as unknown[]) : [];
      const lines = entries.map((e, i) => `${i + 1}. ${escapeTypstText(String(e ?? ''))}`);
      return ['= 参考文献', ...lines].join('\n\n');
    }
    case 'typstMath':
    case 'typstFootnote':
    case 'typstRef':
      return serializeInline(node);
    case 'table':
      // v0.1.9 表格进阶：带表头/合并/列宽/对齐等字段 → 完整形式（table.header / table.cell / 包装指令）；
      // 无表头无字段的简单表保持 v0.1.8 紧凑形式，旧文档与新文档互不影响。
      return tableNeedsFullForm(node) ? serializeTypstTable(node) : serializeSimpleTable(node);
    case 'verbatimBlock':
      return String(node.attrs?.source ?? '');
    case 'horizontalRule':
      return '#line()';
    default: {
      // 未知块降级：纯文本子节点拼成转义文本，其余递归；绝不抛错
      const kids = node.content ?? [];
      if (kids.length === 0) return node.text ? escapeTypstText(node.text) : '';
      if (kids.every((c) => c.type === 'text')) {
        return kids.map((c) => escapeTypstText(c.text ?? '')).join('');
      }
      return kids.map((c) => serializeBlock(c)).join('\n\n');
    }
  }
}

/** 文档模型（preamble + TipTap JSON 正文）→ 干净可编译的 .typ 源码。序列化绝不抛错：单个畸形节点降级为文本/verbatim。 */
export function serializeModelToTypst(preamble: string[], doc: DocNode): string {
  const blocks = doc.content ?? [];
  // 仅当正文含有交叉引用节点时给标题追加稳定标签 <h-N>（Typst `@h-N` 需要先有 label）；
  // 普通文档不追加标签，输出与 v0.1.4 保持一致。
  let hasHeadingRef = false;
  let hasFigureRef = false;
  const detectRef = (n: DocNode) => {
    try {
      if (n.type === 'typstRef') {
        const target = String(n.attrs?.target ?? '');
        if (/^fig-\d+$/.test(target)) hasFigureRef = true;
        else hasHeadingRef = true;
      }
      for (const c of n.content ?? []) detectRef(c);
    } catch {
      // 畸形节点（getter 抛错等）跳过检测，由后续逐块 try/catch 兜底
    }
  };
  detectRef(doc);
  const hasRef = hasHeadingRef || hasFigureRef;
  let hasMath = false;
  const detectMath = (n: DocNode) => {
    try {
      if (n.type === 'typstMath') hasMath = true;
      if (!hasMath) for (const c of n.content ?? []) detectMath(c);
    } catch {
      // 畸形节点跳过检测
    }
  };
  detectMath(doc);
  const headingLabels = new Map<DocNode, string>();
  if (hasHeadingRef) {
    let seq = 0;
    const assign = (n: DocNode) => {
      try {
        if (n.type === 'heading') {
          seq += 1;
          headingLabels.set(n, `h-${seq}`);
        }
        for (const c of n.content ?? []) assign(c);
      } catch {
        // 同上
      }
    };
    assign(doc);
  }
  const figureLabels = new Map<DocNode, string>();
  if (hasFigureRef) {
    let figSeq = 0;
    const assignFig = (n: DocNode) => {
      try {
        if (n.type === 'image' && typeof n.attrs?.caption === 'string' && n.attrs.caption.trim()) {
          figSeq += 1;
          figureLabels.set(n, `fig-${figSeq}`);
        }
        for (const c of n.content ?? []) assignFig(c);
      } catch {
        // 同上
      }
    };
    assignFig(doc);
  }
  const body = blocks
    .map((block) => {
      try {
        return serializeBlock(block, headingLabels.get(block), figureLabels.get(block));
      } catch {
        // 未知/畸形节点降级：优先保留可读文本，绝不因单节点异常中断保存
        try {
          const text = rawText(block);
          return text ? escapeTypstText(text) : '';
        } catch {
          return '';
        }
      }
    })
    .filter((s) => s.trim().length > 0);
  let pre: string[] = [];
  try {
    pre = Array.isArray(preamble) ? preamble : [];
  } catch {
    pre = [];
  }
  if (hasRef) {
    // 交叉引用 @h-N 指向带标签的标题：Typst 要求标题启用编号，否则报 cannot reference heading without numbering
    if (!pre.some((l) => l.trim().startsWith('#set heading(') && l.includes('numbering:'))) {
      pre = [...pre, '#set heading(numbering: "1.")'];
    }
  }
  if (hasMath) {
    // 正文含公式时把数学字体追加进正文 font 链：Typst 的数学字体取自 text.font 中第一个含数学字形的族；
    // 文档默认中文字体（DengXian/SimSun）不含数学字形，会报 current font does not support math。
    // New Computer Modern Math 是 Typst 内嵌数学字体（embed-fonts），跨机器可用。
    pre = pre.map((line) => {
      const tuple = /^(\s*font:\s*\()(.*)(\),?)\s*$/.exec(line);
      if (tuple) {
        if (tuple[2].includes('New Computer Modern Math')) return line;
        return `${tuple[1]}${tuple[2]}, "New Computer Modern Math"${tuple[3]}`;
      }
      const single = /^(\s*font:\s*)"([^"]+)"(,?)\s*$/.exec(line);
      if (single) return `${single[1]}("${single[2]}", "New Computer Modern Math")${single[3]}`;
      return line;
    });
    if (!pre.some((l) => l.includes('New Computer Modern Math'))) {
      pre = [...pre, '#set text(font: ("New Computer Modern Math",))'];
    }
  }
  return [...pre, '', body.join('\n\n'), ''].join('\n');
}

/** 收集节点下的全部纯文本（序列化异常时的兜底）。 */
function rawText(node: DocNode): string {
  if (typeof node.text === 'string') return node.text;
  return (node.content ?? []).map(rawText).join('');
}

type InlineMark = { type: string; attrs?: Record<string, unknown> };

/** 从 `src[start]`（必须是开括号）起做括号配对扫描，跳过转义与字符串；支持嵌套。 */
function findBalanced(
  src: string,
  start: number,
  open: string,
  close: string,
): { inner: string; end: number } | null {
  if (src[start] !== open) return null;
  let depth = 1;
  let i = start + 1;
  let inner = '';
  while (i < src.length) {
    const c = src[i];
    if (c === '\\' && i + 1 < src.length) {
      inner += c + src[i + 1];
      i += 2;
      continue;
    }
    if (c === '"' && open === '(') {
      inner += c;
      i += 1;
      while (i < src.length) {
        const d = src[i];
        inner += d;
        i += 1;
        if (d === '\\' && i < src.length) {
          inner += src[i];
          i += 1;
          continue;
        }
        if (d === '"') break;
      }
      continue;
    }
    if (c === open) {
      depth += 1;
    } else if (c === close) {
      depth -= 1;
      if (depth === 0) return { inner, end: i + 1 };
    }
    inner += c;
    i += 1;
  }
  return null;
}

function findUnescaped(src: string, from: number, needle: string): number {
  let i = from;
  while (i < src.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src[i] === needle) return i;
    i += 1;
  }
  return -1;
}

/** 还原 escapeTypstText 产生的反斜杠转义（用于脚注/题注等行内方括号内容）。 */
function unescapeTypstText(text: string): string {
  return text.replace(/\\(.)/g, '$1');
}

function unescapeTypstString(text: string): string {
  return text.replace(/\\(.)/g, (_m, c: string) => {
    if (c === 'n') return '\n';
    if (c === 't') return '\t';
    if (c === 'r') return '\r';
    return c;
  });
}

/**
 * 解析行内 Typst 标记：支持嵌套的 #text(...)[...]、#link("...")[...]、#strike/_underline_/#highlight
 * 与 *strong* / _em_；所有反斜杠转义都会还原为字面文本，保证特殊字符往返不丢。
 */
function parseInline(raw: string, inherited: InlineMark[] = []): DocNode[] {
  const nodes: DocNode[] = [];
  let buffer = '';
  let i = 0;
  const flush = () => {
    if (!buffer) return;
    const node: DocNode = { type: 'text', text: buffer };
    if (inherited.length > 0) node.marks = inherited.map((m) => ({ ...m, attrs: m.attrs ? { ...m.attrs } : undefined }));
    nodes.push(node);
    buffer = '';
  };
  const pushInner = (inner: string, marks: InlineMark[]) => {
    flush();
    for (const n of parseInline(inner, [...inherited, ...marks])) nodes.push(n);
  };

  while (i < raw.length) {
    const ch = raw[i];
    // Typst 硬换行：行尾反斜杠紧跟换行；还原为 hardBreak 节点（单一真源，便于再次序列化一致）
    if (ch === '\\' && raw[i + 1] === '\n') {
      flush();
      nodes.push({ type: 'hardBreak' });
      i += 2;
      continue;
    }
    if (ch === '\\' && i + 1 < raw.length) {
      buffer += raw[i + 1];
      i += 2;
      continue;
    }
    const rest = raw.slice(i);

    if (rest.startsWith('#link(')) {
      const paren = findBalanced(raw, i + 5, '(', ')');
      const bracket = paren ? findBalanced(raw, paren.end, '[', ']') : null;
      const href = paren ? /^"((?:\\.|[^"])*)"\s*$/.exec(paren.inner.trim()) : null;
      if (paren && bracket && href) {
        pushInner(bracket.inner, [{ type: 'link', attrs: { href: unescapeTypstString(href[1]) } }]);
        i = bracket.end;
        continue;
      }
    }

    if (rest.startsWith('#text(')) {
      const paren = findBalanced(raw, i + 5, '(', ')');
      const bracket = paren ? findBalanced(raw, paren.end, '[', ']') : null;
      if (paren && bracket) {
        const attrs = paren.inner;
        const marks: InlineMark[] = [];
        const color = /fill:\s*rgb\("((?:\\.|[^"])*)"\)/.exec(attrs);
        const font = /font:\s*"((?:\\.|[^"])*)"\s*(?:,|$)/.exec(attrs);
        const pt = /size:\s*([\d.]+)pt/.exec(attrs);
        const zhArg = /size:\s*zh\(([\d.]+)\)/.exec(attrs);
        if (color) marks.push({ type: 'color', attrs: { color: unescapeTypstString(color[1]) } });
        if (font) marks.push({ type: 'fontFamily', attrs: { font: unescapeTypstString(font[1]) } });
        if (pt) marks.push({ type: 'fontSize', attrs: { pt: Number(pt[1]) } });
        else if (zhArg) marks.push({ type: 'fontSize', attrs: { zhArg: Number(zhArg[1]) } });
        pushInner(bracket.inner, marks);
        i = bracket.end;
        continue;
      }
    }

    if (rest.startsWith('#footnote[')) {
      const bracket = findBalanced(raw, i + 9, '[', ']');
      if (bracket) {
        flush();
        nodes.push({ type: 'typstFootnote', attrs: { text: unescapeTypstText(bracket.inner) } });
        i = bracket.end;
        continue;
      }
    }

    if (ch === '$') {
      const close = findUnescaped(raw, i + 1, '$');
      if (close > i + 1) {
        flush();
        nodes.push({ type: 'typstMath', attrs: { formula: raw.slice(i + 1, close) } });
        i = close + 1;
        continue;
      }
    }
    if (ch === '@') {
      const ref = /^@([A-Za-z0-9_-]+)/.exec(rest);
      if (ref) {
        flush();
        nodes.push({ type: 'typstRef', attrs: { target: ref[1], label: ref[1] } });
        i += ref[0].length;
        continue;
      }
    }

    const fnMark = /^#(strong|emph|strike|underline|highlight)\[/.exec(rest);
    if (fnMark) {
      const bracket = findBalanced(raw, i + fnMark[0].length - 1, '[', ']');
      if (bracket) {
        const markType = fnMark[1] === 'strong' ? 'bold' : fnMark[1] === 'emph' ? 'italic' : fnMark[1];
        pushInner(bracket.inner, [{ type: markType }]);
        i = bracket.end;
        continue;
      }
    }

    if (ch === '*') {
      const close = findUnescaped(raw, i + 1, '*');
      if (close > i + 1) {
        pushInner(raw.slice(i + 1, close), [{ type: 'bold' }]);
        i = close + 1;
        continue;
      }
    }
    if (ch === '_') {
      const close = findUnescaped(raw, i + 1, '_');
      if (close > i + 1) {
        pushInner(raw.slice(i + 1, close), [{ type: 'italic' }]);
        i = close + 1;
        continue;
      }
    }

    buffer += ch;
    i += 1;
  }
  flush();
  return nodes.length > 0 ? nodes : [{ type: 'text', text: '' }];
}

/** 文档级指令块起始行：仅这些可进入隐藏 preamble，正文里的同名指令会保留为源码块。 */
const PREAMBLE_START = /^\s*#(?:import|set|let|show)\b/;
/** 可以出现在正文行首的内联样式调用（段落以粗体/下划线/字号等开头时不能误判为源码块）。 */
const INLINE_MARK_START = /^\s*#(?:text\(|underline\[|strike\[|highlight\[|link\(|footnote\[)/;
const INLINE_MATH_START = /^\s*\$[^$\n]+\$/;
const INLINE_REF_START = /^\s*@[A-Za-z0-9_-]+/;
const IMAGE_LINE = /^\s*#?image\(\s*"((?:\\.|[^"])+)"\s*(?:,\s*width:\s*([^)]+?))?\s*\)\s*$/;
const FIGURE_LINE = /^\s*#figure\(\s*(#?image\([^)\n]*\))\s*,\s*caption:\s*\[((?:\\.|[^\]])*)\]\s*\)(?:\s*<([A-Za-z0-9_:-]+)>)?\s*$/;

function isBodyBlockStart(line: string): boolean {
  if (/^(={1,3}\s|-\s|\+\s|```)/.test(line)) return true;
  if (/^\s*\$/.test(line)) return !INLINE_MATH_START.test(line);
  if (INLINE_REF_START.test(line)) return false;
  if (/^\s*#/.test(line)) return !INLINE_MARK_START.test(line);
  return false;
}

/**
 * 从 start 行起收集一条文档级指令块（按括号配对跨行），返回该块之后的行号。
 * 例如 `#set text(` 块会一直收集到与之配对的 `)`；字符串与转义不参与计数。
 * 若跨行块中途遇到空行仍未闭合，则只收集到该行，避免把正文整篇吞进 preamble。
 */
function scanBalancedBlock(lines: string[], start: number): number {
  let depth = 0;
  let quote: string | null = null;
  let blockComment = false;
  let firstBlankAfterOpen = -1;
  for (let i = start; i < lines.length; i += 1) {
    const line = lines[i];
    if (i > start && line.trim() === '' && depth > 0 && firstBlankAfterOpen < 0) {
      firstBlankAfterOpen = i;
    }
    if (i === start && /^\s*\/\//.test(line)) return start + 1;
    for (let j = 0; j < line.length; j += 1) {
      const c = line[j];
      if (blockComment) {
        if (c === '*' && line[j + 1] === '/') {
          blockComment = false;
          j += 1;
        }
        continue;
      }
      if (quote) {
        if (c === '\\') {
          j += 1;
          continue;
        }
        if (c === quote) quote = null;
        continue;
      }
      if (c === '"') {
        quote = '"';
        continue;
      }
      if (c === '/' && line[j + 1] === '/') break;
      if (c === '/' && line[j + 1] === '*') {
        blockComment = true;
        j += 1;
        continue;
      }
      if (c === '(' || c === '[' || c === '{') depth += 1;
      else if (c === ')' || c === ']' || c === '}') depth -= 1;
    }
    if (depth <= 0 && !quote && !blockComment) return i + 1;
  }
  // 直到文件末尾仍未闭合：不吞掉正文，只保留到第一个空行之前。
  return firstBlankAfterOpen > 0 ? firstBlankAfterOpen : lines.length;
}

/** 检查一段源码（生成的 preamble 或完整 .typ）括号/引号是否配对；返回首个错误描述或 null。 */
export function validateTypstBalance(source: string): string | null {
  const stack: { ch: string; line: number }[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let quote: string | null = null;
  let line = 1;
  let blockComment = 0;
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    if (c === '\n') line += 1;
    if (blockComment > 0) {
      if (c === '/' && source[i + 1] === '*') { blockComment += 1; i += 1; }
      else if (c === '*' && source[i + 1] === '/') { blockComment -= 1; i += 1; }
      continue;
    }
    if (quote) {
      if (c === '\\') { i += 1; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"') { quote = '"'; continue; }
    if (c === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
      line += 1;
      continue;
    }
    if (c === '/' && source[i + 1] === '*') { blockComment = 1; i += 1; continue; }
    if (c === '(' || c === '[' || c === '{') {
      stack.push({ ch: c, line });
    } else if (c === ')' || c === ']' || c === '}') {
      const top = stack.pop();
      if (!top) return `第 ${line} 行出现多余的 "${c}"`;
      if (top.ch !== pairs[c]) {
        return `第 ${line} 行 "${c}" 与第 ${top.line} 行 "${top.ch}" 不匹配（unclosed delimiter）`;
      }
    }
  }
  if (quote) return '字符串未闭合（unclosed string）';
  if (stack.length > 0) {
    const top = stack[stack.length - 1];
    return `第 ${top.line} 行 "${top.ch}" 未闭合（unclosed delimiter）`;
  }
  return null;
}

/** 校验前端生成的 .typ 源码：先检查括号配对，返回 null 表示结构完整。 */
export function validateGeneratedSource(source: string): string | null {
  return validateTypstBalance(source);
}


/**
 * 反解析 TypDoc 生成的 `#image("assets/...")` 为 TipTap image 节点，
 * 保留 relPath；src 先置为相对路径，由 bridge.readImageAsset 水合为 data URL。
 * 无法识别的 #image 调用（如带复杂计算的路径）返回 null 并原样保留。
 */
export function parseTypstImage(line: string): DocNode | null {
  const m = IMAGE_LINE.exec(line);
  if (!m) return null;
  const relPath = m[1].replace(/\\\\/g, '\\').replace(/\\"/g, '"');
  if (!relPath || relPath.startsWith('/') || relPath.split(/[\\/]/).includes('..')) return null;
  const attrs: Record<string, unknown> = { relPath, src: relPath };
  const width = (m[2] ?? '').trim();
  if (/^\d+(?:\.\d+)?%$/.test(width)) attrs.width = width;
  return { type: 'image', attrs };
}

/** 反解析 TypDoc 生成的 `#figure(#image(...), caption: [...])` 为带题注的 image 节点。 */
function parseTypstFigure(line: string): DocNode | null {
  const m = FIGURE_LINE.exec(line);
  if (!m) return null;
  const img = parseTypstImage(m[1]);
  if (!img) return null;
  const caption = unescapeTypstText(m[2]).replace(/\r?\n/g, ' ').trim();
  return {
    type: 'image',
    attrs: { ...img.attrs, ...(caption ? { caption } : {}), ...(m[3] ? { refId: m[3] } : {}) },
  };
}

/** 递归遍历并替换图片节点的 src 为真实 data URL，不影响 relPath 与正文序列化。 */
export async function hydrateImageNodes(
  doc: DocNode,
  resolve: (relPath: string) => Promise<string | null>,
): Promise<DocNode> {
  const walk = async (node: DocNode): Promise<DocNode> => {
    const children = node.content ? await Promise.all(node.content.map(walk)) : undefined;
    if (node.type !== 'image') {
      return children ? { ...node, content: children } : node;
    }
    const relPath = typeof node.attrs?.relPath === 'string' ? node.attrs.relPath : null;
    const currentSrc = typeof node.attrs?.src === 'string' ? node.attrs.src : '';
    if (!relPath || currentSrc.startsWith('data:')) {
      return children ? { ...node, content: children } : node;
    }
    const dataUrl = await resolve(relPath);
    return {
      ...node,
      attrs: { ...node.attrs, src: dataUrl ?? currentSrc },
      ...(children ? { content: children } : {}),
    };
  };
  return walk(doc);
}

/**
 * v0.1.9 表格进阶反解析：支持完整形式与 v0.1.8 紧凑形式。
 * - 包装指令：#pad(left: Npt, align(center/right, table(...)))（逐层闭合校验）
 * - table.header(..., repeat: false) → 表头行（headerRepeat）；
 *   table.cell(colspan:, rowspan:, width:, align:) → 合并/列宽/垂直对齐；
 *   columns 数组（px/pt 显式列宽；auto/fr/% 记为 auto）；width 表格宽度；rows 行高数组
 * - 单元格内容多块（多段落/嵌套表格/列表）→ parseCellBlocks 递归还原
 * - 外部仍无法建模的表格（函数计算列宽、fill/stroke 等任意表达式）返回 null，
 *   由 verbatimBlock 原样保留；不静默丢内容、不生成非法 Typst。
 */
const TABLE_PREFIX_RE = /^#(?:pad\(left:\s*([\d.]+)pt,\s*)?(?:align\((left|center|right),\s*)?table\(/;

/** 扫描配对圆括号（字符串与转义不参与计数）；text[openIdx] 必须是 '('。 */
function scanParen(text: string, openIdx: number): { inner: string; after: number } | null {
  if (text[openIdx] !== '(') return null;
  let depth = 1;
  let i = openIdx + 1;
  while (i < text.length && depth > 0) {
    const c = text[i];
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === '"') {
      i += 1;
      while (i < text.length && text[i] !== '"') {
        if (text[i] === '\\') i += 1;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (c === '(') depth += 1;
    else if (c === ')') depth -= 1;
    i += 1;
  }
  if (depth !== 0) return null;
  return { inner: text.slice(openIdx + 1, i - 1), after: i };
}

/** 扫描配对方括号（单元格内容 [...]）；处理转义。 */
function scanBracket(text: string, openIdx: number): { inner: string; after: number } | null {
  if (text[openIdx] !== '[') return null;
  let depth = 1;
  let i = openIdx + 1;
  while (i < text.length && depth > 0) {
    const c = text[i];
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === '[') depth += 1;
    else if (c === ']') depth -= 1;
    i += 1;
  }
  if (depth !== 0) return null;
  return { inner: text.slice(openIdx + 1, i - 1), after: i };
}

/** Typst 长度 → px 数值（pt 按 96/72 换算）；auto / fr / % / 未知 → null（auto 列）。 */
function parseLengthPx(raw: string): number | null {
  const m = /^\s*(-?[\d.]+)\s*(px|pt)?\s*$/.exec(raw);
  if (!m) return null;
  const v = Number(m[1]);
  if (!Number.isFinite(v) || v < 0) return null;
  return m[2] === 'pt' ? Math.round(v * (96 / 72) * 100) / 100 : Math.round(v * 100) / 100;
}

/** 解析 table.cell(...) / table.header 内的命名参数文本。 */
function parseCellArgs(args: string): Record<string, unknown> | null {
  const attrs: Record<string, unknown> = {};
  const colspan = /(?:^|[,(\s])colspan:\s*(\d+)/.exec(args);
  const rowspan = /(?:^|[,(\s])rowspan:\s*(\d+)/.exec(args);
  const width = /(?:^|[,(\s])width:\s*([\d.]+)\s*(px|pt)/.exec(args);
  const align = /(?:^|[,(\s])align:\s*(top|horizon|bottom)/.exec(args);
  if (colspan && Number(colspan[1]) > 1) attrs.colspan = Number(colspan[1]);
  if (rowspan && Number(rowspan[1]) > 1) attrs.rowspan = Number(rowspan[1]);
  if (width) {
    const px = parseLengthPx(`${width[1]}${width[2]}`);
    if (px != null) attrs.colwidth = [px];
  }
  if (align) attrs.verticalAlign = align[1] === 'horizon' ? 'middle' : align[1];
  return attrs;
}

interface ParsedCellEntry {
  kind: 'header' | 'cell';
  attrs: Record<string, unknown>;
  content: string;
  col: number;
  colSpan: number;
  rowSpan: number;
}

/** 单元格内容标记文本 → 模型块序列（多段/嵌套表格/列表）。 */
function parseCellBlocks(inner: string): DocNode[] {
  if (!inner.trim()) return [{ type: 'paragraph', content: [] }];
  const lines = inner.split('\n');
  const blocks: DocNode[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length === 0) return;
    blocks.push({ type: 'paragraph', content: parseInline(para.join('\n')) });
    para = [];
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      flush();
      i += 1;
      continue;
    }
    if (/^#?(?:pad\(left:\s*[\d.]+pt,\s*)?(?:align\((?:left|center|right),\s*)?table\(/.test(line.trim().replace(/^#table\(/, 'table('))) {
      const table = parseTypstTable(lines, i);
      if (table) {
        flush();
        blocks.push(table.node);
        i = table.next;
        continue;
      }
    }
    if (/^\s*[-+]\s+/.test(line)) {
      const list = parseListBlock(lines, i);
      if (list) {
        flush();
        blocks.push(list.node);
        i = list.next;
        continue;
      }
    }
    para.push(line);
    i += 1;
  }
  flush();
  return blocks.length > 0 ? blocks : [{ type: 'paragraph', content: [] }];
}

function parseTypstTable(lines: string[], start: number): { node: DocNode; next: number } | null {
  const first = lines[start];
  if (!first || !/^#(?:pad\(left:\s*[\d.]+pt,\s*)?(?:align\((?:left|center|right),\s*)?table\(/.test(first.trimStart())) {
    return null;
  }
  const indentFix = first.length - first.trimStart().length;
  const joined = lines.slice(start, start + 500).join('\n').slice(indentFix);
  const prefix = TABLE_PREFIX_RE.exec(joined);
  if (!prefix) return null;
  const indentPt = prefix[1] ? Number(prefix[1]) : null;
  const tableAlign = (prefix[2] ?? null) as 'left' | 'center' | 'right' | null;
  const scanned = scanParen(joined, prefix[0].length - 1);
  if (!scanned) return null;
  const body = scanned.inner;
  // 包装闭合校验：align/pad 的右括号必须紧跟，且同行不能残留其他内容
  const closerCount = (indentPt != null ? 1 : 0) + (tableAlign != null ? 1 : 0);
  let after = joined.slice(scanned.after);
  for (let i = 0; i < closerCount; i += 1) {
    if (!/^\s*\)/.test(after)) return null;
    after = after.replace(/^\s*\)/, '');
  }
  if (after.split('\n')[0].trim().length > 0) return null;
  const consumedLines = joined.slice(0, scanned.after + (joined.slice(scanned.after).length - after.length)).split('\n').length;

  // columns：整数或长度数组（我们的序列化器恒把 columns 放首位；否则视为外部表 → 降级）
  const colSimple = /^\s*columns:\s*(\d+)\s*,/.exec(body);
  const colArray = /^\s*columns:\s*\(([^)]*)\)\s*,/.exec(body);
  let colCount = -1;
  let colWidthsPx: (number | null)[] | null = null;
  let argPos = 0;
  if (colSimple) {
    colCount = Number(colSimple[1]);
    argPos = colSimple[0].length;
  } else if (colArray) {
    colWidthsPx = colArray[1].split(',').map((p) => parseLengthPx(p));
    colCount = colWidthsPx.length;
    argPos = colArray[0].length;
  } else {
    return null;
  }
  if (!(colCount >= 1 && colCount <= 50)) return null;

  // 命名参数：width（表格宽度）、rows（行高数组）
  let tableWidth: { value: number; unit: string } | null = null;
  let rowHeightsPt: (number | null)[] | null = null;
  for (;;) {
    const named = /^\s*(width|rows):\s*/.exec(body.slice(argPos));
    if (!named) break;
    argPos += named[0].length;
    if (named[1] === 'width') {
      const val = /^([\d.]+)\s*(px|pt|%)/.exec(body.slice(argPos));
      if (!val) return null;
      tableWidth = { value: Number(val[1]), unit: val[2] };
      argPos += val[0].length;
    } else {
      const rp = scanParen(body, argPos);
      if (!rp) return null;
      rowHeightsPt = rp.inner.split(',').map((p) => {
        const pt = /^\s*([\d.]+)\s*pt\s*$/.exec(p);
        return pt ? Number(pt[1]) : null;
      });
      argPos = rp.after;
    }
    // 跳过后随逗号
    argPos += /^\s*,?/.exec(body.slice(argPos))![0].length;
  }

  // 子项扫描：table.header(...) / table.cell(...)[..] / [...]；未知记号 → 降级
  const items: { kind: 'header' | 'cell'; cells: ParsedCellEntry[]; repeatFalse: boolean }[] = [];
  for (;;) {
    while (argPos < body.length && /[\s,]/.test(body[argPos])) argPos += 1;
    if (argPos >= body.length) break;
    const rest = body.slice(argPos);
    if (rest.startsWith('table.header(')) {
      argPos += 'table.header'.length;
      const hp = scanParen(body, argPos);
      if (!hp) return null;
      argPos = hp.after;
      let headerArgs = hp.inner;
      const repeatFalse = /(?:^|[,\s])repeat:\s*false\s*(?:,|$)/.test(headerArgs);
      headerArgs = headerArgs.replace(/(?:^|[,\s])repeat:\s*(?:false|true|auto)\s*(?=,|$)/, '');
      const cells: ParsedCellEntry[] = [];
      let hp2 = 0;
      for (;;) {
        while (hp2 < headerArgs.length && /[\s,]/.test(headerArgs[hp2])) hp2 += 1;
        if (hp2 >= headerArgs.length) break;
        if (headerArgs[hp2] === '[') {
          const bp = scanBracket(headerArgs, hp2);
          if (!bp) return null;
          cells.push({ kind: 'cell', attrs: {}, content: bp.inner, col: 0, colSpan: 1, rowSpan: 1 });
          hp2 = bp.after;
          continue;
        }
        if (headerArgs.startsWith('table.cell(', hp2)) {
          const cp = scanParen(headerArgs, hp2 + 'table.cell'.length);
          if (!cp) return null;
          hp2 = cp.after;
          while (hp2 < headerArgs.length && /\s/.test(headerArgs[hp2])) hp2 += 1;
          if (headerArgs[hp2] !== '[') return null;
          const bp = scanBracket(headerArgs, hp2);
          if (!bp) return null;
          const attrs = parseCellArgs(cp.inner);
          cells.push({
            kind: 'cell',
            attrs: attrs ?? {},
            content: bp.inner,
            col: 0,
            colSpan: Math.max(1, Number(attrs?.colspan ?? 1)),
            rowSpan: Math.max(1, Number(attrs?.rowspan ?? 1)),
          });
          hp2 = bp.after;
          continue;
        }
        return null; // header 内出现无法建模的记号
      }
      items.push({ kind: 'header', cells, repeatFalse });
      continue;
    }
    if (rest.startsWith('table.cell(')) {
      argPos += 'table.cell'.length;
      const cp = scanParen(body, argPos);
      if (!cp) return null;
      argPos = cp.after;
      while (argPos < body.length && /\s/.test(body[argPos])) argPos += 1;
      if (body[argPos] !== '[') return null;
      const bp = scanBracket(body, argPos);
      if (!bp) return null;
      argPos = bp.after;
      const attrs = parseCellArgs(cp.inner);
      items.push({
        kind: 'cell',
        cells: [
          {
            kind: 'cell',
            attrs: attrs ?? {},
            content: bp.inner,
            col: 0,
            colSpan: Math.max(1, Number(attrs?.colspan ?? 1)),
            rowSpan: Math.max(1, Number(attrs?.rowspan ?? 1)),
          },
        ],
        repeatFalse: false,
      });
      continue;
    }
    if (body[argPos] === '[') {
      const bp = scanBracket(body, argPos);
      if (!bp) return null;
      argPos = bp.after;
      items.push({
        kind: 'cell',
        cells: [{ kind: 'cell', attrs: {}, content: bp.inner, col: 0, colSpan: 1, rowSpan: 1 }],
        repeatFalse: false,
      });
      continue;
    }
    return null; // 函数计算列宽 / fill / stroke 等任意表达式 → verbatimBlock 保留
  }
  if (items.length === 0) return null;

  // 网格重建（与 prosemirror-tables 同语义：跨行占用跳过、行满换行）
  const occupied = new Set<string>();
  const placedRows: { cells: ParsedCellEntry[]; header: boolean; repeatFalse: boolean }[] = [];
  let curRow = 0;
  let curCol = 0;
  let rowHasCells = false;
  const markOcc = (r: number, c: number, cs: number, rsp: number) => {
    for (let dr = 0; dr < rsp; dr += 1) {
      for (let dc = 0; dc < cs; dc += 1) occupied.add(`${r + dr}:${c + dc}`);
    }
  };
  const place = (entry: ParsedCellEntry): boolean => {
    for (;;) {
      while (occupied.has(`${curRow}:${curCol}`)) curCol += 1;
      if (curCol + entry.colSpan <= colCount) break;
      if (curCol >= colCount) {
        curRow += 1;
        curCol = 0;
        rowHasCells = false;
        continue;
      }
      return false; // 跨列越界 → 无法建模
    }
    entry.col = curCol;
    markOcc(curRow, curCol, entry.colSpan, entry.rowSpan);
    while (placedRows.length <= curRow) placedRows.push({ cells: [], header: false, repeatFalse: false });
    if (entry.kind === 'header') placedRows[curRow].header = true;
    placedRows[curRow].cells.push(entry);
    curCol += entry.colSpan;
    rowHasCells = true;
    if (curCol >= colCount) {
      curRow += 1;
      curCol = 0;
      rowHasCells = false;
    }
    return true;
  };
  for (const item of items) {
    if (item.kind === 'header') {
      if (rowHasCells) {
        curRow += 1;
        curCol = 0;
        rowHasCells = false;
      }
      const headerStartRow = curRow;
      for (const hc of item.cells) {
        const entry: ParsedCellEntry = { ...hc, kind: 'header' };
        if (!place(entry)) return null;
      }
      // 表头行独占整行：若该行尚未自动闭合（列未满），手动换行
      if (curCol > 0 || rowHasCells) {
        curRow += 1;
        curCol = 0;
        rowHasCells = false;
      }
      // 表头行标记（含 repeat: false → 各页顶端不重复）
      for (let hr = headerStartRow; hr < curRow; hr += 1) {
        if (placedRows[hr]) {
          placedRows[hr].header = true;
          placedRows[hr].repeatFalse = item.repeatFalse;
        }
      }
      continue;
    } else {
      for (const bc of item.cells) {
        if (!place({ ...bc })) return null;
      }
    }
  }

  // 行还原：列宽/行高按网格序回填；表头行标 headerRepeat
  const rowsOut: DocNode[] = [];
  for (let r = 0; r < placedRows.length; r += 1) {
    const bucket = placedRows[r];
    const entries = bucket.cells.slice().sort((a, b) => a.col - b.col);
    if (entries.length === 0) continue;
    const rowCells: DocNode[] = entries.map((e) => {
      const attrs: Record<string, unknown> = { ...e.attrs };
      if (colWidthsPx) {
        // columns 数组存在：单元格宽度一律由列宽回填（覆盖 table.cell(width:) 的等价信息）
        const cw = colWidthsPx.slice(e.col, e.col + e.colSpan);
        if (cw.length > 0 && cw.every((v) => v != null)) attrs.colwidth = cw;
        else delete attrs.colwidth;
      } else if (attrs.colwidth == null) {
        delete attrs.colwidth;
      }
      if (e.rowSpan > 1 && attrs.rowspan == null) attrs.rowspan = e.rowSpan;
      if (e.colSpan > 1 && attrs.colspan == null) attrs.colspan = e.colSpan;
      return {
        type: e.kind === 'header' || bucket.header ? 'tableHeader' : 'tableCell',
        attrs,
        content: parseCellBlocks(e.content),
      };
    });
    const rowAttrs: Record<string, unknown> = {};
    const hpt = rowHeightsPt?.[r];
    if (hpt != null) {
      rowAttrs.rowHeightPt = hpt;
      rowAttrs.rowHeightRule = 'min';
    }
    if (bucket.header && bucket.repeatFalse) rowAttrs.headerRepeat = false;
    rowsOut.push({
      type: 'tableRow',
      ...(Object.keys(rowAttrs).length > 0 ? { attrs: rowAttrs } : {}),
      content: rowCells,
    });
  }
  if (rowsOut.length === 0) return null;
  const nodeAttrs: Record<string, unknown> = {};
  if (tableWidth) nodeAttrs.tableWidth = tableWidth;
  if (tableAlign) nodeAttrs.tableAlign = tableAlign;
  if (indentPt != null && indentPt > 0) nodeAttrs.indentLeftPt = indentPt;
  return {
    node: {
      type: 'table',
      ...(Object.keys(nodeAttrs).length > 0 ? { attrs: nodeAttrs } : {}),
      content: rowsOut,
    },
    next: start + consumedLines,
  };
}
/**
 * 解析从 start 行起的嵌套列表（v0.1.8）：按缩进层级递归还原 listItem 内的子列表。
 * 同一缩进下标记变化（`-` ↔ `+`）视为另一个列表块，由主循环继续解析。
 */
function parseListBlock(lines: string[], start: number): { node: DocNode; next: number } | null {
  const first = /^(\s*)([-+])\s+(.*)$/.exec(lines[start]);
  if (!first) return null;
  const baseIndent = first[1].length;
  const marker = first[2];
  const type = marker === '-' ? 'bulletList' : 'orderedList';
  const items: DocNode[] = [];
  let i = start;
  while (i < lines.length) {
    const m = /^(\s*)([-+])\s+(.*)$/.exec(lines[i]);
    if (!m || m[1].length !== baseIndent || m[2] !== marker) break;
    const itemContent: DocNode[] = [
      { type: 'paragraph', content: parseInline(m[3]) },
    ];
    i += 1;
    while (i < lines.length) {
      const nm = /^(\s*)([-+])\s+/.exec(lines[i]);
      if (!nm || nm[1].length <= baseIndent) break;
      const nested = parseListBlock(lines, i);
      if (!nested) break;
      itemContent.push(nested.node);
      i = nested.next;
    }
    items.push({ type: 'listItem', content: itemContent });
  }
  return { node: { type, content: items }, next: i };
}

/** 外部 .typ 反解析为 TipTap 文档模型；无法建模的指令行保留为 verbatimBlock。 */
export function parseTypstToModel(source: string): {
  preamble: string[];
  doc: DocNode;
  unmodeledCount: number;
} {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const preamble: string[] = [];
  let idx = 0;
  // 收集开头连续的文档级设置与导入块（按括号配对整块收集，不能只收 `#set text(` 一行）；
  // 块间空行允许跳过；一旦遇到第一条正文行即停止，空行留给正文解析器忽略。
  while (idx < lines.length) {
    const line = lines[idx];
    if (line.trim() === '') {
      let next = idx + 1;
      while (next < lines.length && lines[next].trim() === '') next += 1;
      if (next < lines.length && PREAMBLE_START.test(lines[next])) {
        idx = next;
        continue;
      }
      break;
    }
    if (PREAMBLE_START.test(line)) {
      const end = scanBalancedBlock(lines, idx);
      preamble.push(...lines.slice(idx, end));
      idx = end;
      continue;
    }
    break;
  }
  const bodyLines = lines.slice(idx);
  const content: DocNode[] = [];
  let unmodeledCount = 0;
  let i = 0;
  let inFence = false;
  let fenceBuf: string[] = [];

  while (i < bodyLines.length) {
    const line = bodyLines[i];
    if (line.trim().startsWith('```')) {
      if (!inFence) {
        inFence = true;
        fenceBuf = [line];
      } else {
        fenceBuf.push(line);
        content.push({ type: 'verbatimBlock', attrs: { source: fenceBuf.join('\n') } });
        unmodeledCount += 1;
        inFence = false;
      }
      i += 1;
      continue;
    }
    if (inFence) {
      fenceBuf.push(line);
      i += 1;
      continue;
    }
    if (line.trim() === '') {
      i += 1;
      continue;
    }
    const heading = /^(={1,3})\s+(.*?)(?:\s+<([A-Za-z0-9_:-]+)>)?\s*$/.exec(line);
    if (heading) {
      content.push({
        type: 'heading',
        attrs: { level: heading[1].length },
        content: parseInline(heading[2]),
      });
      i += 1;
      // 参考文献块（基础）：一级标题「参考文献」后紧跟的「N. 条目」段落合并回 bibliographyBlock
      if (heading[1].length === 1 && heading[2].trim() === '参考文献') {
        const entries: string[] = [];
        let j = i;
        while (j < bodyLines.length) {
          if (bodyLines[j].trim() === '') { j += 1; continue; }
          const entry = /^\d+\.\s+(.*)$/.exec(bodyLines[j]);
          if (!entry) break;
          entries.push(unescapeTypstText(entry[1]));
          j += 1;
        }
        if (entries.length > 0) {
          content.push({ type: 'bibliographyBlock', attrs: { entries } });
          i = j;
        }
      }
      continue;
    }
    if (/^\s*[-+]\s+/.test(line)) {
      const listBlock = parseListBlock(bodyLines, i);
      if (listBlock) {
        content.push(listBlock.node);
        i = listBlock.next;
        continue;
      }
    }
    const table = parseTypstTable(bodyLines, i);
    if (table) {
      content.push(table.node);
      i = table.next;
      continue;
    }
    const figure = parseTypstFigure(line);
    if (figure) {
      content.push(figure);
      i += 1;
      continue;
    }
    const image = parseTypstImage(line);
    if (image) {
      content.push(image);
      i += 1;
      continue;
    }
    if (/^#outline\(/.test(line.trim())) {
      const inner = /^#outline\((.*)\)\s*$/.exec(line.trim())?.[1] ?? '';
      const attrs: Record<string, unknown> = {};
      const titleMatch = /title:\s*\[((?:\\.|[^\]])*)\]/.exec(inner);
      if (titleMatch) attrs.title = unescapeTypstText(titleMatch[1]);
      if (/title:\s*none/.test(inner)) attrs.hideTitle = true;
      const depthMatch = /depth:\s*(\d+)/.exec(inner);
      if (depthMatch) attrs.depth = Number(depthMatch[1]);
      const indentMatch = /indent:\s*([^,)]+)/.exec(inner);
      if (indentMatch) attrs.indent = indentMatch[1].trim();
      content.push({ type: 'tocBlock', attrs });
      i += 1;
      continue;
    }
    const textBox = parseTypstTextBox(line);
    if (textBox) {
      content.push(textBox);
      i += 1;
      continue;
    }
    if (line.trim() === '#pagebreak()') {
      content.push({ type: 'pageBreak' });
      i += 1;
      continue;
    }
    const soloMath = /^\$([^$\n]+)\$$/.exec(line.trim());
    if (soloMath) {
      content.push({ type: 'paragraph', content: [{ type: 'typstMath', attrs: { formula: soloMath[1] } }] });
      i += 1;
      continue;
    }
    // 无法建模的独立 Typst 指令 / 公式等：原样保留，不覆盖
    const isInlineish = (l: string) => INLINE_MARK_START.test(l) || INLINE_MATH_START.test(l) || INLINE_REF_START.test(l);
    if (/^\s*(#|\$|@)/.test(line) && !isInlineish(line)) {
      const buf = [line];
      i += 1;
      while (i < bodyLines.length && bodyLines[i].trim() !== '' && /^\s*(#|\$|@)/.test(bodyLines[i]) && !isInlineish(bodyLines[i])) {
        buf.push(bodyLines[i]);
        i += 1;
      }
      content.push({ type: 'verbatimBlock', attrs: { source: buf.join('\n') } });
      unmodeledCount += 1;
      continue;
    }
    const para = [line];
    i += 1;
    while (
      i < bodyLines.length &&
      bodyLines[i].trim() !== '' &&
      !isBodyBlockStart(bodyLines[i])
    ) {
      para.push(bodyLines[i]);
      i += 1;
    }
    content.push({ type: 'paragraph', content: parseInline(para.join('\n')) });
  }
  if (content.length === 0) {
    content.push({ type: 'paragraph' });
  }
  return { preamble, doc: { type: 'doc', content }, unmodeledCount };
}

/** 校验外部传入的 JSON 是否是结构合法的 TipTap doc（用于 state.json 恢复路径的防御）。 */
export function isValidDocModel(value: unknown): value is DocNode {
  if (!value || typeof value !== 'object') return false;
  const isNode = (n: unknown): boolean => {
    if (!n || typeof n !== 'object') return false;
    const node = n as Record<string, unknown>;
    if (typeof node.type !== 'string' || node.type.length === 0) return false;
    if (node.text !== undefined && typeof node.text !== 'string') return false;
    if (node.content !== undefined && !Array.isArray(node.content)) return false;
    if (node.marks !== undefined && !Array.isArray(node.marks)) return false;
    if (Array.isArray(node.content) && !node.content.every(isNode)) return false;
    return true;
  };
  const root = value as Record<string, unknown>;
  return root.type === 'doc' && Array.isArray(root.content) && root.content.every(isNode);
}

/**
 * 双路径打开的正文恢复：
 * 1) TypDoc 自己保存的 .typz：state.json 中带有完整 model 快照，直接精确恢复正文（fromState=true）；
 * 2) 外部 .typ 或没有 model 的旧 .typz：回退 parseTypstToModel 的 best-effort 反解析。
 * preamble 始终以 main.typ / .typ 源码为准（文档级配置不进正文画布）。
 */
export function restoreModelFromSidecar(
  source: string,
  sidecar: { model?: unknown } | null | undefined,
): { preamble: string[]; doc: DocNode; unmodeledCount: number; fromState: boolean } {
  const parsed = parseTypstToModel(source);
  const model = sidecar?.model;
  if (isValidDocModel(model)) {
    let cloned: DocNode = model;
    try {
      cloned = JSON.parse(JSON.stringify(model)) as DocNode;
    } catch {
      cloned = model;
    }
    return { preamble: parsed.preamble, doc: cloned, unmodeledCount: 0, fromState: true };
  }
  return { ...parsed, fromState: false };
}

/** 文档布局选项（v0.1.5 布局页签）：映射到 `#set page(...)` 与 `#set par(...)`。 */
export interface LayoutOptions {
  paper?: string;
  marginX?: number;
  marginY?: number;
  columns?: number;
  flipped?: boolean;
  firstLineIndentEm?: number;
  parSpacingEm?: number;
}

/** 将布局选项合并进 preamble：替换/插入 `#set page(...)` 与 `#set par(...)`，其余保留。 */
export function applyLayoutToPreamble(preamble: string[], options: LayoutOptions): string[] {
  const joined = preamble.join('\n');
  const mainPage = (preamble ?? []).find((l) => /^\s*#set page\(/.test(l) && !HF_LINE.test(l)) ?? '';
  const pageLine = /#set page\(([^\n]*)\)/.exec(mainPage)?.[1] ?? '';
  const paper = options.paper ?? (/paper:\s*"([^"]+)"/.exec(pageLine)?.[1] ?? 'a4');
  const pair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const detailedExisting = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const marginX = options.marginX ?? (pair ? Number(pair[1]) : detailedExisting ? (Number(detailedExisting[3]) + Number(detailedExisting[4])) / 2 : 2.5);
  const marginY = options.marginY ?? (pair ? Number(pair[2]) : detailedExisting ? (Number(detailedExisting[1]) + Number(detailedExisting[2])) / 2 : 2.5);
  // 快速布局只给了 X/Y 时保留页面设置对话框写入的四边独立页边距，避免静默丢失。
  const keepDetailed = Boolean(detailedExisting) && options.marginX === undefined && options.marginY === undefined;
  const marginExpr = keepDetailed && detailedExisting
    ? `margin: (top: ${detailedExisting[1]}cm, bottom: ${detailedExisting[2]}cm, left: ${detailedExisting[3]}cm, right: ${detailedExisting[4]}cm)`
    : `margin: (x: ${marginX}cm, y: ${marginY}cm)`;
  const columns = Math.max(1, Math.min(4, options.columns ?? Number(/columns:\s*(\d+)/.exec(pageLine)?.[1] ?? 1)));
  const flipped = options.flipped ?? /flipped:\s*true/.test(pageLine);
  const newPage =
    `#set page(paper: "${escapeTypstString(toTypstPaper(paper))}"` +
    (flipped ? ', flipped: true' : '') +
    (columns > 1 ? `, columns: ${columns}` : '') +
    `, ${marginExpr})`;

  const parLine = /#set par\(([^\n]*)\)/.exec(joined)?.[1] ?? '';
  const indentMatch = /first-line-indent:\s*\(\s*amount:\s*([\d.]+)em/.exec(parLine);
  const spacingMatch = /spacing:\s*([\d.]+)em/.exec(parLine);
  const indent = options.firstLineIndentEm ?? (indentMatch ? Number(indentMatch[1]) : 2);
  const spacing = options.parSpacingEm ?? (spacingMatch ? Number(spacingMatch[1]) : null);
  const newPar =
    '#set par(justify: true, first-line-indent: (amount: ' +
    `${indent}em, all: true)` +
    (spacing != null ? `, spacing: ${spacing}em` : '') +
    ')';

  const out: string[] = [];
  let replacedPage = false;
  let replacedPar = false;
  for (const line of preamble) {
    if (/^\s*#set page\(/.test(line) && !HF_LINE.test(line)) {
      if (!replacedPage) { out.push(newPage); replacedPage = true; }
      continue;
    }
    if (/^\s*#set par\(/.test(line)) {
      if (!replacedPar) { out.push(newPar); replacedPar = true; }
      continue;
    }
    out.push(line);
  }
  if (!replacedPage) out.push(newPage);
  if (!replacedPar) out.push(newPar);
  return out;
}

/** 文档主题预设（设计页签）：标题/链接强调色 + 可读性配色，写入 preamble 的 `#show` 规则。 */
export interface DesignPreset {
  id: string;
  label: string;
  headingColor: string;
  linkColor: string;
}

export const DESIGN_PRESETS: DesignPreset[] = [
  { id: 'classic', label: '经典蓝', headingColor: '#1f4e79', linkColor: '#2b579a' },
  { id: 'ink', label: '水墨', headingColor: '#1f1f1f', linkColor: '#4b5563' },
  { id: 'emerald', label: '松石绿', headingColor: '#0f5f52', linkColor: '#0d7a68' },
  { id: 'crimson', label: '朱砂', headingColor: '#8c1d1d', linkColor: '#b91c1c' },
  { id: 'violet', label: '紫藤', headingColor: '#4c1d95', linkColor: '#6d28d9' },
];

/** 应用文档主题预设：替换旧的 `#show heading:` / `#show link:` 行，保留其它 preamble。 */
export function applyDesignToPreamble(preamble: string[], presetId: string): string[] {
  const preset = DESIGN_PRESETS.find((p) => p.id === presetId) ?? DESIGN_PRESETS[0];
  const filtered = preamble.filter(
    (line) => !/^\s*#show heading:\s*set text\(fill:/.test(line) && !/^\s*#show link:\s*set text\(fill:/.test(line),
  );
  return [
    ...filtered,
    `#show heading: set text(fill: rgb("${preset.headingColor}"))`,
    `#show link: set text(fill: rgb("${preset.linkColor}"))`,
  ];
}

/** 从 preamble 识别当前文档主题预设 id（找不到时回退 classic）。 */
export function designFromPreamble(preamble: string[]): string {
  const joined = preamble.join('\n');
  const color = /#show heading:\s*set text\(fill:\s*rgb\("([^"]+)"\)\)/.exec(joined)?.[1];
  const found = DESIGN_PRESETS.find((p) => p.headingColor === color);
  return found?.id ?? 'classic';
}

/** 字号选项：中文号数 + pt 双模式。 */
export interface SizeOption {
  label: string;
  value: string;
  mode: 'zh' | 'pt';
  arg?: number;
  pt?: number;
}

export function buildSizeOptions(): SizeOption[] {
  const zh = ZIHAO_OPTIONS.map((o) => ({
    label: `${o.label}（${o.pt}pt）`,
    value: `zh:${o.arg}`,
    mode: 'zh' as const,
    arg: o.arg,
    pt: o.pt,
  }));
  const pts = [5, 5.5, 6.5, 7.5, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const ptOptions: SizeOption[] = pts
    .filter((pt) => !ZIHAO_OPTIONS.some((o) => o.pt === pt))
    .map((pt) => ({
      label: `${pt} pt`,
      value: `pt:${pt}`,
      mode: 'pt' as const,
      pt,
    }));
  return [...zh, ...ptOptions];
}

/* ============================================================================
 * v0.1.6：页眉页脚 / 页面设置 / 文本框 / 目录样式 / 样式定义（preamble 往返）
 * 统一约定：
 * - 可选偏好的精确往返用 Typst 合法语句 `#let typdoc-xxx = "<json>"`（隐藏 preamble，编译无害）；
 * - 实际排版效果必须落到真实的 `#set page(...)` 等 Typst 语句。
 * ========================================================================== */

/** 读取 `#let typdoc-xxx = "<json>"` 标记；无标记或解析失败返回 null。 */
export function readPreambleMarker(preamble: string[], name: string): unknown | null {
  const re = new RegExp(`^\\s*#let\\s+${name}\\s*=\\s*"((?:\\\\.|[^"])*)"\\s*$`);
  for (const line of preamble ?? []) {
    const m = re.exec(line);
    if (m) {
      try {
        return JSON.parse(unescapeTypstString(m[1]));
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** 写入/替换/删除 `#let typdoc-xxx = "<json>"` 标记行（value 为 null 时删除）。 */
export function setPreambleMarker(preamble: string[], name: string, value: unknown | null): string[] {
  const re = new RegExp(`^\\s*#let\\s+${name}\\s*=`);
  const filtered = (preamble ?? []).filter((l) => !re.test(l));
  if (value == null) return filtered;
  return [...filtered, `#let ${name} = "${escapeTypstString(JSON.stringify(value))}"`];
}

/* ---------- 纸张 ---------- */

export interface PaperSizeDef {
  id: string;
  label: string;
  /** Typst paper 名；null 表示自定义宽高 */
  typst: string | null;
  widthCm: number;
  heightCm: number;
}

export const PAPER_SIZES: PaperSizeDef[] = [
  { id: 'a4', label: 'A4（21 × 29.7 厘米）', typst: 'a4', widthCm: 21, heightCm: 29.7 },
  { id: 'a5', label: 'A5（14.8 × 21 厘米）', typst: 'a5', widthCm: 14.8, heightCm: 21 },
  { id: 'b5', label: 'B5（17.6 × 25 厘米）', typst: 'iso-b5', widthCm: 17.6, heightCm: 25 },
  { id: 'letter', label: 'Letter（21.59 × 27.94 厘米）', typst: 'us-letter', widthCm: 21.59, heightCm: 27.94 },
  { id: 'legal', label: 'Legal（21.59 × 35.56 厘米）', typst: 'us-legal', widthCm: 21.59, heightCm: 35.56 },
  { id: 'custom', label: '自定义大小', typst: null, widthCm: 21, heightCm: 29.7 },
];

/** 归一化纸张 id：兼容旧值 b5/letter/a4 与 Typst 名 iso-b5/us-letter/us-legal。 */
export function normalizePaperId(paper: unknown): string {
  const key = String(paper ?? '').trim().toLowerCase();
  if (key === 'iso-b5') return 'b5';
  if (key === 'us-letter') return 'letter';
  if (key === 'us-legal' || key === 'legal') return 'legal';
  if (key === 'a4' || key === 'a5' || key === 'b5' || key === 'letter') return key;
  return 'a4';
}

/* ---------- 文本框（映射 Typst #block 近似） ---------- */

export function serializeTextBox(node: DocNode): string {
  const text = String(node.attrs?.text ?? '').replace(/\r?\n/g, ' ');
  const vertical = Boolean(node.attrs?.vertical);
  // 竖排近似：Typst text 无稳健的 dir 参数，用 rotate(reflow: true) 旋转内容到竖排方向
  const body = vertical ? `#rotate(90deg, reflow: true)[${escapeTypstText(text)}]` : escapeTypstText(text);
  const height = vertical ? ', height: 5em' : '';
  return `#block(width: 100%${height}, inset: 8pt, stroke: 0.5pt + luma(150), radius: 2pt)[${body}]`;
}

const TEXTBOX_LINE = /^\s*#block\(width:\s*100%(?:,\s*height:\s*([\d.]+)em)?,\s*inset:\s*8pt,\s*stroke:\s*0\.5pt \+ luma\(150\),\s*radius:\s*2pt\)\[(.*)\]\s*$/;

export function parseTypstTextBox(line: string): DocNode | null {
  const m = TEXTBOX_LINE.exec(line);
  if (!m) return null;
  let inner = m[2];
  const rotated = /^#rotate\(90deg, reflow: true\)\[(.*)\]$/.exec(inner);
  const vertical = Boolean(rotated);
  if (rotated) inner = rotated[1];
  return { type: 'textBox', attrs: { text: unescapeTypstText(inner), vertical, preset: 'simple' } };
}

/* ---------- 页眉 / 页脚 ---------- */

export type HeaderFooterPreset = 'blank' | 'three-col' | 'border' | 'page-number';

export interface HeaderFooterOptions {
  preset: HeaderFooterPreset;
  /** 边线型预设的页眉文字 */
  headerText: string;
  /** 空白（三栏）页眉的左/中/右 */
  headerLeft: string;
  headerCenter: string;
  headerRight: string;
  /** 页脚左侧文字（配合页码使用） */
  footerText: string;
  /** 页脚居中显示「第 X 页 / 共 Y 页」（Typst context 计数器） */
  showPageNumber: boolean;
  firstPageDifferent: boolean;
  headerFirst: string;
  footerFirst: string;
  oddEvenDifferent: boolean;
  headerEven: string;
  footerEven: string;
  headerDistanceCm: number;
  footerDistanceCm: number;
}

export function defaultHeaderFooter(): HeaderFooterOptions {
  return {
    preset: 'blank',
    headerText: '',
    headerLeft: '',
    headerCenter: '',
    headerRight: '',
    footerText: '',
    showPageNumber: false,
    firstPageDifferent: false,
    headerFirst: '',
    footerFirst: '',
    oddEvenDifferent: false,
    headerEven: '',
    footerEven: '',
    headerDistanceCm: 1.25,
    footerDistanceCm: 1.25,
  };
}

const HF_MARKER = 'typdoc-hf';
const HF_LINE = /^\s*#set page\(header:/;

function hfEscape(value: string): string {
  return escapeTypstText(value.replace(/\r?\n/g, ' ').trim());
}

function hfThreeCol(left: string, center: string, right: string): string {
  return `grid(columns: (1fr, 1fr, 1fr), align(left)[${hfEscape(left)}], align(center)[${hfEscape(center)}], align(right)[${hfEscape(right)}])`;
}

function hfHeaderNormal(o: HeaderFooterOptions): string {
  if (o.preset === 'three-col') return hfThreeCol(o.headerLeft, o.headerCenter, o.headerRight);
  if (o.preset === 'border') {
    return `block(width: 100%, stroke: (bottom: 0.5pt + luma(150)), inset: (bottom: 4pt))[${hfEscape(o.headerText)}]`;
  }
  return `[${hfEscape(o.headerText)}]`;
}

function hfPageNumber(): string {
  return '第 #counter(page).display() 页 / 共 #counter(page).final().first() 页';
}

function hfFooterNormal(o: HeaderFooterOptions): string {
  const text = o.footerText.trim();
  const pageNo = o.showPageNumber || o.preset === 'page-number';
  if (!text && !pageNo) return '[]';
  if (pageNo && text) return `context [${hfEscape(text)}　${hfPageNumber()}]`;
  if (pageNo) return `context [${hfPageNumber()}]`;
  return `[${hfEscape(text)}]`;
}

function hfHasContent(o: HeaderFooterOptions): boolean {
  return Boolean(
    o.headerText.trim() || o.headerLeft.trim() || o.headerCenter.trim() || o.headerRight.trim() ||
    o.footerText.trim() || o.showPageNumber || o.preset === 'page-number' ||
    o.firstPageDifferent || o.oddEvenDifferent,
  );
}

function wrapBranch(expr: string): string {
  // Typst 的 if/else 分支为代码表达式时必须用 { ... } 包裹（如 grid(...)/block(...)），内容块 [...] 可直接用。
  const e = expr.replace(/^context\s+/, '').trim();
  return e.startsWith('[') ? e : `{ ${e} }`;
}

/** 生成 `#set page(header: ..., footer: ..., header-ascent: ..., footer-descent: ...)` 单行语句。 */
export function buildHeaderFooterTypst(o: HeaderFooterOptions): string {
  const header = hfHeaderNormal(o);
  const footer = hfFooterNormal(o);
  let headerExpr = header;
  let footerExpr = footer;
  if (o.firstPageDifferent && o.oddEvenDifferent) {
    headerExpr =
      `context { let n = counter(page).get().first(); if n == 1 [${hfEscape(o.headerFirst)}] else if calc.odd(n) ${wrapBranch(header)} else [${hfEscape(o.headerEven)}] }`;
    footerExpr =
      `context { let n = counter(page).get().first(); if n == 1 [${hfEscape(o.footerFirst)}] else if calc.odd(n) ${wrapBranch(footer)} else [${hfEscape(o.footerEven)}] }`;
  } else if (o.firstPageDifferent) {
    headerExpr = `context { if counter(page).get().first() == 1 [${hfEscape(o.headerFirst)}] else ${wrapBranch(header)} }`;
    footerExpr = `context { if counter(page).get().first() == 1 [${hfEscape(o.footerFirst)}] else ${wrapBranch(footer)} }`;
  } else if (o.oddEvenDifferent) {
    headerExpr = `context { if calc.odd(counter(page).get().first()) ${wrapBranch(header)} else [${hfEscape(o.headerEven)}] }`;
    footerExpr = `context { if calc.odd(counter(page).get().first()) ${wrapBranch(footer)} else [${hfEscape(o.footerEven)}] }`;
  }
  return (
    `#set page(header: ${headerExpr}, footer: ${footerExpr}, ` +
    `header-ascent: ${o.headerDistanceCm}cm, footer-descent: ${o.footerDistanceCm}cm)`
  );
}

/** 应用页眉页脚：替换旧的托管行并写入选项标记；全部为空时移除。 */
export function applyHeaderFooterToPreamble(preamble: string[], options: HeaderFooterOptions): string[] {
  const cleaned = (preamble ?? []).filter((l) => !HF_LINE.test(l));
  const withMarker = setPreambleMarker(cleaned, HF_MARKER, options);
  if (!hfHasContent(options)) return withMarker;
  return [...withMarker, buildHeaderFooterTypst(options)];
}

/** 从 preamble 读取页眉页脚选项：优先选项标记，其次按托管行做基础推断。 */
export function parseHeaderFooterFromPreamble(preamble: string[]): HeaderFooterOptions {
  const base = defaultHeaderFooter();
  const marker = readPreambleMarker(preamble, HF_MARKER);
  if (marker && typeof marker === 'object') {
    return { ...base, ...(marker as Partial<HeaderFooterOptions>) };
  }
  const line = (preamble ?? []).find((l) => HF_LINE.test(l));
  if (!line) return base;
  const next: HeaderFooterOptions = {
    ...base,
    showPageNumber: line.includes('counter(page)'),
    firstPageDifferent: line.includes('== 1'),
    oddEvenDifferent: line.includes('calc.odd'),
  };
  if (line.includes('grid(columns: (1fr, 1fr, 1fr)')) {
    next.preset = 'three-col';
    next.headerLeft = /align\(left\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
    next.headerCenter = /align\(center\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
    next.headerRight = /align\(right\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
  } else if (line.includes('stroke: (bottom:')) {
    next.preset = 'border';
    next.headerText = /block\([^)]*\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
  }
  return next;
}

/* ---------- 页面设置（四页签） ---------- */

export type GutterPosition = 'left' | 'right' | 'top' | 'bottom';

export interface PageSetupOptions {
  paper: string;
  customWidthCm: number;
  customHeightCm: number;
  orientation: 'portrait' | 'landscape';
  marginTopCm: number;
  marginBottomCm: number;
  marginLeftCm: number;
  marginRightCm: number;
  gutterCm: number;
  gutterPosition: GutterPosition;
  columns: number;
  /* 以下为 Typst 无直接对应的偏好项：保存并提示，不假装强制生效 */
  sectionStart: 'new-page' | 'continuous' | 'odd-page' | 'even-page';
  cancelEndnotes: boolean;
  verticalAlign: 'top' | 'center' | 'bottom';
  lineNumbers: boolean;
  pageBorders: boolean;
  textDirection: 'horizontal' | 'vertical';
  gridType: 'none' | 'lines-only' | 'lines-and-chars' | 'snap-to-chars';
  linesPerPage: number;
  charsPerLine: number;
  gridLinePitchCm: number;
  charPitchCm: number;
  charSpacePx: number;
  lineSpacePx: number;
  drawingGridHorizontalCm: number;
  drawingGridVerticalCm: number;
}

export function defaultPageSetup(): PageSetupOptions {
  return {
    paper: 'a4',
    customWidthCm: 21,
    customHeightCm: 29.7,
    orientation: 'portrait',
    marginTopCm: 2.54,
    marginBottomCm: 2.54,
    marginLeftCm: 3.18,
    marginRightCm: 3.18,
    gutterCm: 0,
    gutterPosition: 'left',
    columns: 1,
    sectionStart: 'new-page',
    cancelEndnotes: false,
    verticalAlign: 'top',
    lineNumbers: false,
    pageBorders: false,
    textDirection: 'horizontal',
    gridType: 'none',
    linesPerPage: 42,
    charsPerLine: 39,
    gridLinePitchCm: 0.6,
    charPitchCm: 0.5,
    charSpacePx: 0,
    lineSpacePx: 0,
    drawingGridHorizontalCm: 1,
    drawingGridVerticalCm: 1,
  };
}

const PAGE_SETUP_MARKER = 'typdoc-page-setup';

function fmtCm(value: number): string {
  const n = Number.isFinite(value) ? Math.max(0, value) : 0;
  return String(Math.round(n * 100) / 100);
}

/** 测算含装订线的有效页边距（Typst 无装订线概念，折算进对应侧边距）。 */
export function effectiveMargins(setup: PageSetupOptions): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} {
  const g = Math.max(0, Number(setup.gutterCm) || 0);
  return {
    top: Math.max(0, setup.marginTopCm) + (setup.gutterPosition === 'top' ? g : 0),
    bottom: Math.max(0, setup.marginBottomCm) + (setup.gutterPosition === 'bottom' ? g : 0),
    left: Math.max(0, setup.marginLeftCm) + (setup.gutterPosition === 'left' ? g : 0),
    right: Math.max(0, setup.marginRightCm) + (setup.gutterPosition === 'right' ? g : 0),
  };
}

/** 页面设置 → 生效的 Typst `#set page(...)` 行（纸张/方向/栏数/四边页边距）。 */
export function buildPageSetupTypst(setup: PageSetupOptions): string {
  const size = PAPER_SIZES.find((p) => p.id === setup.paper) ?? PAPER_SIZES[0];
  const m = effectiveMargins(setup);
  let sizePart: string;
  if (setup.paper === 'custom' || !size.typst) {
    sizePart = `width: ${fmtCm(setup.customWidthCm)}cm, height: ${fmtCm(setup.customHeightCm)}cm`;
  } else {
    sizePart = `paper: "${size.typst}"`;
  }
  const landscape = setup.orientation === 'landscape';
  const columns = Math.max(1, Math.min(4, Math.floor(setup.columns) || 1));
  return (
    `#set page(${sizePart}` +
    (landscape ? ', flipped: true' : '') +
    (columns > 1 ? `, columns: ${columns}` : '') +
    `, margin: (top: ${fmtCm(m.top)}cm, bottom: ${fmtCm(m.bottom)}cm, left: ${fmtCm(m.left)}cm, right: ${fmtCm(m.right)}cm))`
  );
}

/** 应用页面设置：替换主 `#set page(...)` 行（保留页眉页脚托管行），写入偏好标记。 */
export function applyPageSetupToPreamble(preamble: string[], setup: PageSetupOptions): string[] {
  const out: string[] = [];
  let replaced = false;
  for (const line of preamble ?? []) {
    if (/^\s*#set page\(/.test(line) && !HF_LINE.test(line)) {
      if (!replaced) {
        out.push(buildPageSetupTypst(setup));
        replaced = true;
      }
      continue;
    }
    out.push(line);
  }
  if (!replaced) out.unshift(buildPageSetupTypst(setup));
  return setPreambleMarker(out, PAGE_SETUP_MARKER, setup);
}

/** 解析页面设置：以标记为底，叠加主 `#set page(...)` 行的真实值（外部修改以源码为准）。 */
export function parsePageSetupFromPreamble(preamble: string[]): PageSetupOptions {
  const base = defaultPageSetup();
  const marker = readPreambleMarker(preamble, PAGE_SETUP_MARKER);
  const hasMarker = Boolean(marker && typeof marker === 'object');
  const merged: PageSetupOptions = hasMarker
    ? { ...base, ...(marker as Partial<PageSetupOptions>) }
    : base;
  const joined = (preamble ?? []).filter((l) => !HF_LINE.test(l)).join('\n');
  const pageLine = /#set page\(([^\n]*)\)/.exec(joined)?.[1] ?? '';
  if (!pageLine) return merged;
  const paper = /paper:\s*"([^"]+)"/.exec(pageLine)?.[1];
  const widthCm = /width:\s*([\d.]+)cm/.exec(pageLine)?.[1];
  const heightCm = /height:\s*([\d.]+)cm/.exec(pageLine)?.[1];
  if (paper) merged.paper = normalizePaperId(paper);
  else if (widthCm && heightCm) {
    merged.paper = 'custom';
    merged.customWidthCm = Number(widthCm);
    merged.customHeightCm = Number(heightCm);
  }
  merged.orientation = /flipped:\s*true/.test(pageLine) ? 'landscape' : 'portrait';
  const col = /columns:\s*(\d+)/.exec(pageLine)?.[1];
  if (col) merged.columns = Math.max(1, Math.min(4, Number(col)));
  const detailed = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  if (detailed) {
    const fromLine = {
      top: Number(detailed[1]),
      bottom: Number(detailed[2]),
      left: Number(detailed[3]),
      right: Number(detailed[4]),
    };
    if (hasMarker) {
      // 标记里保存的是不含装订线的原始边距；若源码页边距仍等于「原始+装订线」的折算值则保留原始边距，
      // 否则说明 page 行被外部改写，以源码为准。
      const eff = effectiveMargins(merged);
      const same =
        Math.abs(eff.top - fromLine.top) < 0.011 &&
        Math.abs(eff.bottom - fromLine.bottom) < 0.011 &&
        Math.abs(eff.left - fromLine.left) < 0.011 &&
        Math.abs(eff.right - fromLine.right) < 0.011;
      if (!same) {
        merged.gutterCm = 0;
        merged.marginTopCm = fromLine.top;
        merged.marginBottomCm = fromLine.bottom;
        merged.marginLeftCm = fromLine.left;
        merged.marginRightCm = fromLine.right;
      }
    } else {
      merged.marginTopCm = fromLine.top;
      merged.marginBottomCm = fromLine.bottom;
      merged.marginLeftCm = fromLine.left;
      merged.marginRightCm = fromLine.right;
    }
  } else {
    const pair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
    const single = /margin:\s*([\d.]+)cm/.exec(pageLine);
    const mx = pair ? Number(pair[1]) : single ? Number(single[1]) : null;
    const my = pair ? Number(pair[2]) : single ? Number(single[1]) : null;
    if (mx != null && my != null) {
      merged.marginLeftCm = mx;
      merged.marginRightCm = mx;
      merged.marginTopCm = my;
      merged.marginBottomCm = my;
    }
  }
  return merged;
}

/** 由文档页面设置生成新建文档默认配置补丁（设为默认值）。 */
export function pageSetupToSettingsPatch(setup: PageSetupOptions): {
  paper: 'a4' | 'b5' | 'letter';
  marginX: number;
  marginY: number;
} {
  const id = normalizePaperId(setup.paper);
  const paper: 'a4' | 'b5' | 'letter' = id === 'b5' ? 'b5' : id === 'letter' ? 'letter' : 'a4';
  return {
    paper,
    marginX: Math.round(((setup.marginLeftCm + setup.marginRightCm) / 2) * 100) / 100,
    marginY: Math.round(((setup.marginTopCm + setup.marginBottomCm) / 2) * 100) / 100,
  };
}

/* ---------- 自定义样式定义（#let typdoc-styles = "<json>"） ---------- */

const STYLES_MARKER = 'typdoc-styles';

export interface SerializedStyleDef {
  id: string;
  label: string;
  group: string;
  kind: 'paragraph' | 'character' | 'block';
  headingLevel?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  sizePt?: number;
}

export function applyStyleDefsToPreamble(preamble: string[], defs: SerializedStyleDef[]): string[] {
  return setPreambleMarker(preamble, STYLES_MARKER, defs.length > 0 ? defs : null);
}

export function parseStyleDefsFromPreamble(preamble: string[]): SerializedStyleDef[] {
  const marker = readPreambleMarker(preamble, STYLES_MARKER);
  if (!Array.isArray(marker)) return [];
  return marker.filter(
    (d): d is SerializedStyleDef =>
      Boolean(d) && typeof d === 'object' && typeof (d as SerializedStyleDef).id === 'string' &&
      typeof (d as SerializedStyleDef).label === 'string',
  );
}
