import { zhCN } from '../i18n/zh-CN';
import { APP_AUTHOR, APP_VERSION, LICENSE_NAME } from '../services/defaults';
import type { ShortcutItem } from '../services/types';

export function AboutPage({ onShowNotice }: { onShowNotice: () => void }) {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{zhCN.about.title}</h1>
      </div>
      <div className="card settings-section" style={{ maxWidth: 640 }}>
        <div className="field">
          <span className="field-label">{zhCN.about.version}</span>
          <span className="field-control">v{APP_VERSION}</span>
        </div>
        <div className="field">
          <span className="field-label">作者</span>
          <span className="field-control">{APP_AUTHOR}</span>
        </div>
        <div className="field">
          <span className="field-label">{zhCN.about.license}</span>
          <span className="field-control">{LICENSE_NAME}</span>
        </div>
        <div className="field">
          <span className="field-label">Source Available</span>
          <span className="field-control">not OSI Open Source</span>
        </div>
        <div className="field">
          <span className="field-label">{zhCN.about.notice}</span>
          <span className="field-control">
            <button type="button" className="btn" onClick={onShowNotice}>
              {zhCN.about.viewNotice}
            </button>
          </span>
        </div>
        <p className="field-hint" style={{ marginTop: 12 }}>{zhCN.about.archNote}</p>
      </div>
    </div>
  );
}

export function ShortcutsDialog({
  items,
  onClose,
}: {
  items: ShortcutItem[];
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{zhCN.dialog.shortcutTitle}</h3>
        <p className="field-hint">{zhCN.dialog.shortcutHint}</p>
        <ul>
          {items.map((item) => (
            <li key={item.keys}>
              <span className="kbd">{item.keys}</span>
              {item.action}
            </li>
          ))}
        </ul>
        <div className="modal-foot">
          <button type="button" className="btn primary" onClick={onClose}>
            {zhCN.dialog.close}
          </button>
        </div>
      </div>
    </div>
  );
}

export function NoticeDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>NOTICE</h3>
        <p>{zhCN.about.noticeDialog}</p>
        <div className="modal-foot">
          <button type="button" className="btn primary" onClick={onClose}>
            {zhCN.dialog.close}
          </button>
        </div>
      </div>
    </div>
  );
}
