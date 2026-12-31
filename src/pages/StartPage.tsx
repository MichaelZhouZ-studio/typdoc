import { useEffect, useState } from 'react';
import { zhCN } from '../i18n/zh-CN';
import { APP_AUTHOR, APP_VERSION, formatDateTime } from '../services/defaults';
import type { RecentFile } from '../services/types';

interface StartPageProps {
  recent: RecentFile[];
  openRequest: number;
  onNewBlank: () => void;
  onOpenPath: (path: string) => void;
  onPickFile: () => void;
  onClearRecent: () => void;
}

export function StartPage({
  recent,
  openRequest,
  onNewBlank,
  onOpenPath,
  onPickFile,
  onClearRecent,
}: StartPageProps) {
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    if (openRequest > 0) onPickFile();
  }, [openRequest, onPickFile]);

  const filtered = recent.filter((r) =>
    r.name.toLowerCase().includes(keyword.trim().toLowerCase()),
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">新建</h1>
          <div className="page-subtitle">{zhCN.start.subtitle}</div>
        </div>
        <button type="button" className="btn" onClick={onPickFile}>
          {zhCN.start.openLocal}
        </button>
      </div>

      <h2 className="start-section-title">空白文档</h2>
      <button type="button" className="blank-tile" onClick={onNewBlank}>
        <span className="blank-thumb" aria-hidden="true">
          <span className="thumb-title" />
          <span className="thumb-line" style={{ width: '100%' }} />
          <span className="thumb-line" style={{ width: '94%' }} />
          <span className="thumb-line" style={{ width: '98%' }} />
          <span className="thumb-line" style={{ width: '86%' }} />
          <span className="thumb-line" style={{ width: '96%' }} />
          <span className="thumb-line" style={{ width: '72%' }} />
        </span>
        <span className="blank-tile-title">{zhCN.start.blankCardTitle}</span>
        <span className="blank-tile-desc">{zhCN.start.blankCardDesc}</span>
      </button>

      <div className="section-head">
        <h3>{zhCN.start.recentTitle}</h3>
        <div className="section-tools">
          <input
            className="search-input"
            type="search"
            value={keyword}
            placeholder={zhCN.start.searchPlaceholder}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="button" className="btn" onClick={onClearRecent} disabled={recent.length === 0}>
            {zhCN.settings.clearRecent}
          </button>
        </div>
      </div>
      <div className="card recent-list">
        {filtered.length === 0 ? (
          <div className="empty-state">
            {recent.length === 0 ? zhCN.start.emptyRecent : zhCN.start.noMatch}
          </div>
        ) : (
          filtered.map((item) => (
            <button
              key={item.path}
              type="button"
              className="recent-row"
              title={item.path}
              onClick={() => onOpenPath(item.path)}
            >
              <span className="recent-name">{item.name}</span>
              <span className="recent-path">{item.path}</span>
              <span className="recent-time">{formatDateTime(item.modifiedAt)}</span>
            </button>
          ))
        )}
      </div>
      <p className="page-subtitle" style={{ marginTop: 12 }}>
        {zhCN.start.previewNote}
      </p>
      <footer className="start-footer">
        TypDoc v{APP_VERSION} · 作者：{APP_AUTHOR}
      </footer>
    </div>
  );
}
