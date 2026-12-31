/**
 * 样式系统（v0.1.6）：内置样式目录 + 自定义样式（序列化到 preamble 的 `#let typdoc-styles`）+ 应用到编辑器。
 * 为后续「样式包 / 模板模块」预留 StyleDef 结构与 StylePack 接口。
 */
import type { Editor } from '@tiptap/core';
import { parseStyleDefsFromPreamble } from './typstModel';
import type { SerializedStyleDef } from './typstModel';

export type StyleGroup = 'main' | 'emphasis' | 'reference';
export type StyleBlock = 'blockquote' | 'bulletList';

export interface StyleDef {
  id: string;
  label: string;
  group: StyleGroup;
  kind: 'paragraph' | 'character' | 'block';
  /** paragraph：映射到标题级别；无则表示正文段落 */
  headingLevel?: number;
  /** block：映射到引用 / 项目符号列表 */
  block?: StyleBlock;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  sizePt?: number;
  /** 中文描述（菜单/对话框提示） */
  description?: string;
  /** 内置样式不可删除 */
  builtin?: boolean;
}

/** 后续样式包/模板模块的数据结构占位：一个样式包 = 元信息 + 样式定义列表。 */
export interface StylePack {
  id: string;
  name: string;
  version: string;
  styles: StyleDef[];
}

export const BUILTIN_STYLES: StyleDef[] = [
  // 主行（样式库预览块）
  { id: 'body', label: '正文', group: 'main', kind: 'paragraph', builtin: true, description: '普通正文段落（清除字符样式）' },
  { id: 'no-spacing', label: '无间隔', group: 'main', kind: 'paragraph', builtin: true, description: '正文段落；段距由文档段落设置控制（无间隔不追加段距）' },
  { id: 'h1', label: '标题 1', group: 'main', kind: 'paragraph', headingLevel: 1, builtin: true, description: '一级标题（Typst =）' },
  { id: 'h2', label: '标题 2', group: 'main', kind: 'paragraph', headingLevel: 2, builtin: true, description: '二级标题（Typst ==）' },
  { id: 'title', label: '标题', group: 'main', kind: 'character', bold: true, sizePt: 22, builtin: true, description: '文档标题（整段加粗 + 22pt）' },
  { id: 'subtitle', label: '副标题', group: 'main', kind: 'character', italic: true, color: '#5b677c', sizePt: 14, builtin: true, description: '副标题（14pt 斜体灰蓝）' },
  // 展开菜单：强调
  { id: 'subtle-emphasis', label: '不明显强调', group: 'emphasis', kind: 'character', italic: true, color: '#4b5563', builtin: true },
  { id: 'emphasis', label: '强调', group: 'emphasis', kind: 'character', italic: true, builtin: true },
  { id: 'intense-emphasis', label: '明显强调', group: 'emphasis', kind: 'character', bold: true, italic: true, builtin: true },
  { id: 'strong-point', label: '要点', group: 'emphasis', kind: 'character', bold: true, color: '#1f4e79', builtin: true },
  { id: 'quote', label: '引用', group: 'emphasis', kind: 'character', italic: true, color: '#6b7280', builtin: true },
  { id: 'intense-quote', label: '明显引用', group: 'emphasis', kind: 'block', block: 'blockquote', builtin: true, description: '整段映射为 Typst #quote' },
  // 展开菜单：参考
  { id: 'subtle-reference', label: '不明显参考', group: 'reference', kind: 'character', sizePt: 9, color: '#6b7280', builtin: true },
  { id: 'intense-reference', label: '明显参考', group: 'reference', kind: 'character', bold: true, underline: true, color: '#8c1d1d', builtin: true },
  { id: 'book-title', label: '书籍标题', group: 'reference', kind: 'character', italic: true, color: '#1f4e79', builtin: true },
  { id: 'list-paragraph', label: '列表段落', group: 'reference', kind: 'block', block: 'bulletList', builtin: true, description: '切换项目符号列表' },
];

/** 样式库主行展示的 6 个样式（按 Word 截图顺序）。 */
export const MAIN_STYLE_IDS = ['body', 'no-spacing', 'h1', 'h2', 'title', 'subtitle'];

export const STYLE_GROUP_LABELS: { key: StyleGroup; label: string }[] = [
  { key: 'main', label: '段落与标题' },
  { key: 'emphasis', label: '强调与引用' },
  { key: 'reference', label: '参考与列表' },
];

export function parseCustomStyles(preamble: string[]): StyleDef[] {
  const raw: SerializedStyleDef[] = parseStyleDefsFromPreamble(preamble);
  return raw
    .filter((d) => /^[A-Za-z0-9_-]+$/.test(d.id) && !BUILTIN_STYLES.some((b) => b.id === d.id))
    .map((d) => ({
      id: d.id,
      label: d.label,
      group: (d.group === 'main' || d.group === 'emphasis' || d.group === 'reference' ? d.group : 'emphasis') as StyleGroup,
      kind: d.kind === 'paragraph' || d.kind === 'block' ? d.kind : 'character',
      headingLevel: typeof d.headingLevel === 'number' ? d.headingLevel : undefined,
      bold: Boolean(d.bold),
      italic: Boolean(d.italic),
      underline: Boolean(d.underline),
      color: typeof d.color === 'string' ? d.color : undefined,
      sizePt: typeof d.sizePt === 'number' ? d.sizePt : undefined,
      builtin: false,
    }));
}

export function serializeCustomStyles(styles: StyleDef[]): SerializedStyleDef[] {
  return styles
    .filter((s) => !s.builtin)
    .map((s) => ({
      id: s.id,
      label: s.label,
      group: s.group,
      kind: s.kind,
      ...(s.headingLevel ? { headingLevel: s.headingLevel } : {}),
      ...(s.bold ? { bold: true } : {}),
      ...(s.italic ? { italic: true } : {}),
      ...(s.underline ? { underline: true } : {}),
      ...(s.color ? { color: s.color } : {}),
      ...(s.sizePt ? { sizePt: s.sizePt } : {}),
    }));
}

export function allStyles(custom: StyleDef[]): StyleDef[] {
  return [...BUILTIN_STYLES, ...custom];
}

export function findStyle(id: string, custom: StyleDef[]): StyleDef | undefined {
  return allStyles(custom).find((s) => s.id === id);
}

/** 为选区/当前段落计算待应用的字符范围：光标时覆盖整段文字。 */
export function selectionTextRange(editor: Editor): { from: number; to: number } {
  const { from, to, empty, $from } = editor.state.selection;
  if (!empty) return { from, to };
  const start = $from.start();
  const end = $from.end();
  return end > start ? { from: start, to: end } : { from, to: from };
}

/** 把样式应用到当前段落/选区（正文/标题/字符样式/块级样式）。 */
export function applyStyleToEditor(editor: Editor, style: StyleDef): void {
  if (style.kind === 'block') {
    const chain = editor.chain().focus();
    if (style.block === 'blockquote') chain.toggleBlockquote().run();
    else if (style.block === 'bulletList') chain.toggleBulletList().run();
    return;
  }
  if (style.headingLevel) {
    const active = editor.isActive('heading', { level: style.headingLevel });
    if (active) editor.chain().focus().setParagraph().run();
    else editor.chain().focus().setHeading({ level: Math.max(1, Math.min(3, style.headingLevel)) as 1 | 2 | 3 }).run();
    return;
  }
  // 正文 / 无间隔 / 字符样式：先把选区（或整段）规整为段落，再重置字符 marks 后按样式设置
  const range = selectionTextRange(editor);
  const chain = editor.chain().focus().setTextSelection(range).setParagraph();
  chain.unsetMark('bold').unsetMark('italic').unsetMark('underline');
  if (style.id === 'body' || style.id === 'no-spacing') {
    chain.unsetMark('textStyle').run();
    return;
  }
  const textStyle: Record<string, unknown> = {};
  if (style.color) textStyle.color = style.color;
  else textStyle.color = null;
  if (style.sizePt) textStyle.fontSize = `${style.sizePt}pt`;
  else textStyle.fontSize = null;
  textStyle.zhArg = null;
  if (style.bold) chain.setBold();
  if (style.italic) chain.setItalic();
  if (style.underline) chain.setUnderline();
  if (style.color || style.sizePt) chain.setMark('textStyle', textStyle);
  else chain.unsetMark('textStyle');
  chain.run();
}

/**
 * 根据当前光标/选区匹配的样式（用于样式块高亮跟随光标）：
 * 标题 → 标题 N；引用块 → 明显引用；字符 marks 精确匹配字符样式；否则正文。
 */
export function detectStyleLabel(args: {
  style: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  sizePt: number | null;
  inBlockquote: boolean;
  custom: StyleDef[];
}): string {
  if (args.inBlockquote) return '明显引用';
  if (args.style === '标题 1') return '标题 1';
  if (args.style === '标题 2') return '标题 2';
  if (args.style.startsWith('标题')) return args.style;
  const candidates = allStyles(args.custom).filter((s) => s.kind === 'character');
  const sorted = [...candidates].sort((a, b) => {
    const sa = [a.bold, a.italic, a.underline, a.color, a.sizePt].filter(Boolean).length;
    const sb = [b.bold, b.italic, b.underline, b.color, b.sizePt].filter(Boolean).length;
    return sb - sa;
  });
  for (const s of sorted) {
    if (Boolean(s.bold) !== args.bold) continue;
    if (Boolean(s.italic) !== args.italic) continue;
    if (Boolean(s.underline) !== args.underline) continue;
    if (s.color && s.color.toLowerCase() !== args.color.toLowerCase()) continue;
    if (!s.color && args.color.toLowerCase() !== '#1f1f1f') continue;
    if (s.sizePt && Math.abs(s.sizePt - (args.sizePt ?? 0)) > 0.01) continue;
    return s.label;
  }
  return '正文';
}

/** 预设样式包（给样式库→应用样式对话框与后续 .typstyle 模块用）。 */
export const STYLE_PACKS: StylePack[] = [
  {
    id: 'builtin',
    name: '内置（Word 风格）',
    version: '1.0.0',
    styles: BUILTIN_STYLES,
  },
  {
    id: 'official-doc',
    name: '公文常用（预留）',
    version: '0.0.0',
    styles: [],
  },
];

let styleSeq = 0;
export function makeCustomStyleId(): string {
  styleSeq += 1;
  return `custom-${Date.now().toString(36)}-${styleSeq}`;
}
