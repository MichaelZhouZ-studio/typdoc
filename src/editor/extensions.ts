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
import { TableKit } from '@tiptap/extension-table';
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
    };
  },
}).configure({ inline: false, allowBase64: true });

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

            const id = uid('rev');
            const createdAt = new Date().toISOString();
            const kind: 'insert' | 'delete' = insertedText ? 'insert' : 'delete';
            const content = insertedText || deletedText;
            const attrs = { suggestionId: id, kind, author: state.author, createdAt };
            const tr = newState.tr.setMeta('typdocTrackChanges', true);

            if (insertedText && insertFrom != null && insertTo != null && insertTo > insertFrom) {
              tr.addMark(insertFrom, insertTo, markType.create(attrs));
            }
            if (deletedText && insertFrom != null) {
              // 删除的文字以删除线形式留在原位，等待接受或拒绝
              tr.insertText(deletedText, insertFrom, insertFrom);
              tr.addMark(insertFrom, insertFrom + deletedText.length, markType.create({ ...attrs, kind: 'delete' }));
            }
            tr.setMeta('typdocRevision', {
              id,
              kind,
              text: content,
              author: state.author,
              createdAt,
            } satisfies RevisionMeta);
            return tr;
          },
        }),
      ];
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
    // 表格基础：行/列/单元格由 TipTap 管理；不做合并单元格、嵌套表格或复杂边框
    TableKit.configure({ table: { resizable: false } }),
    VerbatimBlock,
    CommentMark,
    SuggestionMark,
    ...(trackChanges ? [TrackChanges(trackChanges)] : []),
  ];
}
