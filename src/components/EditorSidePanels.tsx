import type { CommentItem, SuggestionItem } from '../services/types';

export type NavTab = 'headings' | 'pages' | 'results';
export type SideTab = 'comments' | 'review' | 'preview';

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
}: NavPanelProps) {
  return (
    <aside className="nav-panel" aria-label="导航面板">
      <div className="nav-panel-tabs">
        <button type="button" className={tab === 'headings' ? 'active' : ''} onClick={() => onTabChange('headings')}>标题</button>
        <button type="button" className={tab === 'pages' ? 'active' : ''} onClick={() => onTabChange('pages')}>页面</button>
        <button type="button" className={tab === 'results' ? 'active' : ''} onClick={() => onTabChange('results')}>结果</button>
      </div>
      <div className="nav-panel-list">
        {tab === 'headings' &&
          (headings.length === 0 ? (
            <div className="empty-state" style={{ padding: 14 }}>暂无标题</div>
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
            <div style={{ padding: '6px 8px' }}>
              <input
                type="search"
                value={searchQuery}
                placeholder="在文档中查找"
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
            {searchQuery.trim() === '' ? (
              <div className="empty-state" style={{ padding: 14 }}>输入关键词查找</div>
            ) : searchResults.length === 0 ? (
              <div className="empty-state" style={{ padding: 14 }}>无匹配结果</div>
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
  diagnostics: string[];
  compileOk: boolean;
  onAddComment: () => void;
  onDeleteComment: (id: string) => void;
  onLocateComment: (comment: CommentItem) => void;
  onAcceptSuggestion: (id: string) => void;
  onRejectSuggestion: (id: string) => void;
  onTypzHint: () => void;
  isTypz: boolean;
}

export function SidePanel({
  tab,
  onTabChange,
  onClose,
  comments,
  suggestions,
  previewSvg,
  diagnostics,
  compileOk,
  onAddComment,
  onDeleteComment,
  onLocateComment,
  onAcceptSuggestion,
  onRejectSuggestion,
  onTypzHint,
  isTypz,
}: SidePanelProps) {
  return (
    <aside className="side-panel" aria-label="侧栏">
      <div className="side-panel-head">
        <div style={{ display: 'flex', gap: 4 }}>
          {(['comments', 'review', 'preview'] as SideTab[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`btn tool${tab === t ? ' active' : ''}`}
              onClick={() => onTabChange(t)}
            >
              {{ comments: '批注', review: '审阅', preview: '预览' }[t]}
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
            <div className="item-meta" style={{ marginBottom: 8 }}>
              Typst 实时编译 {compileOk ? '✓ 成功' : '✕ 有诊断'}
            </div>
            {diagnostics.length > 0 && (
              <div className="panel-item" style={{ borderColor: '#e0a800', background: '#fff9e6' }}>
                {diagnostics.map((d, i) => <div key={i}>{d}</div>)}
              </div>
            )}
            {previewSvg ? (
              <div className="preview-svg" dangerouslySetInnerHTML={{ __html: previewSvg }} />
            ) : (
              <div className="empty-state" style={{ padding: 14 }}>
                {compileOk ? '正在生成预览…' : '保留上次成功预览；修复编译错误后自动刷新'}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
