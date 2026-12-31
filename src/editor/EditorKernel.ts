/**
 * TypDoc 编辑内核（v0.0.2 / v0.0.3）：TipTap / ProseMirror 真实编辑器。
 *
 * 分层约定：
 * - 文档模型（TipTap JSON）为编辑真源；`.typ` 为可互操作主文件/导出，
 *   由 typstModel.ts 序列化生成；复杂状态（批注/建议/锚点）存 `.typz` sidecar。
 * - 非建模内容使用 verbatimBlock 原样保留。
 */
import { Editor } from '@tiptap/core';
import type { JSONContent } from '@tiptap/core';
import { editorExtensions } from './extensions';

export interface EditorKernelOptions {
  element: HTMLElement;
  content: JSONContent;
  editable?: boolean;
  onUpdate?: (json: JSONContent) => void;
}

export function createEditorKernel(options: EditorKernelOptions): Editor {
  return new Editor({
    element: options.element,
    extensions: editorExtensions(),
    content: options.content,
    editable: options.editable ?? true,
    onUpdate: ({ editor }) => options.onUpdate?.(editor.getJSON()),
    editorProps: {
      attributes: {
        class: 'typdoc-editor',
        spellcheck: 'false',
      },
    },
  });
}

export type { Editor, JSONContent };
