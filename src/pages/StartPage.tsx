import { useEffect, useRef, useState } from 'react';
import { RecentFilesList, type RecentTab } from '../components/RecentFilesList';
import { WordIcon } from '../components/FluentIcons';
import type { RecentFile } from '../services/types';

interface StartPageProps {
  recent: RecentFile[];
  openRequest: number;
  onNewBlank: () => void;
  onOpenPath: (path: string) => void;
  onPickFile: () => void;
  onClearRecent: () => void;
}

/** 按 Word 开始页截图复刻：新建标题 + 空白文档卡片 + 最近文件区。 */
export function StartPage({
  recent,
  openRequest,
  onNewBlank,
  onOpenPath,
  onPickFile,
}: StartPageProps) {
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState<RecentTab>('recent');
  const lastOpenRequest = useRef(openRequest);

  useEffect(() => {
    if (openRequest > lastOpenRequest.current) onPickFile();
    lastOpenRequest.current = openRequest;
  }, [openRequest, onPickFile]);

  return (
    <div className="word-start-page">
      <div className="word-new-header">
        <div className="word-new-heading">
          <WordIcon name="chevronDown" size={16} />
          <h1>新建</h1>
        </div>
        <button type="button" className="word-link-button" disabled title="尚未实现：模板库（当前仅支持空白文档）">
          更多模板 <WordIcon name="arrowRight" size={14} />
        </button>
      </div>

      <div className="word-template-row">
        <button type="button" className="word-template-card" onClick={onNewBlank} title="新建空白文档">
          <span className="word-template-thumb" aria-hidden="true" />
          <span className="word-template-label">空白文档</span>
        </button>
      </div>

      <RecentFilesList
        recent={recent}
        keyword={keyword}
        onKeywordChange={setKeyword}
        tab={tab}
        onTabChange={setTab}
        onOpenPath={onOpenPath}
        onMoreDocuments={onPickFile}
      />
    </div>
  );
}
