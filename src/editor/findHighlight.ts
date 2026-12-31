import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { Editor } from '@tiptap/core';

export interface FindQuery {
  text: string;
  caseSensitive: boolean;
}

export interface FindMatch {
  from: number;
  to: number;
}

export const findHighlightKey = new PluginKey<FindQuery>('typdocFindHighlight');

/** 基于当前文档模型文本节点搜索；中文字符逐字匹配，不依赖 DOM 选区。 */
export function findMatches(doc: PMNode, query: FindQuery): FindMatch[] {
  const needle = query.caseSensitive ? query.text : query.text.toLowerCase();
  if (!needle) return [];
  const out: FindMatch[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return true;
    const haystack = query.caseSensitive ? node.text : node.text.toLowerCase();
    let from = 0;
    while (from < haystack.length) {
      const hit = haystack.indexOf(needle, from);
      if (hit < 0) break;
      out.push({ from: pos + hit, to: pos + hit + needle.length });
      from = hit + Math.max(1, needle.length);
    }
    return true;
  });
  return out;
}

function decorationsFor(doc: PMNode, query: FindQuery): DecorationSet {
  if (!query.text) return DecorationSet.empty;
  return DecorationSet.create(
    doc,
    findMatches(doc, query).map((m) => Decoration.inline(m.from, m.to, { class: 'typdoc-find-hit' })),
  );
}

/** 查找高亮插件：通过 transaction meta 更新查询，不修改文档内容、不污染撤销栈。 */
export function createFindHighlightPlugin() {
  return new Plugin<FindQuery>({
    key: findHighlightKey,
    state: {
      init: () => ({ text: '', caseSensitive: false }),
      apply(tr, prev) {
        const next = tr.getMeta(findHighlightKey) as FindQuery | undefined;
        return next ?? prev;
      },
    },
    props: {
      decorations(state) {
        const query = findHighlightKey.getState(state);
        return query ? decorationsFor(state.doc, query) : DecorationSet.empty;
      },
    },
  });
}

/** 把查找高亮 PM Plugin 包装为 TipTap Extension，加入编辑内核。 */
export const FindHighlightExtension = Extension.create({
  name: 'typdocFindHighlight',
  addProseMirrorPlugins() {
    return [createFindHighlightPlugin()];
  },
});

export function applyFindQuery(editor: Editor, query: FindQuery): void {
  editor.view.dispatch(editor.state.tr.setMeta(findHighlightKey, query));
}

/** 替换当前匹配或全部匹配；通过单个 ProseMirror 事务执行，完整进入撤销栈。 */
export function replaceAllMatches(editor: Editor, query: FindQuery, replacement: string): number {
  const matches = findMatches(editor.state.doc, query);
  if (matches.length === 0) return 0;
  const tr = editor.state.tr;
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    tr.insertText(replacement, matches[i].from, matches[i].to);
  }
  editor.view.dispatch(tr);
  return matches.length;
}
