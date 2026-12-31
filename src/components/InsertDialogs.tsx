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

/** 交叉引用对话框（v0.1.6）：支持标题（h-N）与图表题注（fig-N）引用。 */
export function CrossReferenceDialog({
  headings,
  figures,
  onInsert,
  onClose,
}: {
  headings: HeadingEntry[];
  figures: { target: string; label: string }[];
  onInsert: (target: string, label: string, options: { prefix: string; separator: string }) => void;
  onClose: () => void;
}) {
  const [refType, setRefType] = useState<'heading' | 'figure'>('heading');
  const [refContent, setRefContent] = useState('number');
  const [includeNear, setIncludeNear] = useState('none');
  const [separator, setSeparator] = useState('-');
  const [selected, setSelected] = useState<string>('');
  const items =
    refType === 'heading'
      ? headings.map((h, idx) => ({ target: `h-${idx + 1}`, label: `${'　'.repeat(Math.max(0, h.level - 1))}H${h.level} · ${h.text || '（无文字）'}` }))
      : figures.map((f) => ({ target: f.target, label: `${f.target} · ${f.label}` }));
  const current = items.find((it) => it.target === selected) ?? items[0] ?? null;
  const prefix = includeNear === 'above' ? '见' : includeNear === 'below' ? '见下' : '';
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal crossref-dialog" role="dialog" aria-label="交叉引用" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <h3>交叉引用</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 12px', marginBottom: 10 }}>
          <label className="field">
            <span className="field-label">引用类型</span>
            <select aria-label="引用类型" value={refType} onChange={(e) => { setRefType(e.target.value as 'heading' | 'figure'); setSelected(''); }}>
              <option value="heading">标题</option>
              <option value="figure">图表（带题注的图片）</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">引用内容</span>
            <select aria-label="引用内容" value={refContent} onChange={(e) => setRefContent(e.target.value)}>
              <option value="number">段落编号（Typst @label 自动编号）</option>
              <option value="title" disabled title="Typst @label 默认输出编号；输出标题原文需后续版本用 ref 函数实现">标题文本（尚未实现：Typst 引用默认输出编号）</option>
              <option value="page" disabled title="Typst 无“引用页码”直接参数，需后续版本用 context 计算">页码（尚未实现：需 context 计算）</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">包括「见上方/见下方」</span>
            <select aria-label="包括见上方见下方" value={includeNear} onChange={(e) => setIncludeNear(e.target.value)}>
              <option value="none">不包括</option>
              <option value="above">见上方（前缀「见」）</option>
              <option value="below">见下方（前缀「见下」）</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">编号分隔符</span>
            <select aria-label="编号分隔符" value={separator} onChange={(e) => setSeparator(e.target.value)} title="仅随引用节点保存；标题编号样式由 #set heading(numbering) 控制">
              <option value="-">连字符 -</option>
              <option value=".">句点 .</option>
              <option value="_">下划线 _</option>
            </select>
          </label>
        </div>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, marginBottom: 8 }}>
          <input type="checkbox" checked disabled title="Typst 引用默认为可点击的内部链接，无法关闭" /> 插入为超链接
          <span className="field-hint">（Typst @label 默认可点击跳转，已固定开启）</span>
        </label>
        <div className="field-label" style={{ marginBottom: 4 }}>引用哪一个编号项：</div>
        {items.length === 0 ? (
          <div className="empty-state" style={{ padding: 12 }}>
            {refType === 'heading'
              ? '当前文档没有标题。请先使用标题 1/2 样式。'
              : '当前文档没有带题注的图片。请先插入图片并添加题注。'}
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 10px', maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
            {items.map((it) => (
              <li key={it.target} style={{ borderBottom: '1px solid var(--border)' }}>
                <button
                  type="button"
                  className={`xref-item${current?.target === it.target ? ' active' : ''}`}
                  style={{ width: '100%', textAlign: 'left' }}
                  onClick={() => setSelected(it.target)}
                >
                  {it.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="field-hint">基础实现：标题按文档顺序编号 h-1、h-2…；带题注图片按顺序编号 fig-1…；重排后可能漂移（见技术债）。</p>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button
            type="button"
            className="btn primary"
            disabled={!current}
            onClick={() => {
              if (!current) return;
              onInsert(current.target, current.label, { prefix, separator });
            }}
          >
            插入
          </button>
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
