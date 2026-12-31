import { useState } from 'react';
import type { HeadingEntry } from './EditorSidePanels';
import type { ShortcutItem } from '../services/types';

export interface PromptField {
  key: string;
  label: string;
  placeholder?: string;
  initial?: string;
  multiline?: boolean;
  required?: boolean;
}

/** 通用轻量输入对话框（替换 window.prompt，统一风格与校验）。 */
export function PromptDialog({
  title,
  hint,
  fields,
  confirmLabel = '确定',
  onSubmit,
  onClose,
}: {
  title: string;
  hint?: string;
  fields: PromptField[];
  confirmLabel?: string;
  onSubmit: (values: Record<string, string>) => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of fields) init[f.key] = f.initial ?? '';
    return init;
  });
  const [error, setError] = useState('');
  const submit = () => {
    for (const f of fields) {
      if (f.required && !values[f.key]?.trim()) {
        setError(`请填写「${f.label}」`);
        return;
      }
    }
    onSubmit(values);
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <h3>{title}</h3>
        {hint && <p className="field-hint">{hint}</p>}
        {fields.map((f) => (
          <label key={f.key} className="field" style={{ display: 'block', marginBottom: 10 }}>
            <span className="field-label">{f.label}</span>
            {f.multiline ? (
              <textarea
                aria-label={f.label}
                rows={4}
                placeholder={f.placeholder}
                value={values[f.key] ?? ''}
                onChange={(e) => {
                  setError('');
                  setValues((prev) => ({ ...prev, [f.key]: e.target.value }));
                }}
              />
            ) : (
              <input
                aria-label={f.label}
                type="text"
                placeholder={f.placeholder}
                value={values[f.key] ?? ''}
                onChange={(e) => {
                  setError('');
                  setValues((prev) => ({ ...prev, [f.key]: e.target.value }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
            )}
          </label>
        ))}
        {error && <div className="field-error" role="alert" style={{ color: '#c0392b', fontSize: 12, marginBottom: 8 }}>{error}</div>}
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button type="button" className="btn primary" onClick={submit}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/** 交叉引用对话框：列出当前文档标题，选择后插入 `@h-N` 引用。 */
export function CrossReferenceDialog({
  headings,
  onInsert,
  onClose,
}: {
  headings: HeadingEntry[];
  onInsert: (target: string, label: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="插入交叉引用" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <h3>交叉引用（标题）</h3>
        <p className="field-hint">基础版：按文档顺序引用标题（标签 h-1、h-2…）；标题重排后可能指向变化，后续版本改用稳定 ID。</p>
        {headings.length === 0 ? (
          <div className="empty-state" style={{ padding: 12 }}>当前文档没有标题。请先使用标题 1/2/3 样式。</div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', maxHeight: 260, overflowY: 'auto' }}>
            {headings.map((h, idx) => (
              <li key={`${h.text}-${idx}`} style={{ padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                <button
                  type="button"
                  className="btn"
                  style={{ width: '100%', textAlign: 'left' }}
                  onClick={() => onInsert(`h-${idx + 1}`, h.text || `标题 ${idx + 1}`)}
                >
                  {'　'.repeat(Math.max(0, h.level - 1))}H{h.level} · {h.text || '（无文字）'}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
}

/** 帮助对话框：静态帮助 + 快捷键速查 + 文档/反馈链接。 */
export function HelpDialog({
  shortcuts,
  onOpenDocs,
  onOpenFeedback,
  onClose,
}: {
  shortcuts: ShortcutItem[];
  onOpenDocs: () => void;
  onOpenFeedback: () => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="TypDoc 帮助" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <h3>TypDoc 帮助</h3>
        <p className="field-hint">
          TypDoc 是面向中文排版的 Typst 图形化编辑器：编辑所见内容，保存 `.typz`（含批注/修订/模型快照）或纯 `.typ`（可被 typst 直接编译）。
          未实现的功能一律灰显并标注「尚未实现」；阶段 B 真实渲染校准可在「视图 → 真实渲染」切换。
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px', maxHeight: 260, overflowY: 'auto', fontSize: 12 }}>
          {shortcuts.map((s) => (
            <div key={s.keys} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '3px 0', borderBottom: '1px dashed var(--border)' }}>
              <kbd>{s.keys}</kbd>
              <span>{s.action}</span>
            </div>
          ))}
        </div>
        <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={onOpenDocs}>项目文档</button>
            <button type="button" className="btn" onClick={onOpenFeedback}>反馈问题</button>
          </div>
          <button type="button" className="btn primary" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
}
