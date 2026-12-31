import { APP_AUTHOR, formatDateTime } from '../services/defaults';
import type { RecentFile } from '../services/types';
import { WordIcon } from './FluentIcons';

export type RecentTab = 'recent' | 'favorites' | 'shared';

interface RecentFilesListProps {
  recent: RecentFile[];
  keyword: string;
  onKeywordChange: (value: string) => void;
  tab: RecentTab;
  onTabChange: (tab: RecentTab) => void;
  onOpenPath: (path: string) => void;
  onMoreDocuments?: () => void;
  showMoreLink?: boolean;
}

function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return formatDateTime(iso);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

/** Word 开始页与文件页面共享的最近文件列表（胶囊标签 + 搜索 + 列标题 + 行）。 */
export function RecentFilesList({
  recent,
  keyword,
  onKeywordChange,
  tab,
  onTabChange,
  onOpenPath,
  onMoreDocuments,
  showMoreLink = false,
}: RecentFilesListProps) {
  const filtered = recent.filter((r) =>
    `${r.name} ${r.path}`.toLowerCase().includes(keyword.trim().toLowerCase()),
  );
  const shown = tab === 'recent' ? filtered : [];

  return (
    <section className="word-recent-section">
      <div className="word-recent-toolbar">
        <div className="word-pill-tabs" role="tablist" aria-label="文件分类">
          {([
            ['recent', '最近'],
            ['favorites', '收藏夹'],
            ['shared', '与我共享'],
          ] as [RecentTab, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`word-pill${tab === key ? ' active' : ''}`}
              disabled={key !== 'recent'}
              title={key === 'recent' ? '最近文件' : `尚未实现：${label}（仅保留入口）`}
              onClick={() => { if (key === 'recent') onTabChange(key); }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="word-recent-search">
          <WordIcon name="search" size={15} />
          <input
            type="search"
            aria-label="搜索文件"
            value={keyword}
            placeholder="搜索文件"
            onChange={(e) => onKeywordChange(e.target.value)}
          />
        </div>
      </div>

      <div className="word-file-columns">
        <span>名称</span>
        <span>已修改日期</span>
      </div>

      <div className="word-file-list">
        {shown.length === 0 ? (
          <div className="word-file-empty">
            {tab !== 'recent' ? (
              <>
                <div className="word-empty-title">{tab === 'favorites' ? '没有收藏的文件' : '没有与你共享的文件'}</div>
                <p>将常用文件添加到收藏夹，或在此查看共享给你的文档。</p>
              </>
            ) : recent.length === 0 ? (
              <>
                <div className="word-empty-title">暂无最近使用的文件</div>
                <p>若要开始，请点击左侧「新建」创建空白文档，或点击「打开」浏览本地 .typ / .typz 文件。</p>
              </>
            ) : (
              <>
                <div className="word-empty-title">没有匹配的文件</div>
                <p>请尝试其他搜索关键词。</p>
              </>
            )}
            <div className="word-empty-meta">作者：{APP_AUTHOR} · 所有文件均在本机处理</div>
          </div>
        ) : (
          shown.map((item) => (
            <button
              key={item.path}
              type="button"
              className="word-file-row"
              title={item.path}
              onClick={() => onOpenPath(item.path)}
            >
              <span className="word-file-icon" aria-hidden="true">T</span>
              <span className="word-file-meta">
                <span className="word-file-name">{item.name}</span>
                <span className="word-file-path">{item.path}</span>
              </span>
              <span className="word-file-date">{shortDate(item.modifiedAt)}</span>
            </button>
          ))
        )}
      </div>
      {showMoreLink && recent.length > 0 && (
        <div className="word-more-documents">
          <button type="button" onClick={onMoreDocuments} title="浏览更多本地文档">
            更多文档 <WordIcon name="arrowRight" size={14} />
          </button>
        </div>
      )}
    </section>
  );
}
