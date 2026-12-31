import { ZIHAO_OPTIONS } from '../services/defaults';
import { CANONICAL_FALLBACK_CHAIN, resolveFontChain, resolveFontFamily } from '../services/fonts';
import type { Settings } from '../services/types';

/** TipTap JSON 的轻量类型定义，避免依赖 ProseMirror 的内部类型。 */
export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

function escapeTypstText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\*/g, '\\*')
    .replace(/_/g, '\\_')
    .replace(/#/g, '\\#')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/@/g, '\\@');
}

function escapeTypstString(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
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
    `#set page(paper: "${settings.paper}", margin: (x: ${settings.marginX}cm, y: ${settings.marginY}cm))`,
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

export function serializeInline(node: DocNode): string {
  if (node.type === 'text') {
    // 未决插入修订不写入正式 .typ；未决删除的文本仍按原文保留，接受删除后才移除。
    if ((node.marks ?? []).some((m) => m.type === 'typdocSuggestion' && m.attrs?.kind === 'insert')) {
      return '';
    }
    let out = escapeTypstText(node.text ?? '');
    for (const mark of node.marks ?? []) {
      const attrs = mark.attrs ?? {};
      switch (mark.type) {
        case 'bold':
          out = `*${out}*`;
          break;
        case 'italic':
          out = `_${out}_`;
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
          // @tiptap/extension-text-style 与 @tiptap/extension-color 的统一属性载体
          const color = typeof attrs.color === 'string' ? attrs.color : null;
          const font = typeof attrs.fontFamily === 'string' ? attrs.fontFamily : null;
          const fontSize = typeof attrs.fontSize === 'string' ? attrs.fontSize : null;
          const zhArg = typeof attrs.zhArg === 'number' ? attrs.zhArg : null;
          let prefix = '#text(';
          const pieces: string[] = [];
          if (font) pieces.push(`font: "${escapeTypstString(font)}"`);
          if (zhArg != null) pieces.push(`size: zh(${zhArg})`);
          else if (fontSize) pieces.push(`size: ${escapeTypstString(fontSize)}`);
          if (color) pieces.push(`fill: rgb("${escapeTypstString(color)}")`);
          if (pieces.length > 0) {
            prefix += pieces.join(', ') + ')';
            out = `${prefix}[${out}]`;
          }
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
  if (node.type === 'hardBreak') return ' \\ \n';
  if (node.type === 'image') {
    const rel = String(node.attrs?.relPath ?? node.attrs?.src ?? '');
    return rel ? `#image("${escapeTypstString(rel)}")` : '';
  }
  if (node.type === 'textStyle' || node.type === 'verbatimInline') {
    return node.text ?? '';
  }
  return (node.content ?? []).map(serializeInline).join('');
}

function serializeBlock(node: DocNode): string {
  switch (node.type) {
    case 'paragraph':
      return serializeInline({ type: 'paragraph', content: node.content });
    case 'heading': {
      const level = Number(node.attrs?.level ?? 1);
      return `${'='.repeat(Math.max(1, Math.min(3, level)))} ${serializeInline({
        type: 'heading',
        content: node.content,
      })}`;
    }
    case 'blockquote':
      return `#quote[${(node.content ?? []).map(serializeBlock).join('\n\n')}]`;
    case 'bulletList':
      return (node.content ?? [])
        .map((li) =>
          (li.content ?? [])
            .map((p) => `- ${serializeInline({ type: 'paragraph', content: p.content })}`)
            .join('\n'),
        )
        .join('\n');
    case 'orderedList':
      return (node.content ?? [])
        .map((li) =>
          (li.content ?? [])
            .map((p) => `+ ${serializeInline({ type: 'paragraph', content: p.content })}`)
            .join('\n'),
        )
        .join('\n');
    case 'codeBlock':
      return '```\n' + (node.content ?? []).map((c) => c.text ?? '').join('') + '\n```';
    case 'image':
      return serializeInline(node);
    case 'table': {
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
    case 'verbatimBlock':
      return String(node.attrs?.source ?? '');
    case 'horizontalRule':
      return '#line()';
    default:
      return (node.content ?? []).map(serializeBlock).join('\n\n');
  }
}

/** 文档模型（preamble + TipTap JSON 正文）→ 干净可编译的 .typ 源码。 */
export function serializeModelToTypst(preamble: string[], doc: DocNode): string {
  const body = (doc.content ?? []).map(serializeBlock).filter((s) => s.trim().length > 0);
  return [...preamble, '', body.join('\n\n'), ''].join('\n');
}

/** 解析行内 Typst 标记；无法建模的片段按原样保留在文本中。 */
function parseInline(raw: string): DocNode[] {
  const nodes: DocNode[] = [];
  let buffer = '';
  let i = 0;
  const flush = () => {
    if (buffer) {
      nodes.push({ type: 'text', text: buffer });
      buffer = '';
    }
  };
  const wrap = (text: string, mark: { type: string; attrs?: Record<string, unknown> }) => {
    if (!text) return;
    nodes.push({ type: 'text', text, marks: [mark] });
  };

  while (i < raw.length) {
    const rest = raw.slice(i);
    // #link("url")[text]
    const link = /^#link\("([^"]*)"\)\[([^\]]*)\]/.exec(rest);
    if (link) {
      flush();
      wrap(link[2], { type: 'link', attrs: { href: link[1] } });
      i += link[0].length;
      continue;
    }
    // #strike[...] / #underline[...] / #highlight[...]
    const fnMark = /^#(strike|underline|highlight)\[([^\]]*)\]/.exec(rest);
    if (fnMark) {
      flush();
      wrap(fnMark[2], { type: fnMark[1] });
      i += fnMark[0].length;
      continue;
    }
    // #text(fill: rgb("#..."))[text] 或 #text(font: "...", size: ...)[text]
    const textFn = /^#text\(([^)]*)\)\[([^\]]*)\]/.exec(rest);
    if (textFn) {
      flush();
      const attrs = textFn[1];
      const body = textFn[2];
      const color = /fill:\s*rgb\("([^"]+)"\)/.exec(attrs);
      const font = /font:\s*"([^"]+)"/.exec(attrs);
      const pt = /size:\s*([\d.]+)pt/.exec(attrs);
      const zhArg = /size:\s*zh\(([\d.]+)\)/.exec(attrs);
      const marks: { type: string; attrs?: Record<string, unknown> }[] = [];
      if (color) marks.push({ type: 'color', attrs: { color: color[1] } });
      if (font) marks.push({ type: 'fontFamily', attrs: { font: font[1] } });
      if (pt) marks.push({ type: 'fontSize', attrs: { pt: Number(pt[1]) } });
      else if (zhArg) marks.push({ type: 'fontSize', attrs: { zhArg: Number(zhArg[1]) } });
      nodes.push({ type: 'text', text: body, marks });
      i += textFn[0].length;
      continue;
    }
    // *strong* / _em_
    const strong = /^\*([^*]+)\*/.exec(rest);
    if (strong) {
      flush();
      wrap(strong[1], { type: 'bold' });
      i += strong[0].length;
      continue;
    }
    const em = /^_([^_]+)_/.exec(rest);
    if (em) {
      flush();
      wrap(em[1], { type: 'italic' });
      i += em[0].length;
      continue;
    }
    buffer += raw[i];
    i += 1;
  }
  flush();
  return nodes.length > 0 ? nodes : [{ type: 'text', text: '' }];
}

const PREAMBLE_LINE = /^\s*#(import|set|let|show|show:\s)/;
const IMAGE_LINE = /^\s*#image\(\s*"([^"]+)"\s*(?:,[^\n]*)?\)\s*$/;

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
  return { type: 'image', attrs: { relPath, src: relPath } };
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
 * 仅反解析 TypDoc 自己生成的简单 `#table(columns: N, [..], ...)`；
 * 外部复杂表格（含函数、计算的列宽、合并单元格等）返回 null 并由 verbatimBlock 原样保留。
 */
function parseTypstTable(lines: string[], start: number): { node: DocNode; next: number } | null {
  const first = lines[start].trim();
  if (!/^#table\(\s*$/.test(first) && !/^#table\(/.test(first)) return null;
  // 简单表（columns 为整数、单元格为 [...]）从 #table( 起逐字符配对括号；
  // 一旦出现 table.header / table.cell / 列宽数组 / 函数计算，立即放弃并降级为 verbatimBlock。
  const joined = lines.slice(start, start + 500).join('\n');
  let pos = joined.indexOf('#table(');
  if (pos !== 0) return null;
  pos += '#table('.length;
  let parenDepth = 1;
  let end = pos;
  while (end < joined.length && parenDepth > 0) {
    const c = joined[end];
    if (c === '\\') { end += 2; continue; }
    if (c === '"') {
      end += 1;
      while (end < joined.length && joined[end] !== '"') {
        if (joined[end] === '\\') end += 1;
        end += 1;
      }
      end += 1;
      continue;
    }
    if (c === '(') parenDepth += 1;
    else if (c === ')') parenDepth -= 1;
    end += 1;
  }
  if (parenDepth !== 0) return null;
  const tailOfLastLine = joined.slice(end + 1).split('\n')[0].trim();
  if (tailOfLastLine.length > 0) return null;
  const body = joined.slice(pos, end - 1);
  const header = /^\s*columns:\s*(\d+)\s*,/.exec(body);
  if (!header) return null;
  const cols = Number(header[1]);
  if (!Number.isInteger(cols) || cols < 1 || cols > 30) return null;
  let p = header[0].length;
  const cells: string[] = [];
  while (p < body.length) {
    const ch = body[p];
    if (ch === ' ' || ch === '\n' || ch === '\t' || ch === ',') {
      p += 1;
      continue;
    }
    if (ch !== '[') return null;
    p += 1;
    let cellDepth = 1;
    let inner = '';
    while (p < body.length && cellDepth > 0) {
      const c = body[p];
      if (c === '\\' && p + 1 < body.length) {
        inner += c + body[p + 1];
        p += 2;
        continue;
      }
      if (c === '[') cellDepth += 1;
      else if (c === ']') {
        cellDepth -= 1;
        if (cellDepth === 0) {
          p += 1;
          break;
        }
      }
      inner += c;
      p += 1;
    }
    if (cellDepth !== 0) return null;
    cells.push(inner);
  }
  if (cells.length === 0 || cells.length % cols !== 0) return null;
  const consumedLines = joined.slice(0, end).split('\n').length;
  const rows: DocNode[] = [];
  for (let r = 0; r < cells.length / cols; r += 1) {
    const rowCells: DocNode[] = [];
    for (let c = 0; c < cols; c += 1) {
      const text = cells[r * cols + c];
      rowCells.push({
        type: r === 0 ? 'tableHeader' : 'tableCell',
        content: [{ type: 'paragraph', content: parseInline(text) }],
      });
    }
    rows.push({ type: 'tableRow', content: rowCells });
  }
  return { node: { type: 'table', content: rows }, next: start + consumedLines };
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
  // 收集开头连续的文档级设置与导入；空行允许穿插
  while (idx < lines.length) {
    const line = lines[idx];
    if (line.trim() === '') {
      idx += 1;
      continue;
    }
    if (PREAMBLE_LINE.test(line)) {
      preamble.push(line);
      idx += 1;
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
    const heading = /^(={1,3})\s+(.*)$/.exec(line);
    if (heading) {
      content.push({
        type: 'heading',
        attrs: { level: heading[1].length },
        content: parseInline(heading[2]),
      });
      i += 1;
      continue;
    }
    const bullet = /^-\s+(.*)$/.exec(line);
    const ordered = /^\+\s+(.*)$/.exec(line);
    if (bullet || ordered) {
      const listType = bullet ? 'bulletList' : 'orderedList';
      const items: DocNode[] = [];
      const re = bullet ? /^-\s+(.*)$/ : /^\+\s+(.*)$/;
      while (i < bodyLines.length && re.test(bodyLines[i])) {
        const m = re.exec(bodyLines[i])!;
        items.push({
          type: 'listItem',
          content: [{ type: 'paragraph', content: parseInline(m[1]) }],
        });
        i += 1;
      }
      content.push({ type: listType, content: items });
      continue;
    }
    const table = parseTypstTable(bodyLines, i);
    if (table) {
      content.push(table.node);
      i = table.next;
      continue;
    }
    const image = parseTypstImage(line);
    if (image) {
      content.push(image);
      i += 1;
      continue;
    }
    // 无法建模的独立 Typst 指令 / 公式等：原样保留，不覆盖
    if (/^\s*(#|\$|@)/.test(line)) {
      const buf = [line];
      i += 1;
      while (i < bodyLines.length && bodyLines[i].trim() !== '' && /^\s*(#|\$|@)/.test(bodyLines[i])) {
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
      !/^(={1,3}\s|-\s|\+\s|#|\$|```)/.test(bodyLines[i])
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
