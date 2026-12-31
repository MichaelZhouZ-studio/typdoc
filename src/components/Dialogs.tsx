import { zhCN } from '../i18n/zh-CN';
import { APP_AUTHOR, APP_VERSION, formatDateTime, LICENSE_NAME } from '../services/defaults';
import type { DraftInfo, ShortcutItem } from '../services/types';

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

/** Word 式「保存 / 不保存 / 取消」询问（关闭窗口、关闭文档、新建或返回开始页时复用）。 */
export function SavePromptDialog({
  title,
  isDraft,
  onSave,
  onDiscard,
  onCancel,
}: {
  title: string;
  isDraft: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>是否保存对「{title}」的更改？</h3>
        <p className="field-hint">
          {isDraft
            ? '这是尚未保存的暂存草稿。选择「保存」将打开原生保存对话框，默认 .typz。'
            : '选择「不保存」将丢弃本次未保存的修改。'}
        </p>
        <div className="modal-foot">
          <button type="button" className="btn primary" onClick={onSave}>保存</button>
          <button type="button" className="btn" onClick={onDiscard}>不保存</button>
          <button type="button" className="btn" onClick={onCancel}>取消</button>
        </div>
      </div>
    </div>
  );
}

/** 异常退出后的暂存草稿恢复提示。 */
export function RecoveryDialog({
  drafts,
  onRestore,
  onDelete,
  onClose,
}: {
  drafts: DraftInfo[];
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>发现未正常关闭的草稿</h3>
        <p className="field-hint">上一次退出前存在未保存的暂存草稿，可选择恢复或删除。</p>
        <ul>
          {drafts.map((d) => (
            <li key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ flex: 1 }}>
                {d.title} · {formatDateTime(d.modifiedAt)}
              </span>
              <button type="button" className="btn primary" onClick={() => onRestore(d.id)}>恢复</button>
              <button type="button" className="btn" onClick={() => onDelete(d.id)}>删除</button>
            </li>
          ))}
        </ul>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>稍后处理</button>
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
