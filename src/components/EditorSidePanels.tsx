import type { DiffLine } from '../editor/textDiff';
import { WordIcon } from './FluentIcons';
import type { CommentItem, SnapshotInfo, SuggestionItem } from '../services/types';
import { formatDateTime } from '../services/defaults';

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
            <button key={idx} type="button" className="nav-item-row" onClick={() => onJumpPage(idx + 1)}>
              第 {idx + 1} 页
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

interface SidePanelProps {
  tab: SideTab;
  onTabChange: (tab: SideTab) => void;
  onClose: () => void;
  comments: CommentItem[];
  suggestions: SuggestionItem[];
  previewSvg: string | null;
  errors: string[];
  warnings: string[];
  compileOk: boolean;
  onAddComment: () => void;
  onDeleteComment: (id: string) => void;
  onLocateComment: (comment: CommentItem) => void;
  onAcceptSuggestion: (id: string) => void;
  onRejectSuggestion: (id: string) => void;
  onTypzHint: () => void;
  isTypz: boolean;
  snapshots: SnapshotInfo[];
  selectedSnapshot: string | null;
  snapshotDiff: DiffLine[];
  onSelectSnapshot: (id: string) => void;
  onRestoreSnapshot: (id: string) => void;
  onCleanupSnapshots: () => void;
}

export function SidePanel({
  tab,
  onTabChange,
  onClose,
  comments,
  suggestions,
  previewSvg,
  errors,
  warnings,
  compileOk,
  onAddComment,
  onDeleteComment,
  onLocateComment,
  onAcceptSuggestion,
  onRejectSuggestion,
  onTypzHint,
  isTypz,
  snapshots,
  selectedSnapshot,
  snapshotDiff,
  onSelectSnapshot,
  onRestoreSnapshot,
  onCleanupSnapshots,
}: SidePanelProps) {
  return (
    <aside className="side-panel" aria-label="侧栏">
      <div className="side-panel-head">
        <div style={{ display: 'flex', gap: 4 }}>
          {(['comments', 'review', 'preview', 'history'] as SideTab[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`btn tool${tab === t ? ' active' : ''}`}
              onClick={() => onTabChange(t)}
            >
              {{ comments: '批注', review: '审阅', preview: '预览', history: '版本历史' }[t]}
            </button>
          ))}
        </div>
        <button type="button" className="btn tool" title="关闭侧栏" onClick={onClose}>✕</button>
      </div>

      <div className="side-panel-body">
        {tab === 'comments' && (
          <>
            <button type="button" className="btn primary" style={{ width: '100%', marginBottom: 10 }} onClick={onAddComment}>
              为所选文字添加批注
            </button>
            {!isTypz && comments.length > 0 && (
              <div className="banner" style={{ marginBottom: 8, fontSize: 11 }}>
                批注仅能完整保存在 .typz；请另存为 .typz。
              </div>
            )}
            {comments.length === 0 ? (
              <div className="empty-state" style={{ padding: 14 }}>暂无批注</div>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="panel-item">
                  <div className="item-meta">选中：「{c.quote.slice(0, 28)}」</div>
                  <div onClick={() => onLocateComment(c)} style={{ cursor: 'pointer' }}>{c.body}</div>
                  <div className="panel-item-actions">
                    <button type="button" className="btn tool" onClick={() => onLocateComment(c)}>定位</button>
                    <button type="button" className="btn tool" onClick={() => onDeleteComment(c.id)}>删除</button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {tab === 'review' && (
          <>
            {!isTypz && suggestions.length > 0 && (
              <div className="banner" style={{ marginBottom: 8, fontSize: 11 }}>
                未决修订仅存 .typz sidecar，请另存为 .typz 以保留。
              </div>
            )}
            {suggestions.filter((s) => s.status === 'pending').length === 0 ? (
              <div className="empty-state" style={{ padding: 14 }}>暂无未决建议</div>
            ) : (
              suggestions
                .filter((s) => s.status === 'pending')
                .map((s) => (
                  <div key={s.id} className="panel-item">
                    <div className="item-meta">
                      {s.kind === 'insert' ? '插入建议' : '删除建议'}：{s.text.slice(0, 40)}
                    </div>
                    <div>{s.kind === 'insert' ? '接受后将写入正式文档' : '接受后将从正式文档删除'}</div>
                    <div className="panel-item-actions">
                      <button type="button" className="btn primary" onClick={() => onAcceptSuggestion(s.id)}>接受</button>
                      <button type="button" className="btn" onClick={() => onRejectSuggestion(s.id)}>拒绝</button>
                    </div>
                  </div>
                ))
            )}
            <button type="button" className="btn" style={{ width: '100%', marginTop: 8 }} onClick={onTypzHint}>
              提示：纯 .typ 不保存批注/建议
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
              本地明文快照（按保存 / 自动保存生成，不污染 .typz 本体）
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
