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
