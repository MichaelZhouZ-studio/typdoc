/**
 * TypDoc 编辑内核（v0.0.2 / v0.0.3 修复轮）：TipTap / ProseMirror 真实编辑器。
 *
 * 分层约定：
 * - 文档模型（TipTap JSON）为编辑真源；`.typ` 为可互操作主文件/导出，
 *   由 typstModel.ts 序列化生成；复杂状态（批注/修订/锚点）存 `.typz` sidecar。
 * - 非建模内容使用 verbatimBlock 原样保留。
 * - 选区状态与 Ribbon/状态栏由 selection.ts 统一计算，不各自读取。
 */
import { Editor } from '@tiptap/core';
import type { JSONContent } from '@tiptap/core';
import type { Transaction } from '@tiptap/pm/state';
import { editorExtensions } from './extensions';
import type { TrackChangesState } from './extensions';
import { FindHighlightExtension } from './findHighlight';

export interface EditorKernelOptions {
  element: HTMLElement;
  content: JSONContent;
  editable?: boolean;
  /** 可变开关对象：审阅模式下 enabled=true，修订插件据此拦截文本事务。 */
  trackChanges?: TrackChangesState;
  onUpdate?: (json: JSONContent) => void;
  onTransaction?: (transaction: Transaction) => void;
  /** 粘贴剪贴板中的图片文件（插入/图片 粘贴上传）。 */
  onPasteImage?: (file: File) => void;
  /** 双击文本框节点时请求编辑（v0.1.6）。 */
  onEditTextBox?: (info: { pos: number; text: string; vertical: boolean }) => void;
}

export function createEditorKernel(options: EditorKernelOptions): Editor {
  return new Editor({
    element: options.element,
    extensions: [...editorExtensions(options.trackChanges), FindHighlightExtension],
    content: options.content,
    editable: options.editable ?? true,
    onUpdate: ({ editor }) => options.onUpdate?.(editor.getJSON()),
    onTransaction: ({ transaction }) => options.onTransaction?.(transaction),
    editorProps: {
      attributes: {
        class: 'typdoc-editor',
        spellcheck: 'false',
      },
      handleDoubleClick: (view, _pos, event) => {
        if (!options.onEditTextBox) return false;
        const target = event.target as HTMLElement | null;
        const boxEl = target?.closest?.('[data-textbox="true"]') as HTMLElement | null;
        if (!boxEl) return false;
        // 通过节点 DOM 反查文档位置
        let found: { pos: number; text: string; vertical: boolean } | null = null;
        view.state.doc.descendants((node, pos) => {
          if (found) return false;
          if (node.type.name === 'textBox') {
            const dom = view.nodeDOM(pos) as HTMLElement | null;
            if (dom === boxEl || dom?.contains(boxEl)) {
              found = { pos, text: String(node.attrs.text ?? ''), vertical: Boolean(node.attrs.vertical) };
              return false;
            }
          }
          return true;
        });
        if (found) {
          const info = found as { pos: number; text: string; vertical: boolean };
          event.preventDefault();
          options.onEditTextBox(info);
          return true;
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items || !options.onPasteImage) return false;
        for (const item of Array.from(items)) {
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              options.onPasteImage(file);
              return true;
            }
          }
        }
        return false;
      },
    },
  });
}

export type { Editor, JSONContent };
