import { zhCN } from '../i18n/zh-CN';
import { APP_VERSION } from '../services/defaults';

export type View = 'start' | 'options' | 'about' | 'editor';

interface SidebarProps {
  view: View;
  onNew: () => void;
  onOpen: () => void;
  onOptions: () => void;
  onAbout: () => void;
}

function Icon({ name }: { name: 'new' | 'open' | 'options' | 'about' }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (name) {
    case 'new':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M12 11v6M9 14h6" />
        </svg>
      );
    case 'open':
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      );
    case 'options':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.08a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.88 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.08a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.88.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.08a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.88V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.08a1.7 1.7 0 0 0-1.52 1z" />
        </svg>
      );
    case 'about':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      );
  }
}

export function Sidebar({ view, onNew, onOpen, onOptions, onAbout }: SidebarProps) {
  const items: { key: 'start' | 'open' | 'options' | 'about'; label: string; icon: 'new' | 'open' | 'options' | 'about'; onClick: () => void }[] = [
    { key: 'start', label: zhCN.nav.new, icon: 'new', onClick: onNew },
    { key: 'open', label: zhCN.nav.open, icon: 'open', onClick: onOpen },
    { key: 'options', label: zhCN.nav.options, icon: 'options', onClick: onOptions },
    { key: 'about', label: zhCN.nav.about, icon: 'about', onClick: onAbout },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-badge">T</span>
        <span>{zhCN.appName}</span>
      </div>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`nav-item${view === item.key ? ' active' : ''}`}
          onClick={item.onClick}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </button>
      ))}
      <div className="sidebar-footer">v{APP_VERSION} · Source Available</div>
    </aside>
  );
}
