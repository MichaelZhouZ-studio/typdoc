export type View = 'start' | 'options' | 'about' | 'editor';
import { WordIcon, type WordIconName } from './FluentIcons';

interface WordStartNavProps {
  view: View;
  onStart: () => void;
  onNew: () => void;
  onOpen: () => void;
  onAccount: () => void;
  onOptions: () => void;
}

/** Word 开始页左侧窄导航：图标 + 文字垂直排列。 */
export function WordStartNav({
  view,
  onStart,
  onNew,
  onOpen,
  onAccount,
  onOptions,
}: WordStartNavProps) {
  const top: { key: string; label: string; icon: WordIconName; active: boolean; onClick: () => void }[] = [
    { key: 'start', label: '开始', icon: 'home', active: view === 'start', onClick: onStart },
    { key: 'new', label: '新建', icon: 'new', active: false, onClick: onNew },
    { key: 'open', label: '打开', icon: 'open', active: false, onClick: onOpen },
  ];
  const bottom: { key: string; label: string; icon: WordIconName; active: boolean; onClick: () => void }[] = [
    { key: 'about', label: '账户', icon: 'account', active: view === 'about', onClick: onAccount },
    { key: 'options', label: '选项', icon: 'options', active: view === 'options', onClick: onOptions },
  ];
  const render = (item: (typeof top)[number]) => (
    <button
      key={item.key}
      type="button"
      className={`word-nav-item${item.active ? ' active' : ''}`}
      onClick={item.onClick}
    >
      <WordIcon name={item.icon} size={22} />
      <span>{item.label}</span>
    </button>
  );

  return (
    <nav className="word-start-nav" aria-label="开始页导航">
      <div className="word-start-nav-top">{top.map(render)}</div>
      <div className="word-start-nav-bottom">{bottom.map(render)}</div>
    </nav>
  );
}
