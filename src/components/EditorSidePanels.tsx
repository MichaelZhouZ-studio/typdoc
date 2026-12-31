import type { MouseEvent as ReactMouseEvent } from 'react';
import type { DiffLine } from '../editor/textDiff';
import { WordIcon } from './FluentIcons';
import type { CommentItem, SnapshotInfo, SuggestionItem } from '../services/types';
import { APP_AUTHOR, formatDateTime } from '../services/defaults';

export type NavTab = 'headings' | 'pages' | 'results';
export type SideTab = 'comments' | 'review' | 'preview' | 'history';

export interface HeadingEntry {
  level: number;
  text: string;
}

interface NavPanelProps {
  tab: NavTab;
  onTabChange: (tab: NavTab) => void;
  headings: HeadingEntry[];
  pageCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchResults: string[];
  onJumpText: (text: string) => void;
  onJumpPage: (page: number) => void;
  /** 阶段 B：真实渲染每页 SVG，用于页面缩略图（可选） */
  pageSvgs?: string[];
  onClose?: () => void;
}

export function NavigationPanel({
  tab,
  onTabChange,
  headings,
  pageCount,
  searchQuery,
  onSearchChange,
  searchResults,
  onJumpText,
  onJumpPage,
  pageSvgs,
  onClose,
}: NavPanelProps) {
  return (
    <aside className="nav-panel" aria-label="导航面板">
      <div className="w-nav-header">
        <strong>导航</strong>
        <div className="w-nav-header-actions">
          <button type="button" title="收起导航" onClick={onClose}><WordIcon name="chevronDown" size={14} /></button>
          <button type="button" title="关闭导航" onClick={onClose}><WordIcon name="close" size={14} /></button>
        </div>
      </div>
      <div className="w-nav-search">
        <input
          type="search"
          value={searchQuery}
          placeholder="在文档中搜索"
          aria-label="在文档中搜索"
          onChange={(e) => {
            onSearchChange(e.target.value);
            if (e.target.value.trim()) onTabChange('results');
          }}
        />
        <WordIcon name="search" size={14} />
      </div>
      <div className="nav-panel-tabs">
        <button type="button" className={tab === 'headings' ? 'active' : ''} onClick={() => onTabChange('headings')}>标题</button>
        <button type="button" className={tab === 'pages' ? 'active' : ''} onClick={() => onTabChange('pages')}>页面</button>
        <button type="button" className={tab === 'results' ? 'active' : ''} onClick={() => onTabChange('results')}>结果</button>
      </div>
      <div className="nav-panel-list">
        {tab === 'headings' &&
          (headings.length === 0 ? (
            <div className="w-nav-outline-empty">
              <p>创建文档的交互式大纲。</p>
              <p>它是跟踪具体位置或快速移动内容的极好方式。</p>
              <p>若要开始，请转到“开始”选项卡，并向文档中的标题应用标题样式。</p>
            </div>
          ) : (
            headings.map((h, idx) => (
              <button
                key={`${h.text}-${idx}`}
                type="button"
                className="nav-item-row"
                style={{ paddingLeft: 8 + (h.level - 1) * 12, fontWeight: h.level === 1 ? 600 : 400 }}
                onClick={() => onJumpText(h.text)}
              >
                {h.text}
              </button>
            ))
          ))}
        {tab === 'pages' &&
          Array.from({ length: Math.max(1, pageCount) }, (_, idx) => (
            <button
              key={idx}
              type="button"
              className="nav-item-row nav-page-thumb"
              title={`跳转到第 ${idx + 1} 页`}
              onClick={() => onJumpPage(idx + 1)}
            >
              {pageSvgs && pageSvgs[idx] ? (
                <span className="nav-page-thumb-svg" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pageSvgs[idx] }} />
              ) : (
                <span className="nav-page-thumb-empty">第 {idx + 1} 页</span>
              )}
              <span className="nav-page-thumb-label">第 {idx + 1} 页</span>
            </button>
          ))}
        {tab === 'results' && (
          <>
            {searchQuery.trim() === '' ? (
              <div className="w-nav-outline-empty">在上方输入关键词以查找文档内容。</div>
            ) : searchResults.length === 0 ? (
              <div className="w-nav-outline-empty">无匹配结果</div>
            ) : (
              searchResults.map((r, idx) => (
                <button key={idx} type="button" className="nav-item-row" onClick={() => onJumpText(r)}>
                  {r}
                </button>
              ))
            )}
          </>
        )}
      </div>
    </aside>
  );
}

export interface CommentDraft {
  id: string;
  quote: string;
  body: string;
}

interface SidePanelProps {
  tab: SideTab;
  onTabChange: (tab: SideTab) => void;
  onClose: () => void;
  width: number;
  onWidthChange: (width: number) => void;
  comments: CommentItem[];
  commentDraft: CommentDraft | null;
  onCommentDraftChange: (body: string) => void;
  onSaveComment: () => void;
  onCancelComment: () => void;
  suggestions: SuggestionItem[];
  onAcceptAll: () => void;
  onRejectAll: () => void;
  previewSvg: string | null;
  errors: string[];
  warnings: string[];
  compileOk: boolean;
  onAddComment: () => void;
  onDeleteComment: (id: string) => void;
  onLocateComment: (comment: CommentItem) => void;
  onAcceptSuggestion: (id: string) => void;
  onRejectSuggestion: (id: string) => void;
  onLocateSuggestion: (suggestion: SuggestionItem) => void;
  onTypzHint: () => void;
  isTypz: boolean;
  snapshots: SnapshotInfo[];
  selectedSnapshot: string | null;
  snapshotDiff: DiffLine[];
  onSelectSnapshot: (id: string) => void;
  onRestoreSnapshot: (id: string) => void;
  onCleanupSnapshots: () => void;
}

function formatCommentTime(iso: string): string {
  try {
    return formatDateTime(iso);
  } catch {
    return iso;
  }
}

export function SidePanel({
  tab,
  onTabChange,
  onClose,
  width,
  onWidthChange,
  comments,
  commentDraft,
  onCommentDraftChange,
  onSaveComment,
  onCancelComment,
  suggestions,
  onAcceptAll,
  onRejectAll,
  previewSvg,
  errors,
  warnings,
  compileOk,
  onAddComment,
  onDeleteComment,
  onLocateComment,
  onAcceptSuggestion,
  onRejectSuggestion,
  onLocateSuggestion,
  onTypzHint,
  isTypz,
  snapshots,
  selectedSnapshot,
  snapshotDiff,
  onSelectSnapshot,
  onRestoreSnapshot,
  onCleanupSnapshots,
}: SidePanelProps) {
  const pending = suggestions.filter((s) => s.status === 'pending');
  const tabs: { key: SideTab; label: string; badge?: number }[] = [
    { key: 'comments', label: '批注', badge: comments.length },
    { key: 'review', label: '审阅', badge: pending.length },
    { key: 'preview', label: '编译结果' },
    { key: 'history', label: '版本历史', badge: snapshots.length },
  ];

  const startResize = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = width;
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(220, Math.min(560, startWidth + (startX - ev.clientX)));
      onWidthChange(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.classList.remove('col-resizing');
    };
    document.body.classList.add('col-resizing');
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <aside
      className="side-panel"
      aria-label="侧栏"
      style={{ ['--side-panel-width' as string]: `${width}px` }}
    >
      <div className="side-panel-resizer" title="拖动调整面板宽度" onMouseDown={startResize} />
      <div className="side-panel-head">
        <div className="side-panel-tabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`side-tab${tab === t.key ? ' active' : ''}`}
              onClick={() => onTabChange(t.key)}
            >
              {t.label}
              {t.badge ? <span className="side-tab-count">{t.badge}</span> : null}
            </button>
          ))}
        </div>
        <button type="button" className="side-close" title="关闭侧栏" aria-label="关闭侧栏" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="side-panel-body">
        {tab === 'comments' && (
          <>
            {commentDraft ? (
              <div className="panel-item comment-card comment-draft">
                <div className="item-meta">批注对象：「{commentDraft.quote.slice(0, 40)}」</div>
                <textarea
                  autoFocus
                  aria-label="批注内容"
                  placeholder="输入批注内容，然后点「保存批注」…"
                  value={commentDraft.body}
                  onChange={(e) => onCommentDraftChange(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') onSaveComment();
                    else if (e.key === 'Escape') onCancelComment();
                  }}
                />
                <div className="panel-item-actions">
                  <button type="button" className="btn primary" onClick={onSaveComment}>保存批注</button>
                  <button type="button" className="btn" onClick={onCancelComment}>取消</button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn primary" style={{ width: '100%', marginBottom: 10 }} onClick={onAddComment}>
                为所选文字添加批注 (Ctrl+Alt+M)
              </button>
            )}
            {!isTypz && comments.length > 0 && (
              <div className="banner" style={{ marginBottom: 8, fontSize: 11 }}>
                批注仅能完整保存在 .typz；请另存为 .typz。
              </div>
            )}
            {comments.length === 0 && !commentDraft ? (
              <div className="empty-state" style={{ padding: 14 }}>
                暂无批注。选中正文文字后点「新建批注」，批注只锚定文本、不修改正文。
              </div>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="panel-item comment-card"
                  role="button"
                  tabIndex={0}
                  title="点击定位到批注锚点"
                  onClick={() => onLocateComment(c)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onLocateComment(c);
                  }}
                >
                  <div className="comment-meta">
                    <span className="comment-avatar">{(c.author ?? APP_AUTHOR).slice(0, 1)}</span>
                    <strong>{c.author ?? APP_AUTHOR}</strong>
                    <span className="comment-time">{formatCommentTime(c.createdAt)}</span>
                  </div>
                  <div className="comment-quote">「{c.quote.slice(0, 40)}」</div>
                  <div className="comment-body">{c.body}</div>
                  <div className="panel-item-actions">
                    <button
                      type="button"
                      className="btn tool"
                      onClick={(e) => { e.stopPropagation(); onLocateComment(c); }}
                    >
                      定位
                    </button>
                    <button
                      type="button"
                      className="btn tool"
                      onClick={(e) => { e.stopPropagation(); onDeleteComment(c.id); }}
                    >
                      删除
                    </button>
                  </div>
                </div>
              ))
            )}
            {comments.length > 0 && (
              <div className="side-panel-hint">批注不进入正文文本，随 .typz 的 state.json 保存。</div>
            )}
          </>
        )}

        {tab === 'review' && (
          <>
            <div className="review-toolbar">
              <span className="review-count">未决修订 {pending.length} 处</span>
              <div className="review-toolbar-actions">
                <button type="button" className="btn primary" disabled={pending.length === 0} onClick={onAcceptAll}>全部接受</button>
                <button type="button" className="btn" disabled={pending.length === 0} onClick={onRejectAll}>全部拒绝</button>
              </div>
            </div>
            {!isTypz && pending.length > 0 && (
              <div className="banner" style={{ marginBottom: 8, fontSize: 11 }}>
                未决修订仅存 .typz sidecar，请另存为 .typz 以保留。
              </div>
            )}
            {pending.length === 0 ? (
              <div className="empty-state" style={{ padding: 14 }}>
                暂无未决修订。按 Ctrl+Shift+E 开启修订后，正常打字/删除即可记录改动。
              </div>
            ) : (
              pending.map((s) => (
                <div
                  key={s.id}
                  className="panel-item revision-card"
                  role="button"
                  tabIndex={0}
                  title="点击定位到修订位置"
                  onClick={() => onLocateSuggestion(s)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onLocateSuggestion(s);
                  }}
                >
                  <div className="comment-meta">
                    <span className={`revision-kind is-${s.kind}`}>{s.kind === 'insert' ? '插入修订' : '删除修订'}</span>
                    <strong>{s.author ?? APP_AUTHOR}</strong>
                    <span className="comment-time">{formatCommentTime(s.createdAt)}</span>
                  </div>
                  <div className={`revision-text is-${s.kind}`}>{s.text}</div>
                  <div className="panel-item-actions">
                    <button type="button" className="btn primary" onClick={(e) => { e.stopPropagation(); onAcceptSuggestion(s.id); }}>接受</button>
                    <button type="button" className="btn" onClick={(e) => { e.stopPropagation(); onRejectSuggestion(s.id); }}>拒绝</button>
                  </div>
                </div>
              ))
            )}
            <button type="button" className="btn" style={{ width: '100%', marginTop: 8 }} onClick={onTypzHint}>
              提示：纯 .typ 不保存批注/修订
            </button>
          </>
        )}

        {tab === 'preview' && (
          <>
            <div
              className={`preview-status${compileOk ? ' is-ok' : ' is-error'}`}
              style={{ marginBottom: 8 }}
              role="status"
            >
              {compileOk
                ? warnings.length > 0
                  ? `Typst 实时编译 ✓ 成功（${warnings.length} 条警告）`
                  : 'Typst 实时编译 ✓ 成功'
                : `Typst 实时编译 ✕ 失败（${errors.length} 个错误）`}
            </div>
            {errors.length > 0 && (
              <div className="preview-diagnostics is-error" role="alert">
                <strong>错误（预览保留上次成功结果）</strong>
                {errors.map((d, i) => <div key={i}>{d}</div>)}
              </div>
            )}
            {warnings.length > 0 && (
              <div className="preview-diagnostics is-warning">
                <strong>警告（不影响预览生成）</strong>
                {warnings.map((d, i) => <div key={i}>{d}</div>)}
              </div>
            )}
            {previewSvg ? (
              <div className="preview-svg" dangerouslySetInnerHTML={{ __html: previewSvg }} />
            ) : (
              <div className="empty-state" style={{ padding: 14 }}>
                {compileOk ? '正在生成预览…' : '暂无成功预览；修复编译错误后自动刷新'}
              </div>
            )}
          </>
        )}

        {tab === 'history' && (
          <>
            <div className="item-meta" style={{ marginBottom: 8 }}>
              本地明文快照（保存前自动备份上一版，不污染 .typz 本体）
            </div>
            <button type="button" className="btn" style={{ width: '100%', marginBottom: 8 }} onClick={onCleanupSnapshots}>
              清理此文档的全部快照
            </button>
            {snapshots.length === 0 ? (
              <div className="empty-state" style={{ padding: 14 }}>
                暂无快照；保存文档后自动生成
              </div>
            ) : (
              snapshots.map((s) => (
                <div key={s.id} className="panel-item" style={{ borderColor: selectedSnapshot === s.id ? 'var(--accent)' : undefined }}>
                  <div className="item-meta">
                    {formatDateTime(s.createdAt)} · {s.bytes} 字节{s.hasSidecar ? ' · 含 sidecar' : ''}
                  </div>
                  <div className="panel-item-actions">
                    <button type="button" className="btn tool" onClick={() => onSelectSnapshot(s.id)}>
                      {selectedSnapshot === s.id ? '已选中' : '查看 diff'}
                    </button>
                    <button type="button" className="btn primary" onClick={() => onRestoreSnapshot(s.id)}>
                      还原到此版本
                    </button>
                  </div>
                  {selectedSnapshot === s.id && (
                    <pre className="snapshot-diff">
                      {snapshotDiff.map((line, idx) => (
                        <div key={idx} className={`diff-${line.kind}`}>
                          {line.kind === 'add' ? '+' : line.kind === 'del' ? '-' : ' '} {line.text}
                        </div>
                      ))}
                    </pre>
                  )}
                </div>
              ))
            )}
          </>
        )}
      </div>
    </aside>
  );
}

