import { APP_AUTHOR } from '../services/defaults';
import { WordIcon } from './FluentIcons';

interface WordTitleBarProps {
  docTitle: string;
  onSearch: () => void;
  onHelp: () => void;
  autoSave: boolean;
  onToggleAutoSave: () => void;
}

/**
 * Word 365 风格应用内标题栏：快速访问工具栏 + 居中搜索 + 账户/帮助。
 * v0.1.1 起窗口使用原生装饰（decorations: true），最小化/最大化/关闭由系统标题栏提供，
 * 因此这里不再渲染自定义窗口按钮，也不再声明拖拽区域，避免层级与拖拽不稳定。
 */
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
  return (
    <header className="word-titlebar">
      <span className="titlebar-wordmark" title="TypDoc">
        <span className="titlebar-wordmark-badge">T</span>
        <span className="titlebar-name">TypDoc</span>
      </span>
      <div className="titlebar-quick">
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
      <div className="titlebar-search-wrap">
        <button type="button" className="titlebar-search" onClick={() => quick('find')}>
          <WordIcon name="search" size={14} />
          <span>搜索</span>
        </button>
      </div>
      <div className="titlebar-right">
        <span className="titlebar-avatar" title={`账户：${APP_AUTHOR}`}>Z</span>
        <button type="button" className="titlebar-tool" title="帮助" onClick={onHelp}>
          <WordIcon name="help" size={15} />
        </button>
      </div>
    </header>
  );
}
