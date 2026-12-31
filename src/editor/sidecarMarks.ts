/**
 * 审阅修订 / 批注的 sidecar 锚点：把 ProseMirror 范围转成「前后文上下文」，
 * 保存进 .typz 的 state.json；重新打开时按上下文在正文里找回位置并恢复标记。
 * 纯函数部分不依赖 DOM，可在 verify-core 中用 Node 直接断言。
 */
import type { CommentItem, SuggestionItem } from '../services/types';

export interface TextAnchor {
  before: string;
  after: string;
}

export interface FlatMarkRange {
  id: string;
  kind?: string;
  from: number;
  to: number;
}

/** ProseMirror 文档 → 每个文本字符的扁平偏移与 mark 范围（只统计文本节点，与 flattenTextWithPositions 对齐）。 */
export function collectMarkRanges(
  doc: { descendants: (cb: (node: any, pos: number) => boolean | void) => void },
  markName: string,
  kindOf?: (attrs: Record<string, unknown>) => string | undefined,
): FlatMarkRange[] {
  const ranges: FlatMarkRange[] = [];
  let offset = 0;
  doc.descendants((node: any) => {
    if (!node.isText || !node.text) return true;
    const text: string = node.text;
    const marks = (node.marks ?? []).filter((m: any) => m.type?.name === markName);
    for (const m of marks) {
      const attrs = (m.attrs ?? {}) as Record<string, unknown>;
      const id = String(attrs.commentId ?? attrs.suggestionId ?? '');
      if (!id) continue;
      const kind = kindOf ? kindOf(attrs) : (typeof attrs.kind === 'string' ? attrs.kind : undefined);
      const last = ranges[ranges.length - 1];
      if (last && last.id === id && last.to === offset) {
        last.to = offset + text.length;
      } else {
        ranges.push({ id, kind, from: offset, to: offset + text.length });
      }
    }
    offset += text.length;
    return true;
  });
  return ranges;
}

export function anchorForRange(flat: string, from: number, to: number, context = 24): TextAnchor {
  const a = Math.max(0, Math.min(from, flat.length));
  const b = Math.max(a, Math.min(to, flat.length));
  return {
    before: flat.slice(Math.max(0, a - context), a),
    after: flat.slice(b, b + context),
  };
}

/**
 * 在重新打开的正文里定位一条修订/批注：
 * - 删除修订与批注的正文仍存在于 .typ 中：匹配 before + middle + after；
 * - 未决插入修订不在正式 .typ 中：正文里 before 与 after 相邻，匹配 before + after 的间隙；
 * - 都失败时退化为按 middle 首次出现（批注/删除）或按 before 末尾（插入）。
 */
export function locateAnchor(
  flat: string,
  anchor: TextAnchor | undefined,
  middle: string,
): { from: number; to: number } | null {
  const before = anchor?.before ?? '';
  const after = anchor?.after ?? '';
  if (before || after) {
    if (middle) {
      const full = before + middle + after;
      const idx = flat.indexOf(full);
      if (idx >= 0) return { from: idx + before.length, to: idx + before.length + middle.length };
    }
    const gapKey = before + after;
    if (gapKey) {
      const idx = flat.indexOf(gapKey);
      if (idx >= 0) {
        const pos = idx + before.length;
        return { from: pos, to: pos + (middle && flat.slice(pos, pos + middle.length) === middle ? middle.length : 0) };
      }
    }
    if (middle) {
      const idxMiddle = flat.indexOf(middle);
      if (idxMiddle >= 0) return { from: idxMiddle, to: idxMiddle + middle.length };
    }
    // 纯插入且上下文已丢失：退化为在 before 最后一次出现处之后插入
    if (!middle && before) {
      const pos = flat.lastIndexOf(before);
      if (pos >= 0) return { from: pos + before.length, to: pos + before.length };
    }
    if (!middle && !before && after) {
      const pos = flat.indexOf(after);
      if (pos >= 0) return { from: pos, to: pos };
    }
  }
  if (middle) {
    const idx = flat.indexOf(middle);
    if (idx >= 0) return { from: idx, to: idx + middle.length };
  }
  return null;
}

export interface RestorePlanItem {
  id: string;
  kind: 'comment' | 'insert' | 'delete';
  from: number;
  to: number;
  text?: string;
}

/** 批注：优先使用保存的锚点，没有锚点时按 quote 查找。 */
export function locateComment(flat: string, comment: Pick<CommentItem, 'id' | 'quote' | 'anchor'>): { from: number; to: number } | null {
  return locateAnchor(flat, comment.anchor, comment.quote ?? '');
}

/** 未决修订（仅 pending）：插入返回零宽间隙位置并附带 text；删除返回原有文本范围。 */
export function locateSuggestion(
  flat: string,
  suggestion: Pick<SuggestionItem, 'id' | 'kind' | 'text' | 'anchor'>,
): { from: number; to: number } | null {
  if (suggestion.kind === 'insert') {
    // 插入文本不在正式正文中：按 before/after 找间隙
    const loc = locateAnchor(flat, suggestion.anchor, '');
    if (loc) return loc;
    return locateAnchor(flat, suggestion.anchor, suggestion.text);
  }
  const loc = locateAnchor(flat, suggestion.anchor, suggestion.text);
  if (loc && loc.to > loc.from) return loc;
  if (suggestion.text) {
    const idx = flat.indexOf(suggestion.text);
    if (idx >= 0) return { from: idx, to: idx + suggestion.text.length };
  }
  return loc;
}

/** 生成恢复计划（纯文本坐标，供测试与编辑器应用）。 */
export function planRestore(
  flat: string,
  comments: Pick<CommentItem, 'id' | 'quote' | 'anchor'>[],
  suggestions: Pick<SuggestionItem, 'id' | 'kind' | 'text' | 'status' | 'anchor'>[],
): RestorePlanItem[] {
  const out: RestorePlanItem[] = [];
  for (const s of suggestions) {
    if (s.status !== 'pending') continue;
    const loc = locateSuggestion(flat, s);
    if (!loc) continue;
    out.push({ id: s.id, kind: s.kind, from: loc.from, to: loc.to, ...(s.kind === 'insert' ? { text: s.text } : {}) });
  }
  for (const c of comments) {
    const loc = locateComment(flat, c);
    if (loc && loc.to > loc.from) out.push({ id: c.id, kind: 'comment', from: loc.from, to: loc.to });
  }
  return out;
}
