import type { FindMatch } from '../editor/findHighlight';

interface FindReplacePanelProps {
  mode: 'find' | 'replace';
  onModeChange: (mode: 'find' | 'replace') => void;
  query: string;
  onQueryChange: (q: string) => void;
  replaceText: string;
  onReplaceTextChange: (text: string) => void;
  caseSensitive: boolean;
  onCaseSensitiveChange: (v: boolean) => void;
  matches: FindMatch[];
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onReplaceOne: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

/** 对应 Word「开始 → 查找 / 替换」（Ctrl+F / Ctrl+H）的紧凑面板。 */
export function FindReplacePanel(props: FindReplacePanelProps) {
  const total = props.matches.length;
  const status = !props.query
    ? '输入要查找的文字'
    : total === 0
      ? '无匹配结果'
      : `第 ${Math.min(props.activeIndex + 1, total)} / ${total} 项`;

  return (
    <div className="find-panel" role="dialog" aria-label="查找和替换">
      <div className="find-panel-head">
        <button
          type="button"
          className={`btn tool${props.mode === 'find' ? ' active' : ''}`}
          onClick={() => props.onModeChange('find')}
        >
          查找
        </button>
        <button
          type="button"
          className={`btn tool${props.mode === 'replace' ? ' active' : ''}`}
          onClick={() => props.onModeChange('replace')}
        >
          替换
        </button>
        <span className="find-status">{status}</span>
        <button type="button" className="btn tool" title="关闭" onClick={props.onClose}>✕</button>
      </div>
      <div className="find-panel-body">
        <input
          type="text"
          autoFocus
          placeholder="查找内容"
          value={props.query}
          onChange={(e) => props.onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') props.onNext();
            if (e.key === 'Escape') props.onClose();
          }}
        />
        <button type="button" className="btn" disabled={total === 0} onClick={props.onPrev}>上一个</button>
        <button type="button" className="btn" disabled={total === 0} onClick={props.onNext}>下一个</button>
        <label className="find-case">
          <input
            type="checkbox"
            checked={props.caseSensitive}
            onChange={(e) => props.onCaseSensitiveChange(e.target.checked)}
          />
          区分大小写
        </label>
      </div>
      {props.mode === 'replace' && (
        <div className="find-panel-body">
          <input
            type="text"
            placeholder="替换为"
            value={props.replaceText}
            onChange={(e) => props.onReplaceTextChange(e.target.value)}
          />
          <button type="button" className="btn" disabled={total === 0} onClick={props.onReplaceOne}>
            替换
          </button>
          <button type="button" className="btn primary" disabled={total === 0} onClick={props.onReplaceAll}>
            全部替换
          </button>
        </div>
      )}
    </div>
  );
}

/** 对应 Word「插入 → 表格 → 插入表格」的规格输入对话框。 */
export function InsertTableDialog({
  onInsert,
  onClose,
}: {
  onInsert: (rows: number, cols: number, withHeader: boolean) => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
        <h3>插入表格</h3>
        <p className="field-hint">对应 Word：插入 → 表格。支持指定行列、单元格编辑与增删行列；不做合并单元格。</p>
        <InsertTableForm onInsert={onInsert} />
      </div>
    </div>
  );
}

function InsertTableForm({ onInsert }: { onInsert: (rows: number, cols: number, withHeader: boolean) => void }) {
  let rows = 3;
  let cols = 3;
  let withHeader = true;
  return (
    <>
      <div className="field">
        <span className="field-label">行数</span>
        <input
          type="number"
          min={1}
          max={30}
          defaultValue={3}
          onChange={(e) => { rows = Math.max(1, Math.min(30, Number(e.target.value) || 1)); }}
        />
      </div>
      <div className="field">
        <span className="field-label">列数</span>
        <input
          type="number"
          min={1}
          max={20}
          defaultValue={3}
          onChange={(e) => { cols = Math.max(1, Math.min(20, Number(e.target.value) || 1)); }}
        />
      </div>
      <label className="find-case" style={{ marginBottom: 12 }}>
        <input
          type="checkbox"
          defaultChecked
          onChange={(e) => { withHeader = e.target.checked; }}
        />
        首行作为表头
      </label>
      <div className="modal-foot">
        <button type="button" className="btn primary" onClick={() => onInsert(rows, cols, withHeader)}>
          插入
        </button>
      </div>
    </>
  );
}
