/**
 * 审阅状态单一来源（v0.1.4）：修订列表由编辑器文档中的 typdocSuggestion 标记实时派生，
 * 不再依赖一次性的 transaction meta（TipTap 的 onTransaction 只拿到原始事务，读不到插件追加事务的 meta）。
 */
import type { SuggestionItem } from '../services/types';

export interface ReviewRun {
  id: string;
  kind: string;
  author?: string;
  createdAt?: string;
  from: number;
  to: number;
}

/**
 * 把文档标记派生的修订段合并进现有修订列表：
 * - 文档里仍存在的修订：更新文本/类型/作者，保留既有状态与时间；
 * - 文档里已消失且曾在文档中出现过的未决修订（接受/拒绝/撤销）：移除；
 * - 尚未在文档中出现过的未决修订（刚从 sidecar 恢复、标记还未补上）：保留，不误删；
 * - 文档里新出现、列表中还没有的修订段：新增为 pending。
 */
export function mergeSuggestions(
  prev: SuggestionItem[],
  runs: ReviewRun[],
  flatText: string,
  seenIds: Set<string>,
): SuggestionItem[] {
  const runById = new Map<string, ReviewRun>();
  for (const r of runs) {
    if (!r.id) continue;
    seenIds.add(r.id);
    const existing = runById.get(r.id);
    if (existing) existing.to = Math.max(existing.to, r.to);
    else runById.set(r.id, { ...r });
  }
  for (const r of runById.values()) {
    // 同一修订 id 分散的段：取覆盖范围（通常是连续输入/删除合并）
    const spans = runs.filter((x) => x.id === r.id);
    r.from = Math.min(...spans.map((x) => x.from));
    r.to = Math.max(...spans.map((x) => x.to));
  }
  const out: SuggestionItem[] = [];
  const kept = new Set<string>();
  for (const item of prev) {
    if (item.status !== 'pending') {
      out.push(item);
      continue;
    }
    const run = runById.get(item.id);
    if (!run) {
      if (seenIds.has(item.id)) continue; // 文档中已不存在 → 已处理或撤销
      out.push(item);
      kept.add(item.id);
      continue;
    }
    const text = flatText.slice(run.from, run.to);
    out.push({
      ...item,
      kind: run.kind === 'delete' ? 'delete' : 'insert',
      text: text || item.text,
      author: item.author ?? (run.author || undefined),
      createdAt: item.createdAt || run.createdAt || '',
    });
    kept.add(item.id);
  }
  const prevIds = new Set(prev.map((p) => p.id));
  for (const run of runById.values()) {
    if (prevIds.has(run.id)) continue;
    out.push({
      id: run.id,
      kind: run.kind === 'delete' ? 'delete' : 'insert',
      text: flatText.slice(run.from, run.to),
      status: 'pending',
      createdAt: run.createdAt || new Date().toISOString(),
      author: run.author || undefined,
    });
  }
  return out;
}
