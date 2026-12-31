import type { Editor } from '@tiptap/core';
import { ZIHAO_OPTIONS } from '../services/defaults';
import type { DocumentTypography } from './typstModel';
import { detectStyleLabel } from './styles';
import type { StyleDef } from './styles';

/** Ribbon 与状态栏共享的唯一选区状态源。 */
export interface SelectionState {
  style: string;
  font: string;
  sizeValue: string;
  sizeLabel: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  highlight: boolean;
  color: string;
  align: string;
  bulletList: boolean;
  orderedList: boolean;
  /** v0.1.9：光标/选区是否位于表格内（表格上下文选项卡出现条件）。 */
  inTable: boolean;
}

const MIXED = '混合';

function ptToSizeValue(pt: number): string {
  const zh = ZIHAO_OPTIONS.find((o) => o.pt === pt);
  if (zh) return `zh:${zh.arg}`;
  return `pt:${pt}`;
}

export function sizeValueToLabel(value: string): string {
  if (!value || value === MIXED) return value || '—';
  const [mode, raw] = value.split(':');
  if (mode === 'zh') {
    const arg = Number(raw);
    const opt = ZIHAO_OPTIONS.find((o) => o.arg === arg);
    return opt ? `${opt.label}（${opt.pt}pt）` : `zh(${arg})`;
  }
  return `${raw} pt`;
}

/**
 * 从 TipTap/ProseMirror 的当前选区计算生效属性：
 * - 光标处取该位置继承的 marks 与所在段落节点；
 * - 选区内汇总所有文本节点的属性，不一致时显示「混合」或 false；
 * - 无显式 mark 时回退到文档级 preamble 默认字体/字号。
 */
function sizeValueToPt(value: string): number | null {
  const [mode, raw] = value.split(':');
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  if (mode === 'zh') return ZIHAO_OPTIONS.find((o) => o.arg === n)?.pt ?? null;
  return n;
}

export function computeSelectionState(
  editor: Editor | null,
  defaults: DocumentTypography,
  customStyles: StyleDef[] = [],
): SelectionState {
  const empty: SelectionState = {
    style: '正文',
    font: defaults.font,
    sizeValue: defaults.sizeValue,
    sizeLabel: sizeValueToLabel(defaults.sizeValue),
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    highlight: false,
    color: '#1f1f1f',
    align: 'justify',
    bulletList: false,
    orderedList: false,
    inTable: false,
  };
  if (!editor) return empty;

  const { state } = editor;
  const { from, to, empty: isCursor } = state.selection;
  const styles = new Set<string>();
  const fonts = new Set<string>();
  const sizes = new Set<string>();
  const colors = new Set<string>();
  const aligns = new Set<string>();
  const bools = {
    bold: new Set<boolean>(),
    italic: new Set<boolean>(),
    underline: new Set<boolean>(),
    strike: new Set<boolean>(),
    highlight: new Set<boolean>(),
    bulletList: new Set<boolean>(),
    orderedList: new Set<boolean>(),
  };

  // 块级节点与段落对齐
  let inBlockquote = false;
  let inTable = false;
  state.doc.nodesBetween(from, Math.max(to, from + 1), (node) => {
    if (node.type.name === 'heading') styles.add(`标题 ${node.attrs.level}`);
    else if (node.type.name === 'paragraph') styles.add('正文');
    if (node.type.name === 'blockquote') inBlockquote = true;
    if (node.type.name === 'table') inTable = true;
    if (node.type.name === 'paragraph' || node.type.name === 'heading') {
      aligns.add(String(node.attrs.textAlign ?? 'justify'));
    }
    if (node.type.name === 'bulletList') bools.bulletList.add(true);
    if (node.type.name === 'orderedList') bools.orderedList.add(true);
    return true;
  });

  // 文本节点及其marks；光标处使用 $from.marks()（包含继承的 mark）
  let sawText = false;
  state.doc.nodesBetween(from, Math.max(to, from + 1), (node) => {
    if (!node.isText || !node.text) return true;
    sawText = true;
    const marks = isCursor ? state.selection.$from.marks() : (node.marks ?? []);
    const byName = new Map<string, Record<string, unknown>>();
    for (const m of marks) byName.set(m.type.name, m.attrs ?? {});

    const ts = byName.get('textStyle') ?? {};
    fonts.add(typeof ts.fontFamily === 'string' ? ts.fontFamily : defaults.font);
    if (typeof ts.zhArg === 'number') {
      sizes.add(`zh:${ts.zhArg}`);
    } else if (typeof ts.fontSize === 'string') {
      const pt = Number.parseFloat(ts.fontSize);
      sizes.add(Number.isFinite(pt) ? ptToSizeValue(pt) : defaults.sizeValue);
    } else {
      sizes.add(defaults.sizeValue);
    }
    colors.add(typeof ts.color === 'string' ? ts.color : '#1f1f1f');

    bools.bold.add(byName.has('bold'));
    bools.italic.add(byName.has('italic'));
    bools.underline.add(byName.has('underline'));
    bools.strike.add(byName.has('strike'));
    bools.highlight.add(byName.has('highlight'));
    return true;
  });

  if (!sawText) {
    const marks = state.selection.$from.marks();
    const byName = new Map(marks.map((m) => [m.type.name, m.attrs ?? {}]));
    const ts = byName.get('textStyle') ?? {};
    fonts.add(typeof ts.fontFamily === 'string' ? ts.fontFamily : defaults.font);
    sizes.add(typeof ts.zhArg === 'number' ? `zh:${ts.zhArg}` : defaults.sizeValue);
    colors.add(typeof ts.color === 'string' ? ts.color : '#1f1f1f');
    bools.bold.add(byName.has('bold'));
    bools.italic.add(byName.has('italic'));
    bools.underline.add(byName.has('underline'));
    bools.strike.add(byName.has('strike'));
    bools.highlight.add(byName.has('highlight'));
  }

  const single = <T,>(set: Set<T>): { value: T | null; mixed: boolean } =>
    set.size === 1 ? { value: [...set][0], mixed: false } : { value: null, mixed: set.size > 1 };
  const oneBool = (set: Set<boolean>) => set.size > 0 && [...set].every(Boolean);

  const style = single(styles);
  const font = single(fonts);
  const size = single(sizes);
  const color = single(colors);
  const align = single(aligns);

  const sizeValue = size.mixed ? MIXED : (size.value ?? defaults.sizeValue);
  const resolvedSizePt = size.mixed ? null : sizeValueToPt(sizeValue);
  const resolvedColor = color.mixed ? '#1f1f1f' : (color.value ?? '#1f1f1f');
  const resolvedStyle = style.mixed ? MIXED : (style.value ?? '正文');
  const resolvedBold = oneBool(bools.bold);
  const resolvedItalic = oneBool(bools.italic);
  const resolvedUnderline = oneBool(bools.underline);
  const styleLabel = resolvedStyle === MIXED || size.mixed || color.mixed
    ? resolvedStyle
    : detectStyleLabel({
        style: resolvedStyle,
        bold: resolvedBold,
        italic: resolvedItalic,
        underline: resolvedUnderline,
        color: resolvedColor,
        sizePt: resolvedSizePt,
        inBlockquote,
        custom: customStyles,
      });
  return {
    style: styleLabel,
    font: font.mixed ? MIXED : (font.value ?? defaults.font),
    sizeValue,
    sizeLabel: size.mixed ? MIXED : sizeValueToLabel(sizeValue),
    bold: resolvedBold,
    italic: resolvedItalic,
    underline: resolvedUnderline,
    strike: oneBool(bools.strike),
    highlight: oneBool(bools.highlight),
    color: resolvedColor,
    align: align.mixed ? MIXED : (align.value ?? 'justify'),
    bulletList: oneBool(bools.bulletList),
    orderedList: oneBool(bools.orderedList),
    inTable,
  };
}
