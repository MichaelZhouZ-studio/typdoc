import { Mark, Node, mergeAttributes } from '@tiptap/core';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import StarterKit from '@tiptap/starter-kit';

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

/** 审阅建议标记：insert 显示下划线，delete 显示删除线；仅接受后进入正式文档。 */
export const SuggestionMark = Mark.create({
  name: 'typdocSuggestion',
  inclusive: false,
  addAttributes() {
    return {
      suggestionId: { default: '' },
      kind: { default: 'insert' },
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
    return [
      isDelete ? 'del' : 'ins',
      mergeAttributes(HTMLAttributes, { class: isDelete ? 'typdoc-delete' : 'typdoc-insert' }),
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

export function editorExtensions() {
  return [
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    TypstTextStyle,
    Color,
    Highlight.configure({ multicolor: false }),
    Underline,
    Link.configure({ openOnClick: false, autolink: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TypstImage,
    VerbatimBlock,
    CommentMark,
    SuggestionMark,
  ];
}
