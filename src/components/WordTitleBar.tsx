import { getCurrentWindow } from '@tauri-apps/api/window';
import { APP_AUTHOR } from '../services/defaults';
import { WordIcon } from './FluentIcons';

interface WordTitleBarProps {
  docTitle: string;
  onSearch: () => void;
  onHelp: () => void;
  autoSave: boolean;
  onToggleAutoSave: () => void;
}

/** Word 365 标题栏：快速访问工具栏 + 居中搜索 + 账户/帮助 + 窗口控制。 */
export function WordTitleBar({
  docTitle,
  onSearch,
  onHelp,
  autoSave,
  onToggleAutoSave,
}: WordTitleBarProps) {
  const quick = (kind: 'save' | 'undo' | 'redo' | 'find') => {
    window.dispatchEvent(new CustomEvent(`typdoc-quick-${kind}`));
    if (kind === 'find') onSearch();
  };
  const win = () => {
    try {
      return getCurrentWindow();
    } catch {
      return null;
    }
  };
  return (
    <header className="word-titlebar" data-tauri-drag-region>
      <span className="titlebar-wordmark" title="TypDoc">
        <span className="titlebar-wordmark-badge">T</span>
        <span className="titlebar-name">TypDoc</span>
      </span>
      <div className="titlebar-quick" data-tauri-no-drag>
        <button
          type="button"
          className={`titlebar-autosave${autoSave ? ' on' : ''}`}
          title="自动保存（本地草稿）"
          onClick={onToggleAutoSave}
        >
          <span className="autosave-switch" />
          自动保存
        </button>
        <button type="button" className="titlebar-tool" title="保存 (Ctrl+S)" onClick={() => quick('save')}>
          <WordIcon name="save" size={15} />
        </button>
        <button type="button" className="titlebar-tool" title="撤销 (Ctrl+Z)" onClick={() => quick('undo')}>
          <WordIcon name="undo" size={15} />
        </button>
        <button type="button" className="titlebar-tool" title="重做 (Ctrl+Y)" onClick={() => quick('redo')}>
          <WordIcon name="redo" size={15} />
        </button>
        <span className="titlebar-doc" title={docTitle}>{docTitle}</span>
      </div>
      <div className="titlebar-search-wrap" data-tauri-no-drag>
        <button type="button" className="titlebar-search" onClick={() => quick('find')}>
          <WordIcon name="search" size={14} />
          <span>搜索</span>
        </button>
      </div>
      <div className="titlebar-right" data-tauri-no-drag>
        <span className="titlebar-avatar" title={`账户：${APP_AUTHOR}`}>Z</span>
        <button type="button" className="titlebar-tool" title="帮助" onClick={onHelp}>
          <WordIcon name="help" size={15} />
        </button>
        <div className="titlebar-window-controls">
          <button type="button" title="最小化" onClick={() => void win()?.minimize().catch(() => {})}>
            <span className="win-min" />
          </button>
          <button type="button" title="最大化" onClick={() => void win()?.toggleMaximize().catch(() => {})}>
            <span className="win-max" />
          </button>
          <button type="button" className="win-close" title="关闭" onClick={() => void win()?.close().catch(() => {})}>
            <WordIcon name="close" size={12} />
          </button>
        </div>
      </div>
    </header>
  );
}
