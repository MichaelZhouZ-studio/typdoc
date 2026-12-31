import { Extension, Mark, Node, mergeAttributes } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableRow, TableCell, TableHeader, TableView, updateColumns } from '@tiptap/extension-table';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { computeRevisionDiff, flattenTextWithPositions } from './revisionDiff';

export interface TrackChangesState {
  enabled: boolean;
  author: string;
}

export interface RevisionMeta {
  id: string;
  kind: 'insert' | 'delete';
  text: string;
  author: string;
  createdAt: string;
  /** 连续输入/删除合并到同一处修订时：在该修订文本的字符偏移处拼接 text。 */
  merged?: boolean;
  mergeOffset?: number;
}

export interface SuggestionRun {
  id: string;
  kind: string;
  author: string;
  createdAt: string;
  from: number;
  to: number;
}

/** 按扁平文本偏移收集修订标记连续段（同 id 且相邻的文本合并为一段）。 */
export function collectSuggestionRuns(doc: any): SuggestionRun[] {
  const runs: SuggestionRun[] = [];
  let offset = 0;
  doc.descendants((node: any) => {
    if (!node.isText || !node.text) return true;
    const text: string = node.text;
    const mark = (node.marks ?? []).find((m: any) => m.type?.name === 'typdocSuggestion');
    if (mark) {
      const attrs = mark.attrs ?? {};
      const id = String(attrs.suggestionId ?? '');
      const last = runs[runs.length - 1];
      if (last && last.id === id && last.to === offset) {
        last.to = offset + text.length;
      } else {
        runs.push({
          id,
          kind: String(attrs.kind ?? 'insert'),
          author: String(attrs.author ?? ''),
          createdAt: String(attrs.createdAt ?? ''),
          from: offset,
          to: offset + text.length,
        });
      }
    }
    offset += text.length;
    return true;
  });
  return runs;
}

/** 非建模 Typst 内容：原样保留，不可编辑，保存时不丢失。 */
export const VerbatimBlock = Node.create({
  name: 'verbatimBlock',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { source: { default: '' } };
  },
  parseHTML() {
    return [
      {
        tag: 'pre.verbatim-block',
        getAttrs: (element) => ({ source: (element as HTMLElement).textContent ?? '' }),
      },
    ];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['pre', mergeAttributes(HTMLAttributes, { class: 'verbatim-block' }), node.attrs.source];
  },
  addNodeView() {
    return ({ node }: { node: { attrs: Record<string, unknown> } }) => {
      const source = typeof node.attrs.source === 'string' ? node.attrs.source : '';
      const lineCount = Math.max(1, source.split('\n').length);
      const dom = document.createElement('div');
      dom.className = 'verbatim-block';
      dom.setAttribute('data-verbatim-block', 'true');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'verbatim-block-toggle';
      toggle.contentEditable = 'false';
      const pre = document.createElement('pre');
      pre.className = 'verbatim-block-source';
      pre.textContent = source;
      pre.style.display = 'none';
      let expanded = false;
      const syncLabel = () => {
        toggle.textContent = expanded
          ? '高级源码块（点击折叠）'
          : `高级源码块 · ${lineCount} 行（默认折叠，点击展开）`;
        toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      };
      syncLabel();
      toggle.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        expanded = !expanded;
        pre.style.display = expanded ? 'block' : 'none';
        syncLabel();
      });
      dom.append(toggle, pre);
      return { dom };
    };
  },
});

/** 批注高亮：锚点通过 commentId 与 sidecar 关联。 */
export const CommentMark = Mark.create({
  name: 'typdocComment',
  inclusive: false,
  addAttributes() {
    return { commentId: { default: '' } };
  },
  parseHTML() {
    return [{ tag: 'mark.typdoc-comment' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['mark', mergeAttributes(HTMLAttributes, { class: 'typdoc-comment' }), 0];
  },
});

/**
 * 修订标记：insert → 作者色下划线；delete → 作者色删除线。
 * 与 Word 修订一致：正文始终可编辑，改动先以标记形式呈现，接受/拒绝后才改变正式文档。
 */
export const SuggestionMark = Mark.create({
  name: 'typdocSuggestion',
  inclusive: false,
  addAttributes() {
    return {
      suggestionId: { default: '' },
      kind: { default: 'insert' },
      author: { default: '' },
      createdAt: { default: '' },
    };
  },
  parseHTML() {
    return [
      { tag: 'ins.typdoc-insert', getAttrs: () => ({ kind: 'insert' }) },
      { tag: 'del.typdoc-delete', getAttrs: () => ({ kind: 'delete' }) },
    ];
  },
  renderHTML({ mark, HTMLAttributes }) {
    const isDelete = mark.attrs.kind === 'delete';
    const author = typeof mark.attrs.author === 'string' ? mark.attrs.author : '';
    return [
      isDelete ? 'del' : 'ins',
      mergeAttributes(HTMLAttributes, {
        class: isDelete ? 'typdoc-delete' : 'typdoc-insert',
        ...(author ? { 'data-author': author, title: `${isDelete ? '删除修订' : '插入修订'} · ${author}` } : {}),
      }),
      0,
    ];
  },
});

/**
 * TipTap 3 的 TextStyle 本身不声明任何属性；若直接 setMark('textStyle', {fontFamily, fontSize, zhArg})，
 * ProseMirror 会按 schema 静默丢弃这些属性。这里显式声明并渲染到 DOM，使字体/字号选区状态可写回模型。
 */
export const TypstTextStyle = TextStyle.extend({
  addAttributes() {
    return {
      fontFamily: {
        default: null,
        parseHTML: (element) => element.style.fontFamily?.replace(/^["']|["']$/g, '') || null,
        renderHTML: (attrs) => (attrs.fontFamily ? { style: `font-family: "${attrs.fontFamily}"` } : {}),
      },
      fontSize: {
        default: null,
        parseHTML: (element) => element.style.fontSize || null,
        renderHTML: (attrs) => (attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {}),
      },
      zhArg: {
        default: null,
        parseHTML: (element) => {
          const raw = element.getAttribute('data-zh-arg');
          return raw ? Number(raw) : null;
        },
        renderHTML: (attrs) => (attrs.zhArg != null ? { 'data-zh-arg': String(attrs.zhArg) } : {}),
      },
    };
  },
});

export const TypstImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      relPath: { default: null },
      /** 基础缩放：百分比字符串（如 "60%"）或 null（原始尺寸 100%） */
      width: { default: null },
      /** 图片题注 → Typst `#figure(image(...), caption: [...])` */
      caption: { default: null },
    };
  },
  renderHTML({ node }) {
    const attrs: Record<string, string> = { src: String(node.attrs.src ?? ''), class: 'typst-image' };
    if (node.attrs.alt) attrs.alt = String(node.attrs.alt);
    if (node.attrs.width) attrs.style = `width:${String(node.attrs.width)}`;
    const img: [string, Record<string, string>] = ['img', attrs];
    if (node.attrs.caption) {
      return ['figure', { class: 'typst-figure' }, img, ['figcaption', {}, String(node.attrs.caption)]];
    }
    return img;
  },
  addNodeView() {
    return ({ node }: { node: { type: { name: string }; attrs: Record<string, unknown> } }) => {
      const dom = document.createElement('figure');
      dom.className = 'typst-figure';
      dom.setAttribute('data-typst-image', 'true');
      const img = document.createElement('img');
      img.className = 'typst-image';
      img.draggable = false;
      const cap = document.createElement('figcaption');
      const sync = (n: { attrs: Record<string, unknown> }) => {
        img.src = String(n.attrs.src ?? '');
        img.style.width = n.attrs.width ? String(n.attrs.width) : '';
        img.style.maxWidth = '100%';
        const caption = n.attrs.caption ? String(n.attrs.caption) : '';
        cap.textContent = caption;
        cap.style.display = caption ? '' : 'none';
        dom.classList.toggle('has-caption', Boolean(caption));
      };
      sync(node);
      dom.append(img, cap);
      return {
        dom,
        update: (updated: { type: { name: string }; attrs: Record<string, unknown> }) => {
          if (updated.type.name !== 'image') return false;
          sync(updated);
          return true;
        },
      };
    };
  },
}).configure({ inline: false, allowBase64: true });

/* ---------- v0.1.5 低风险功能节点（插入/引用）：行内公式、脚注、交叉引用、目录、分页符、参考文献 ---------- */

/** 行内公式：TipTap atom 节点，序列化为 Typst `$ ... $`。 */
export const TypstMath = Node.create({
  name: 'typstMath',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { formula: { default: '' } };
  },
  parseHTML() {
    return [{ tag: 'span.typst-math', getAttrs: (el) => ({ formula: (el as HTMLElement).getAttribute('data-formula') ?? (el as HTMLElement).textContent ?? '' }) }];
  },
  renderHTML({ node }) {
    return ['span', { class: 'typst-math', 'data-formula': String(node.attrs.formula ?? ''), title: `公式：$${node.attrs.formula}$` }, `$${node.attrs.formula}$`];
  },
});

/** 脚注引用：序列化为 Typst `#footnote[文本]`。 */
export const TypstFootnote = Node.create({
  name: 'typstFootnote',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { text: { default: '' } };
  },
  parseHTML() {
    return [{ tag: 'span.typst-footnote', getAttrs: (el) => ({ text: (el as HTMLElement).getAttribute('data-text') ?? '' }) }];
  },
  renderHTML({ node }) {
    return ['span', { class: 'typst-footnote', 'data-text': String(node.attrs.text ?? ''), title: `脚注：${node.attrs.text ?? ''}` }, `[脚注：${node.attrs.text ?? ''}]`];
  },
});

/** 交叉引用（标题）：序列化为 Typst `@h-N`，指向按文档顺序编号的标题标签。 */
export const TypstRef = Node.create({
  name: 'typstRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { target: { default: '' }, label: { default: '' } };
  },
  parseHTML() {
    return [{ tag: 'span.typst-ref', getAttrs: (el) => ({ target: (el as HTMLElement).getAttribute('data-target') ?? '', label: (el as HTMLElement).getAttribute('data-label') ?? '' }) }];
  },
  renderHTML({ node }) {
    const label = String(node.attrs.label || node.attrs.target || '');
    return ['span', { class: 'typst-ref', 'data-target': String(node.attrs.target ?? ''), 'data-label': String(node.attrs.label ?? ''), title: `交叉引用 → ${label}` }, `→ ${label}`];
  },
});

/** 目录：块级原子节点，序列化为 `#outline(...)`（v0.1.6 支持标题/深度/缩进样式）。 */
export const TocBlock = Node.create({
  name: 'tocBlock',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      title: { default: '' },
      hideTitle: { default: false },
      depth: { default: 0 },
      indent: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'div.typst-toc' }];
  },
  renderHTML({ node }) {
    const title = node.attrs.title ? String(node.attrs.title) : node.attrs.hideTitle ? '' : '目录';
    const depth = Number(node.attrs.depth ?? 0);
    const meta = [title ? `标题：${title}` : '无标题', depth ? `深度 ${depth}` : '全部级别', node.attrs.indent ? `缩进 ${String(node.attrs.indent)}` : '']
      .filter(Boolean)
      .join(' · ');
    return ['div', { class: 'typst-toc', 'data-toc': 'true', 'data-toc-meta': meta }, `目录（Typst #outline 自动生成 · ${meta}）`];
  },
});

/** 文本框（v0.1.6）：块级原子节点，映射 Typst #block 近似；横排/竖排通过 attrs.vertical 区分。 */
export const TextBox = Node.create({
  name: 'textBox',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      text: { default: '' },
      vertical: { default: false },
      preset: { default: 'simple' },
    };
  },
  parseHTML() {
    return [{ tag: 'div.typst-textbox' }];
  },
  renderHTML({ node }) {
    const vertical = Boolean(node.attrs.vertical);
    return [
      'div',
      {
        class: `typst-textbox${vertical ? ' is-vertical' : ''}`,
        'data-textbox': 'true',
        'data-text': String(node.attrs.text ?? ''),
        title: vertical ? '竖排文本框（双击编辑）' : '文本框（双击编辑）',
      },
      String(node.attrs.text ?? '') || '（空文本框）',
    ];
  },
});

/** 分页符：序列化为 `#pagebreak()`。 */
export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML() {
    return [{ tag: 'div.page-break-marker' }];
  },
  renderHTML() {
    return ['div', { class: 'page-break-marker', 'data-page-break': 'true' }, '—— 分页符 ——'];
  },
});

/** 参考文献（基础）：条目列表，序列化为「= 参考文献」+ 编号段落。 */
export const BibliographyBlock = Node.create({
  name: 'bibliographyBlock',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes() {
    return { entries: { default: [] as string[] } };
  },
  parseHTML() {
    return [{ tag: 'div.typst-bibliography' }];
  },
  renderHTML({ node }) {
    const entries = Array.isArray(node.attrs.entries) ? (node.attrs.entries as string[]) : [];
    return [
      'div',
      { class: 'typst-bibliography', 'data-entries': String(entries.length) },
      ['strong', {}, '参考文献'],
      ...entries.map((e, i) => ['div', { class: 'typst-bib-entry' }, `${i + 1}. ${e}`] as unknown as string),
    ];
  },
});

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * 自建修订层：审阅模式下拦截每一次文本事务，把插入/删除转成 typdocSuggestion 标记，
 * 并通过 transaction meta `typdocRevision` 通知外层写入 sidecar 修订列表。
 */
export const TrackChanges = (state: TrackChangesState) =>
  Extension.create({
    name: 'typdocTrackChanges',
    addProseMirrorPlugins() {
      const key = new PluginKey('typdocTrackChanges');
      return [
        new Plugin({
          key,
          appendTransaction(transactions, _oldState, newState) {
            if (!state.enabled) return null;
            const userTr = transactions.find(
              (tr) => tr.docChanged && !tr.getMeta('typdocTrackChanges'),
            );
            if (!userTr) return null;

            const before = flattenTextWithPositions(userTr.docs[0]);
            const after = flattenTextWithPositions(userTr.doc);
            if (before.text === after.text) return null; // 仅格式修改暂不记为修订

            const diff = computeRevisionDiff(before, after);
            if (!diff) return null;
            const { deletedText, insertedText, insertFrom, insertTo } = diff;
            const markType = newState.schema.marks.typdocSuggestion;
            if (!markType) return null;

            const createdAt = new Date().toISOString();
            const kind: 'insert' | 'delete' = insertedText ? 'insert' : 'delete';
            const content = insertedText || deletedText;
            const tr = newState.tr.setMeta('typdocTrackChanges', true);
            const runs = collectSuggestionRuns(newState.doc);

            // 连续输入/删除合并为同一处修订：与相邻的同作者同类型修订共用 id，并记录字符偏移
            let merged: { id: string; offset: number } | null = null;
            if (insertedText) {
              const adjacent = runs.find(
                (r) =>
                  r.kind === 'insert' &&
                  r.author === state.author &&
                  (r.to === diff.prefix || r.from === diff.prefix + insertedText.length),
              );
              if (adjacent) {
                merged = { id: adjacent.id, offset: adjacent.to === diff.prefix ? adjacent.to - adjacent.from : 0 };
              }
            } else if (deletedText) {
              const adjacent = runs.find(
                (r) =>
                  r.kind === 'delete' &&
                  r.author === state.author &&
                  r.from <= diff.prefix &&
                  diff.prefix <= r.to,
              );
              if (adjacent) merged = { id: adjacent.id, offset: Math.max(0, diff.prefix - adjacent.from) };
            }

            const id = merged?.id ?? uid('rev');
            const attrs = { suggestionId: id, kind, author: state.author, createdAt };

            if (insertedText && insertFrom != null && insertTo != null && insertTo > insertFrom) {
              tr.addMark(insertFrom, insertTo, markType.create(attrs));
            }
            if (deletedText && insertFrom != null) {
              // 删除的文字以删除线形式留在原位，等待接受或拒绝
              tr.insertText(deletedText, insertFrom, insertFrom);
              tr.addMark(insertFrom, insertFrom + deletedText.length, markType.create(attrs));
            }
            tr.setMeta('typdocRevision', {
              id,
              kind,
              text: content,
              author: state.author,
              createdAt,
              ...(merged ? { merged: true, mergeOffset: merged.offset } : {}),
            } satisfies RevisionMeta);
            return tr;
          },
        }),
      ];
    },
  });

/* ============================================================================
 * v0.1.9 表格进阶：Word 对标字段真源（编辑器侧）
 * - 表格：tableWidth / tableAlign / indentLeftPt / textWrap（环绕，仅 sidecar）
 * - 行：rowHeightPt / rowHeightRule('min'|'fixed') / allowBreakAcrossPages（仅 sidecar）/ headerRepeat
 * - 单元格：colspan/rowspan/colwidth（TipTap 原生）+ verticalAlign / altTitle / altDescription / textDirection
 * 序列化/反解析与 tableModel.ts / typstModel.ts 共用同一套 attrs 约定。
 * ========================================================================== */

const PX_PER_PT = 96 / 72;

/** 表格节点视图：在 TipTap TableView 基础上渲染对齐/宽度/缩进（attrs 变化时重建视图）。 */
class TypDocTableView extends TableView {
  constructor(node: ProseMirrorNode, cellMinWidth: number, view?: unknown, HTMLAttributes: Record<string, unknown> = {}) {
    super(node as never, cellMinWidth, view as never, HTMLAttributes as never);
    this.applyTableStyle(node);
  }

  override update(node: ProseMirrorNode): boolean {
    if (!node.sameMarkup(this.node)) return false;
    this.node = node;
    updateColumns(node as never, this.colgroup, this.table, this.cellMinWidth);
    this.applyTableStyle(node);
    return true;
  }

  /** 对齐方式 → margin；指定宽度 → width（updateColumns 之后覆写，保持列宽协商不冲突）。 */
  private applyTableStyle(node: ProseMirrorNode): void {
    const table = this.table;
    const tw = node.attrs.tableWidth as { value: number; unit: string } | null | undefined;
    if (tw && Number(tw.value) > 0) {
      table.style.width = `${Number(tw.value)}${String(tw.unit)}`;
      table.style.minWidth = '';
    }
    const align = node.attrs.tableAlign as string | null | undefined;
    if (align === 'center') {
      table.style.marginLeft = 'auto';
      table.style.marginRight = 'auto';
    } else if (align === 'right') {
      table.style.marginLeft = 'auto';
      table.style.marginRight = '';
    } else {
      table.style.marginRight = '';
      const indent = Number(node.attrs.indentLeftPt);
      table.style.marginLeft = Number.isFinite(indent) && indent > 0 ? `${(indent * PX_PER_PT).toFixed(2)}px` : '';
    }
    table.dataset.tableAlign = align ?? 'left';
  }
}

export const TypDocTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableWidth: { default: null },
      tableAlign: { default: null },
      indentLeftPt: { default: null },
      textWrap: { default: null },
    };
  },
  renderHTML({ node }) {
    const tw = node.attrs.tableWidth as { value: number; unit: string } | null;
    const width = tw && Number(tw.value) > 0 ? `width:${Number(tw.value)}${String(tw.unit)}` : '';
    return ['table', { 'data-table-align': String(node.attrs.tableAlign ?? 'left'), ...(width ? { style: width } : {}) }, 0];
  },
});

export const TypDocTableRow = TableRow.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      rowHeightPt: { default: null },
      rowHeightRule: { default: null },
      allowBreakAcrossPages: { default: null },
      headerRepeat: { default: null },
    };
  },
  renderHTML({ node, HTMLAttributes }) {
    const h = Number(node.attrs.rowHeightPt);
    const rule = node.attrs.rowHeightRule;
    const style =
      Number.isFinite(h) && h > 0
        ? `height:${(h * PX_PER_PT).toFixed(2)}px;${rule === 'fixed' ? '' : ''}`
        : '';
    return [
      'tr',
      {
        ...(style ? { style } : {}),
        ...(node.attrs.allowBreakAcrossPages === false ? { 'data-allow-break': 'false' } : {}),
        ...(node.attrs.headerRepeat === false ? { 'data-header-repeat': 'false' } : {}),
        ...HTMLAttributes,
      },
      0,
    ];
  },
});

export const TypDocTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      verticalAlign: {
        default: null,
        parseHTML: (element) => {
          const v = (element as HTMLElement).style?.verticalAlign;
          return v === 'middle' || v === 'bottom' || v === 'top' ? v : null;
        },
        renderHTML: (attrs) => (attrs.verticalAlign ? { style: `vertical-align:${attrs.verticalAlign}` } : {}),
      },
      altTitle: {
        default: null,
        parseHTML: (element) => (element as HTMLElement).getAttribute?.('data-alt-title'),
        renderHTML: (attrs) => (attrs.altTitle ? { 'data-alt-title': String(attrs.altTitle) } : {}),
      },
      altDescription: {
        default: null,
        parseHTML: (element) => (element as HTMLElement).getAttribute?.('data-alt-description'),
        renderHTML: (attrs) => (attrs.altDescription ? { 'data-alt-description': String(attrs.altDescription) } : {}),
      },
      textDirection: {
        default: null,
        parseHTML: (element) => ((element as HTMLElement).style?.writingMode ?? '').startsWith('vertical') ? 'ttb' : null,
        renderHTML: (attrs) => (attrs.textDirection === 'ttb' ? { style: `writing-mode:vertical-rl` } : {}),
      },
    };
  },
});

export const TypDocTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      verticalAlign: {
        default: null,
        parseHTML: (element) => {
          const v = (element as HTMLElement).style?.verticalAlign;
          return v === 'middle' || v === 'bottom' || v === 'top' ? v : null;
        },
        renderHTML: (attrs) => (attrs.verticalAlign ? { style: `vertical-align:${attrs.verticalAlign}` } : {}),
      },
      altTitle: {
        default: null,
        parseHTML: (element) => (element as HTMLElement).getAttribute?.('data-alt-title'),
        renderHTML: (attrs) => (attrs.altTitle ? { 'data-alt-title': String(attrs.altTitle) } : {}),
      },
      altDescription: {
        default: null,
        parseHTML: (element) => (element as HTMLElement).getAttribute?.('data-alt-description'),
        renderHTML: (attrs) => (attrs.altDescription ? { 'data-alt-description': String(attrs.altDescription) } : {}),
      },
      textDirection: {
        default: null,
        parseHTML: (element) => ((element as HTMLElement).style?.writingMode ?? '').startsWith('vertical') ? 'ttb' : null,
        renderHTML: (attrs) => (attrs.textDirection === 'ttb' ? { style: `writing-mode:vertical-rl` } : {}),
      },
    };
  },
});

export function editorExtensions(trackChanges?: TrackChangesState) {
  return [
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    TypstTextStyle,
    Color,
    Highlight.configure({ multicolor: false }),
    Underline,
    Link.configure({ openOnClick: false, autolink: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TypstImage,
    // 表格进阶（v0.1.9）：Word 对标字段真源 + 合并/拆分/嵌套/列宽行高
    TypDocTable.configure({ resizable: false, View: TypDocTableView as never }),
    TypDocTableRow,
    TypDocTableHeader,
    TypDocTableCell,
    VerbatimBlock,
    CommentMark,
    SuggestionMark,
    TypstMath,
    TypstFootnote,
    TypstRef,
    TocBlock,
    PageBreak,
    BibliographyBlock,
    TextBox,
    ...(trackChanges ? [TrackChanges(trackChanges)] : []),
  ];
}
